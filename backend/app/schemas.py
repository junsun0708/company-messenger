from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# Auth
class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)
    display_name: Optional[str] = Field(None, max_length=100)


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)


class AuthResponse(BaseModel):
    id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    token: str


# User
class UserOut(BaseModel):
    id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    is_online: bool = False

    class Config:
        from_attributes = True


class UserProfile(BaseModel):
    id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None

    class Config:
        from_attributes = True


class UpdateProfileRequest(BaseModel):
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None


# Channel
class ChannelCreate(BaseModel):
    name: str
    description: Optional[str] = None
    is_private: bool = False


class ChannelOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_private: bool = False
    created_by: int
    member_count: int = 0

    class Config:
        from_attributes = True


class ChannelDetail(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_private: bool = False
    created_by: int

    class Config:
        from_attributes = True


class ChannelInvite(BaseModel):
    user_ids: list[int]


# Message
class MessageUserOut(BaseModel):
    id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None


class MessageOut(BaseModel):
    id: int
    content: Optional[str] = None
    user: MessageUserOut
    channel_id: int
    file_url: Optional[str] = None
    file_name: Optional[str] = None
    created_at: datetime


class DMOut(BaseModel):
    id: int
    content: Optional[str] = None
    user: MessageUserOut
    receiver_id: int
    file_url: Optional[str] = None
    file_name: Optional[str] = None
    created_at: datetime


class DMConversation(BaseModel):
    user: UserOut
    last_message: Optional[str] = None
    unread_count: int = 0


# File
class FileUploadResponse(BaseModel):
    file_url: str
    file_name: str
    file_size: int
