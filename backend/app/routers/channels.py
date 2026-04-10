from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..database import get_db
from ..models import User, Channel, channel_members
from ..schemas import ChannelCreate, ChannelOut, ChannelDetail, UserOut
from ..auth import get_current_user

router = APIRouter()


@router.get("/api/channels", response_model=list[ChannelOut])
def list_channels(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    channels = db.query(Channel).all()
    result = []
    for ch in channels:
        count = db.query(func.count(channel_members.c.user_id)).filter(
            channel_members.c.channel_id == ch.id
        ).scalar()
        result.append(ChannelOut(
            id=ch.id,
            name=ch.name,
            description=ch.description,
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
