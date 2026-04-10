from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..database import get_db
from ..models import User, Channel, channel_members
from ..schemas import ChannelCreate, ChannelOut, ChannelDetail, ChannelInvite, UserOut
from ..auth import get_current_user

router = APIRouter()


@router.get("/api/channels", response_model=list[ChannelOut])
def list_channels(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    channels = db.query(Channel).all()
    result = []
    for ch in channels:
        # 비밀방은 멤버만 볼 수 있음
        if ch.is_private:
            is_member = db.query(channel_members).filter(
                channel_members.c.user_id == current_user.id,
                channel_members.c.channel_id == ch.id,
            ).first()
            if not is_member:
                continue
        count = db.query(func.count(channel_members.c.user_id)).filter(
            channel_members.c.channel_id == ch.id
        ).scalar()
        result.append(ChannelOut(
            id=ch.id,
            name=ch.name,
            description=ch.description,
            is_private=ch.is_private,
            created_by=ch.created_by,
            member_count=count or 0,
        ))
    return result


@router.post("/api/channels", response_model=ChannelDetail)
def create_channel(
    req: ChannelCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if db.query(Channel).filter(Channel.name == req.name).first():
        raise HTTPException(status_code=400, detail="Channel name already exists")

    channel = Channel(
        name=req.name,
        description=req.description,
        is_private=req.is_private,
        created_by=current_user.id,
    )
    db.add(channel)
    db.commit()
    db.refresh(channel)

    # Auto-join creator
    db.execute(channel_members.insert().values(user_id=current_user.id, channel_id=channel.id))
    db.commit()

    return ChannelDetail(
        id=channel.id,
        name=channel.name,
        description=channel.description,
        is_private=channel.is_private,
        created_by=channel.created_by,
    )


@router.post("/api/channels/{channel_id}/join")
def join_channel(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")

    # 비밀방은 직접 참여 불가 (초대만 가능)
    if channel.is_private:
        raise HTTPException(status_code=403, detail="Private channel — invite only")

    existing = db.query(channel_members).filter(
        channel_members.c.user_id == current_user.id,
        channel_members.c.channel_id == channel_id,
    ).first()
    if not existing:
        db.execute(channel_members.insert().values(user_id=current_user.id, channel_id=channel_id))
        db.commit()

    return {"ok": True}


@router.post("/api/channels/{channel_id}/leave")
def leave_channel(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.execute(
        channel_members.delete().where(
            channel_members.c.user_id == current_user.id,
            channel_members.c.channel_id == channel_id,
        )
    )
    db.commit()
    return {"ok": True}


@router.get("/api/channels/{channel_id}/members", response_model=list[UserOut])
def get_channel_members(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    return channel.members


@router.post("/api/channels/{channel_id}/invite")
def invite_to_channel(
    channel_id: int,
    req: ChannelInvite,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")

    # 초대하는 사람이 멤버인지 확인
    is_member = db.query(channel_members).filter(
        channel_members.c.user_id == current_user.id,
        channel_members.c.channel_id == channel_id,
    ).first()
    if not is_member:
        raise HTTPException(status_code=403, detail="Only members can invite")

    added = []
    for uid in req.user_ids:
        existing = db.query(channel_members).filter(
            channel_members.c.user_id == uid,
            channel_members.c.channel_id == channel_id,
        ).first()
        if not existing:
            user = db.query(User).filter(User.id == uid).first()
            if user:
                db.execute(channel_members.insert().values(user_id=uid, channel_id=channel_id))
                added.append(uid)
    db.commit()
    return {"ok": True, "added": added}
