import json
import logging
from datetime import datetime, timezone
from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

from .database import SessionLocal
from .models import User, Message, DirectMessage, channel_members
from .auth import get_user_id_from_token


class ConnectionManager:
    def __init__(self):
        # user_id -> WebSocket
        self.active_connections: dict[int, WebSocket] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self._set_online_sync(user_id, True)
        await self.broadcast_online_status(user_id, True)

    async def disconnect(self, user_id: int):
        self.active_connections.pop(user_id, None)
        self._set_online_sync(user_id, False)
        await self.broadcast_online_status(user_id, False)

    async def send_to_user(self, user_id: int, data: dict):
        ws = self.active_connections.get(user_id)
        if ws:
            try:
                await ws.send_json(data)
            except Exception:
                self.active_connections.pop(user_id, None)

    async def broadcast_to_channel(self, channel_id: int, data: dict, exclude_user: int | None = None):
        db = SessionLocal()
        try:
            members = db.query(channel_members.c.user_id).filter(
                channel_members.c.channel_id == channel_id
            ).all()
            for (uid,) in members:
                if uid != exclude_user:
                    await self.send_to_user(uid, data)
        finally:
            db.close()

    async def broadcast_online_status(self, user_id: int, is_online: bool):
        data = {
            "type": "online_status",
            "user_id": user_id,
            "is_online": is_online,
        }
        for uid, ws in list(self.active_connections.items()):
            if uid != user_id:
                try:
                    await ws.send_json(data)
                except Exception:
                    self.active_connections.pop(uid, None)

    def _set_online_sync(self, user_id: int, online: bool):
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user.is_online = online
                user.last_seen = datetime.now(timezone.utc)
                db.commit()
        finally:
            db.close()


manager = ConnectionManager()


def _user_dict(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "display_name": user.display_name,
        "avatar_url": user.avatar_url,
    }


async def websocket_endpoint(websocket: WebSocket, token: str):
    try:
        user_id = get_user_id_from_token(token)
    except Exception:
        await websocket.close(code=4001)
        return

    await manager.connect(user_id, websocket)

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            msg_type = data.get("type")

            if msg_type == "channel_message":
                await handle_channel_message(user_id, data)
            elif msg_type == "dm":
                await handle_dm(user_id, data)
            elif msg_type == "typing":
                await handle_typing(user_id, data)

    except WebSocketDisconnect:
        await manager.disconnect(user_id)
    except Exception as e:
        logger.error(f"WebSocket error for user {user_id}: {e}")
        await manager.disconnect(user_id)


async def handle_channel_message(user_id: int, data: dict):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return

        msg = Message(
            content=data.get("content"),
            user_id=user_id,
            channel_id=data["channel_id"],
            file_url=data.get("file_url"),
            file_name=data.get("file_name"),
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)

        broadcast_data = {
            "type": "channel_message",
            "id": msg.id,
            "content": msg.content,
            "user": _user_dict(user),
            "channel_id": msg.channel_id,
            "file_url": msg.file_url,
            "file_name": msg.file_name,
            "created_at": msg.created_at.isoformat(),
        }
        await manager.broadcast_to_channel(msg.channel_id, broadcast_data)
        # Also send back to sender
        await manager.send_to_user(user_id, broadcast_data)
    finally:
        db.close()


async def handle_dm(user_id: int, data: dict):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return

        dm = DirectMessage(
            content=data.get("content"),
            sender_id=user_id,
            receiver_id=data["receiver_id"],
            file_url=data.get("file_url"),
            file_name=data.get("file_name"),
        )
        db.add(dm)
        db.commit()
        db.refresh(dm)

        broadcast_data = {
            "type": "dm",
            "id": dm.id,
            "content": dm.content,
            "user": _user_dict(user),
            "receiver_id": dm.receiver_id,
            "file_url": dm.file_url,
            "file_name": dm.file_name,
            "created_at": dm.created_at.isoformat(),
        }
        await manager.send_to_user(dm.receiver_id, broadcast_data)
        await manager.send_to_user(user_id, broadcast_data)
    finally:
        db.close()


async def handle_typing(user_id: int, data: dict):
    typing_data = {
        "type": "typing",
        "user_id": user_id,
        "channel_id": data.get("channel_id"),
        "receiver_id": data.get("receiver_id"),
    }
    if data.get("channel_id"):
        await manager.broadcast_to_channel(data["channel_id"], typing_data, exclude_user=user_id)
    elif data.get("receiver_id"):
        await manager.send_to_user(data["receiver_id"], typing_data)
