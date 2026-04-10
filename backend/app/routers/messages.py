from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_, func
from typing import Optional

from ..database import get_db
from ..models import User, Message, DirectMessage
from ..schemas import MessageOut, MessageUserOut, DMOut, DMConversation, UserOut
from ..auth import get_current_user

router = APIRouter()


@router.get("/api/channels/{channel_id}/messages", response_model=list[MessageOut])
def get_channel_messages(
    channel_id: int,
    before: Optional[int] = Query(None),
    limit: int = Query(50, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Message).options(joinedload(Message.user)).filter(
        Message.channel_id == channel_id
    )
    if before:
        query = query.filter(Message.id < before)
    messages = query.order_by(Message.id.desc()).limit(limit).all()
    messages.reverse()

    return [
        MessageOut(
            id=m.id,
            content=m.content,
            user=MessageUserOut(
                id=m.user.id,
                username=m.user.username,
                display_name=m.user.display_name,
                avatar_url=m.user.avatar_url,
            ),
            channel_id=m.channel_id,
            file_url=m.file_url,
            file_name=m.file_name,
            created_at=m.created_at,
        )
        for m in messages
    ]


@router.get("/api/dm/{user_id}/messages", response_model=list[DMOut])
def get_dm_messages(
    user_id: int,
    before: Optional[int] = Query(None),
    limit: int = Query(50, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(DirectMessage).options(
        joinedload(DirectMessage.sender)
    ).filter(
        or_(
            and_(DirectMessage.sender_id == current_user.id, DirectMessage.receiver_id == user_id),
            and_(DirectMessage.sender_id == user_id, DirectMessage.receiver_id == current_user.id),
        )
    )
    if before:
        query = query.filter(DirectMessage.id < before)
    messages = query.order_by(DirectMessage.id.desc()).limit(limit).all()
    messages.reverse()

    # Mark as read
    db.query(DirectMessage).filter(
        DirectMessage.sender_id == user_id,
        DirectMessage.receiver_id == current_user.id,
        DirectMessage.is_read == False,
    ).update({"is_read": True})
    db.commit()

    return [
        DMOut(
            id=m.id,
            content=m.content,
            user=MessageUserOut(
                id=m.sender.id,
                username=m.sender.username,
                display_name=m.sender.display_name,
                avatar_url=m.sender.avatar_url,
            ),
            receiver_id=m.receiver_id,
            file_url=m.file_url,
            file_name=m.file_name,
            created_at=m.created_at,
        )
        for m in messages
    ]


@router.get("/api/dm/conversations", response_model=list[DMConversation])
def get_dm_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find all users who have DM conversations with current user
    partner_ids_sent = db.query(DirectMessage.receiver_id).filter(
        DirectMessage.sender_id == current_user.id
    ).distinct()
    partner_ids_recv = db.query(DirectMessage.sender_id).filter(
        DirectMessage.receiver_id == current_user.id
    ).distinct()

    partner_ids = set()
    for (pid,) in partner_ids_sent.all():
        partner_ids.add(pid)
    for (pid,) in partner_ids_recv.all():
        partner_ids.add(pid)

    conversations = []
    for pid in partner_ids:
        partner = db.query(User).filter(User.id == pid).first()
        if not partner:
            continue

        last_msg = db.query(DirectMessage).filter(
            or_(
                and_(DirectMessage.sender_id == current_user.id, DirectMessage.receiver_id == pid),
                and_(DirectMessage.sender_id == pid, DirectMessage.receiver_id == current_user.id),
            )
        ).order_by(DirectMessage.id.desc()).first()

        unread = db.query(func.count(DirectMessage.id)).filter(
            DirectMessage.sender_id == pid,
            DirectMessage.receiver_id == current_user.id,
            DirectMessage.is_read == False,
        ).scalar()

        conversations.append(DMConversation(
            user=UserOut(
                id=partner.id,
                username=partner.username,
                display_name=partner.display_name,
                avatar_url=partner.avatar_url,
                is_online=partner.is_online,
            ),
            last_message=last_msg.content if last_msg else None,
            unread_count=unread or 0,
        ))

    return conversations
