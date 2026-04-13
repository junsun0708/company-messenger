# Company Messenger

사내 메신저 애플리케이션 — 실시간 채널 메시징, DM, 파일 공유 지원

## 기능

- **사용자 인증** — 회원가입/로그인 (JWT 기반)
- **채널** — 채널 생성, 참여/탈퇴, 멤버 목록
- **실시간 메시징** — WebSocket 기반 채널 메시지 및 1:1 DM
- **파일 공유** — 이미지/파일 업로드 및 미리보기
- **타이핑 표시** — 상대방 입력 중 표시
- **온라인 상태** — 실시간 접속 상태 표시
- **프로필** — 표시 이름, 아바타 변경

## 기술 스택

| 영역 | 기술 |
|------|------|
| Backend | Python 3.12, FastAPI, SQLAlchemy, SQLite |
| Frontend | React 18, Vite, Tailwind CSS |
| 실시간 통신 | WebSocket (FastAPI native) |
| 인증 | JWT (python-jose), bcrypt |
| 배포 | Docker, docker-compose |

## 설치 및 실행

### Docker (권장)

```bash
docker compose up --build
```

브라우저에서 `http://localhost:8100` 접속

### 로컬 개발

**Backend:**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속 (API 프록시 → 8000)

## WebSocket 연결

WebSocket 엔드포인트: `ws://localhost:8100/ws/{token}`

1. 로그인 API(`POST /api/auth/login`)로 JWT 토큰을 발급받습니다.
2. 토큰을 URL 경로에 포함하여 WebSocket에 연결합니다.
3. 연결 후 JSON 메시지를 주고받습니다.

**메시지 타입:**

| type | 설명 | 필수 필드 |
|------|------|----------|
| `channel_message` | 채널 메시지 전송 | `content`, `channel_id` |
| `dm` | 1:1 DM 전송 | `content`, `receiver_id` |
| `typing` | 입력 중 표시 | `channel_id` 또는 `receiver_id` |

**수신 이벤트:**

| type | 설명 |
|------|------|
| `channel_message` | 채널 메시지 수신 |
| `dm` | DM 수신 |
| `typing` | 상대방 입력 중 |
| `online_status` | 사용자 접속 상태 변경 |

## 보안 주의사항

- **SECRET_KEY 변경 필수**: `docker-compose.yml`의 `SECRET_KEY` 환경변수를 반드시 안전한 값으로 변경하세요. 기본값(`change-me-in-production`)은 개발용이며 프로덕션에서 사용하면 안 됩니다.
- `.env` 파일에 시크릿을 저장하고 절대 커밋하지 마세요.
- 파일 업로드는 10MB 이하, 허용된 확장자(.jpg, .jpeg, .png, .gif, .pdf, .txt, .doc, .docx, .zip)만 가능합니다.

## 프로젝트 구조

```
company-messenger/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI 앱, CORS, 라우터 등록
│   │   ├── config.py         # 환경 변수 설정
│   │   ├── database.py       # SQLAlchemy 엔진/세션
│   │   ├── models.py         # DB 모델 (User, Channel, Message, DM)
│   │   ├── schemas.py        # Pydantic 스키마
│   │   ├── auth.py           # JWT 인증, 비밀번호 해싱
│   │   ├── websocket.py      # WebSocket 연결 관리
│   │   └── routers/
│   │       ├── users.py      # 인증/사용자 API
│   │       ├── channels.py   # 채널 CRUD API
│   │       ├── messages.py   # 메시지/DM 조회 API
│   │       └── files.py      # 파일 업로드 API
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api/              # API 클라이언트, WebSocket
│   │   ├── context/          # Auth, Chat 컨텍스트
│   │   ├── components/       # UI 컴포넌트
│   │   └── pages/            # 페이지 (Login, Register, Messenger)
│   └── package.json
├── uploads/                  # 업로드 파일 저장
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## 스크린샷

> 추후 스크린샷 추가 예정

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/auth/register` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/users` | 사용자 목록 |
| GET | `/api/users/me` | 내 프로필 |
| PUT | `/api/users/me` | 프로필 수정 |
| GET | `/api/channels` | 채널 목록 |
| POST | `/api/channels` | 채널 생성 |
| POST | `/api/channels/:id/join` | 채널 참여 |
| POST | `/api/channels/:id/leave` | 채널 탈퇴 |
| GET | `/api/channels/:id/messages` | 채널 메시지 |
| GET | `/api/dm/:userId/messages` | DM 메시지 |
| GET | `/api/dm/conversations` | DM 대화 목록 |
| POST | `/api/files/upload` | 파일 업로드 |
| WS | `/ws/:token` | WebSocket 연결 |
