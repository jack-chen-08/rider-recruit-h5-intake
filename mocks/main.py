"""ClawHunt H5 招聘信息收集 —— 合成数据 Mock 服务 (FastAPI).

仅暴露 4 个业务端点 + 1 个健康检查:
  POST /api/v1/agent/sessions                     -> {session_id}
  POST /api/v1/agent/sessions/{id}/messages       -> {reply, quick_replies, progress, actions}
  POST /api/v1/vault/tokenize                     -> {token}
  POST /api/v1/vault/detokenize                   -> {value}
  GET  /health                                    -> {status: ok}

全部数据为进程内合成数据, 不落盘、不含任何真实个人信息。
"""

from __future__ import annotations

import os
import re
import secrets
import time
import uuid
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

RETENTION_DAYS = int(os.getenv("RETENTION_DAYS", "90"))
MAX_TEXT = 200

app = FastAPI(title="ClawHunt H5 Mock API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------- 契约 v1 错误体 {code, message}
ERROR_MESSAGE = {
    "session_not_found": "session_id 不存在或已过期",
    "invalid_phone_format": "phone 须为 11 位大陆手机号",
    "token_not_found": "vault token 不存在",
}


@app.exception_handler(HTTPException)
async def _http_exc(_: Request, exc: HTTPException) -> JSONResponse:
    code = exc.detail if isinstance(exc.detail, str) else "error"
    message = ERROR_MESSAGE.get(code, str(exc.detail))
    return JSONResponse(status_code=exc.status_code, content={"code": code, "message": message})


@app.exception_handler(RequestValidationError)
async def _validation_exc(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = (exc.errors() or [{}])[0]
    loc = ".".join(str(x) for x in first.get("loc", [])[1:]) or "body"
    return JSONResponse(
        status_code=422,
        content={"code": "validation_error", "message": f"{loc}: {first.get('msg', 'invalid')}"},
    )

# ---------------------------------------------------------------- 槽位定义
FIELD_ORDER = [
    "name",
    "birth_ym",
    "area_text",
    "job_type",
    "has_ebike",
    "start_text",
    "experience_text",
]
FIELD_LABEL = {
    "name": "称呼",
    "birth_ym": "出生年月",
    "area_text": "意向区域",
    "job_type": "岗位意向",
    "has_ebike": "是否有电动车",
    "start_text": "可到岗时间",
    "experience_text": "配送经验",
}
FIELD_ASK = {
    "name": "好的，请问怎么称呼您？",
    "birth_ym": "您的出生年月是？（格式 YYYY-MM，例如 1998-05）",
    "area_text": "您希望在哪个区域跑单？填到区/县即可。",
    "job_type": "岗位意向是全职、兼职，还是待定？",
    "has_ebike": "您目前有电动车吗？",
    "start_text": "最快什么时候可以到岗？",
    "experience_text": "之前有配送相关经验吗？大概多久？",
}
FIELD_QUICK = {
    "name": [],
    "birth_ym": ["1996-03", "2000-06", "2003-09"],
    "area_text": ["南山区", "朝阳区", "天河区"],
    "job_type": ["全职", "兼职", "待定"],
    "has_ebike": ["有", "没有", "打算买"],
    "start_text": ["明天", "本周内", "下周一"],
    "experience_text": ["做过 1 年", "完全没做过", "做过其他配送"],
}
DONE_REPLY = "7 项信息都齐了 ✅ 我先把可报名的站点和常见政策发您，您可以直接约面试时间。"
DONE_QUICK = ["看政策问答", "看附近站点", "去预约"]

PHONE_RE = re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")
BIRTH_RE = re.compile(r"((?:19|20)\d{2})\s*[-/年.]\s*(\d{1,2})")

SESSIONS: dict[str, dict[str, Any]] = {}
VAULT: dict[str, dict[str, Any]] = {}


def now_ts() -> int:
    return int(time.time())


def mask_phone(value: str) -> str:
    return f"{value[:3]}****{value[-4:]}"


# ---------------------------------------------------------------- 归一化
def normalize(field: str, text: str) -> str | None:
    """把用户输入归一化到该槽位的标准值；无法识别返回 None。"""
    t = text.strip()
    if not t:
        return None
    if field == "birth_ym":
        m = BIRTH_RE.search(t)
        if not m:
            return None
        year, month = int(m.group(1)), int(m.group(2))
        if not 1 <= month <= 12 or not 1940 <= year <= 2015:
            return None
        return f"{year}-{month:02d}"
    if field == "job_type":
        for v in ("全职", "兼职", "待定"):
            if v in t:
                return v
        return None
    if field == "has_ebike":
        if re.search(r"(没有|没买|无车|不需要)", t):
            return "没有"
        if re.search(r"(打算买|准备买|想买)", t):
            return "打算买"
        if "有" in t:
            return "有"
        return None
    if field == "name":
        if len(t) > 20 or PHONE_RE.search(t) or BIRTH_RE.search(t):
            return None
        return t
    if field == "area_text":
        if len(t) > 30:
            return None
        return t
    if field in ("start_text", "experience_text"):
        if len(t) > 60:
            return None
        return t
    return None


def next_field(slots: dict[str, str]) -> str | None:
    for f in FIELD_ORDER:
        if not slots.get(f):
            return f
    return None


def progress_of(slots: dict[str, str]) -> dict[str, Any]:
    done = [f for f in FIELD_ORDER if slots.get(f)]
    return {
        "done": len(done),
        "total": len(FIELD_ORDER),
        "fields": done,
        "labels": [FIELD_LABEL[f] for f in done],
        "remaining": [FIELD_LABEL[f] for f in FIELD_ORDER if not slots.get(f)],
    }


def reply_for(slots: dict[str, str]) -> tuple[str, list[str]]:
    nf = next_field(slots)
    if nf is None:
        return DONE_REPLY, DONE_QUICK
    done = len([f for f in FIELD_ORDER if slots.get(f)])
    return f"（{done}/7）{FIELD_ASK[nf]}", FIELD_QUICK[nf]


def booking_action(text: str) -> dict[str, Any]:
    """从「预约 xx 站点 时段」文本中抽取预约信息，返回 booking_confirmed action。"""
    body = text.replace("预约", "", 1).strip()
    site, _, slot = body.partition("|")
    return {
        "type": "booking_confirmed",
        "booking": {
            "booking_id": "bk_" + uuid.uuid4().hex[:10],
            "site_name": site.strip() or "合成站点",
            "slot": slot.strip() or "待确认",
            "status": "confirmed",
            "created_at": now_ts(),
            "note": "演示数据，非真实面试安排",
        },
    }


# ---------------------------------------------------------------- 模型
class SessionOut(BaseModel):
    session_id: str
    retention_until: str
    server_time: int


class MessageIn(BaseModel):
    text: str = Field(min_length=0, max_length=MAX_TEXT)
    client_msg_id: str = Field(min_length=6, max_length=80)


class Progress(BaseModel):
    done: int
    total: int
    fields: list[str]
    labels: list[str] = []
    remaining: list[str] = []


class MessageOut(BaseModel):
    reply: str
    quick_replies: list[str]
    progress: Progress
    actions: list[dict[str, Any]]
    echoed_client_msg_id: str
    duplicate: bool = False


class TokenizeIn(BaseModel):
    type: str = Field(min_length=2, max_length=20)
    value: str = Field(min_length=1, max_length=120)


class TokenOut(BaseModel):
    token: str
    type: str
    masked: str


class DetokenizeIn(BaseModel):
    token: str = Field(min_length=6, max_length=120)
    reason: str = Field(min_length=2, max_length=200)


class DetokenizeOut(BaseModel):
    value: str
    type: str
    reason: str


# ---------------------------------------------------------------- 端点
@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "sessions": len(SESSIONS), "tokens": len(VAULT), "ts": now_ts()}


@app.post("/api/v1/agent/sessions", response_model=SessionOut)
def create_session() -> SessionOut:
    sid = "sess_" + uuid.uuid4().hex
    SESSIONS[sid] = {
        "slots": {},
        "seen": {},
        "responses": {},
        "created_at": now_ts(),
        "log": [],
    }
    return SessionOut(
        session_id=sid,
        retention_until=time.strftime(
            "%Y-%m-%d", time.localtime(now_ts() + RETENTION_DAYS * 86400)
        ),
        server_time=now_ts(),
    )


@app.post("/api/v1/agent/sessions/{session_id}/messages", response_model=MessageOut)
def post_message(session_id: str, body: MessageIn) -> MessageOut:
    sess = SESSIONS.get(session_id)
    if sess is None:
        raise HTTPException(status_code=404, detail="session_not_found")

    # --- 幂等: 同一 client_msg_id 只处理一次, 重放直接回放上次结果
    if body.client_msg_id in sess["seen"]:
        cached = dict(sess["responses"][body.client_msg_id])
        cached["duplicate"] = True
        return MessageOut(**cached)

    text = (body.text or "").strip()
    slots: dict[str, str] = sess["slots"]
    actions: list[dict[str, Any]] = []

    if PHONE_RE.search(text) and not text.startswith("预约"):
        # 手机号永不入库, 只提示走 vault 脱敏
        reply = "为保护隐私，手机号不会进入对话记录；请在下方「绑定手机号」里提交，系统只保存脱敏后的掩码。"
        quick: list[str] = []
        actions.append({"type": "require_vault", "field": "phone"})
    elif text.startswith("预约") or text.startswith("booking:"):
        act = booking_action(text)
        actions.append(act)
        reply = (
            f"预约已提交：{act['booking']['site_name']} · {act['booking']['slot']}。"
            "结果页可查看预约号。"
        )
        quick = ["查看我的信息"]
    else:
        nf = next_field(slots)
        value = normalize(nf, text) if nf else None
        if nf and value is not None:
            slots[nf] = value
            reply, quick = reply_for(slots)
            actions.append({"type": "slot_filled", "field": nf, "label": FIELD_LABEL[nf]})
        elif nf:
            reply = f"这个我没太识别出来～ {FIELD_ASK[nf]}"
            quick = FIELD_QUICK[nf]
        else:
            reply, quick = DONE_REPLY, DONE_QUICK

        if next_field(slots) is None:
            actions.append({"type": "card", "card": "policy_qa"})
            actions.append({"type": "card", "card": "site_recommend"})
            actions.append({"type": "navigate", "to": "/sites"})

    payload = MessageOut(
        reply=reply,
        quick_replies=quick,
        progress=Progress(**progress_of(slots)),
        actions=actions,
        echoed_client_msg_id=body.client_msg_id,
        duplicate=False,
    )
    sess["seen"][body.client_msg_id] = now_ts()
    sess["responses"][body.client_msg_id] = payload.model_dump()
    sess["log"].append({"text": text, "client_msg_id": body.client_msg_id})
    return payload


@app.post("/api/v1/vault/tokenize", response_model=TokenOut)
def tokenize(body: TokenizeIn) -> TokenOut:
    if body.type == "phone" and not PHONE_RE.fullmatch(body.value.strip()):
        raise HTTPException(status_code=422, detail="invalid_phone_format")
    token = "vt_" + secrets.token_hex(16)
    masked = mask_phone(body.value.strip()) if body.type == "phone" else "***"
    VAULT[token] = {"type": body.type, "value": body.value.strip(), "masked": masked, "ts": now_ts()}
    return TokenOut(token=token, type=body.type, masked=masked)


@app.post("/api/v1/vault/detokenize", response_model=DetokenizeOut)
def detokenize(body: DetokenizeIn) -> DetokenizeOut:
    item = VAULT.get(body.token)
    if item is None:
        raise HTTPException(status_code=404, detail="token_not_found")
    # 每次解盲都留痕(仅内存日志)
    item.setdefault("reasons", []).append({"reason": body.reason, "ts": now_ts()})
    return DetokenizeOut(value=item["value"], type=item["type"], reason=body.reason)
