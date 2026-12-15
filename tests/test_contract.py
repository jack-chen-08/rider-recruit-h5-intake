"""共用接口契约 v1 的契约测试（mocks/main.py）。

跑法：  python -m pytest tests/test_contract.py -q
覆盖：端点存在 / 字段形态 / 错误体 {code,message} / vault 只回掩码 / 幂等 / docs/openapi.json 同源。
"""

from __future__ import annotations

import json
import pathlib
import sys

import pytest
from fastapi.testclient import TestClient

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from mocks.main import app  # noqa: E402

client = TestClient(app)


def new_session() -> str:
    r = client.post("/api/v1/agent/sessions")
    assert r.status_code == 200
    body = r.json()
    assert set(body) >= {"session_id", "retention_until", "server_time"}
    return body["session_id"]


def say(sid: str, text: str, mid: str) -> dict:
    r = client.post(f"/api/v1/agent/sessions/{sid}/messages", json={"text": text, "client_msg_id": mid})
    assert r.status_code == 200, r.text
    return r.json()


# ---------------------------------------------------------------- 健康/端点
def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_endpoints_present():
    paths = client.get("/openapi.json").json()["paths"]
    for p in (
        "/health",
        "/api/v1/agent/sessions",
        "/api/v1/agent/sessions/{session_id}/messages",
        "/api/v1/vault/tokenize",
        "/api/v1/vault/detokenize",
    ):
        assert p in paths, f"缺端点 {p}"


# ---------------------------------------------------------------- 对话契约
def test_message_fields():
    sid = new_session()
    out = say(sid, "张三", "m-0001-profile")
    assert set(out) >= {"reply", "quick_replies", "progress", "actions", "echoed_client_msg_id"}
    assert out["echoed_client_msg_id"] == "m-0001-profile"
    assert set(out["progress"]) >= {"done", "total", "fields"}
    assert out["progress"]["total"] == 7


def test_seven_fields_then_done():
    sid = new_session()
    answers = ["张三", "1996-03", "南山区", "全职", "有", "明天", "做过 1 年"]
    last = None
    for i, a in enumerate(answers):
        last = say(sid, a, f"m-seven-{i:02d}")
    assert last["progress"]["done"] == 7
    types = {x["type"] for x in last["actions"]}
    assert {"card", "navigate"} <= types


def test_idempotent_replay():
    sid = new_session()
    first = say(sid, "张三", "m-idem-0001")
    again = say(sid, "张三", "m-idem-0001")
    assert again.get("duplicate") is True
    assert again["reply"] == first["reply"]


def test_booking_action():
    sid = new_session()
    out = say(sid, "预约 示例站点 01 · 科技园站 | 明天 10:00-11:00", "m-book-0001")
    bk = [a for a in out["actions"] if a["type"] == "booking_confirmed"]
    assert bk, out
    b = bk[0]["booking"]
    assert set(b) >= {"booking_id", "site_name", "slot", "status", "created_at"}
    assert b["booking_id"].startswith("bk_")


# ---------------------------------------------------------------- 错误体 {code,message}
def test_error_body_session_not_found():
    r = client.post("/api/v1/agent/sessions/sess_nope/messages", json={"text": "hi", "client_msg_id": "m-err-0001"})
    assert r.status_code == 404
    body = r.json()
    assert body == {"code": "session_not_found", "message": body["message"]}
    assert isinstance(body["message"], str) and body["message"]
    assert "detail" not in body


def test_error_body_invalid_phone():
    r = client.post("/api/v1/vault/tokenize", json={"type": "phone", "value": "12345"})
    assert r.status_code == 422
    body = r.json()
    assert body["code"] == "invalid_phone_format"
    assert set(body) == {"code", "message"}


def test_error_body_token_not_found():
    r = client.post("/api/v1/vault/detokenize", json={"token": "vt_nonexistent000", "reason": "测试"})
    assert r.status_code == 404
    body = r.json()
    assert body == {"code": "token_not_found", "message": body["message"]}


def test_error_body_validation():
    r = client.post("/api/v1/vault/tokenize", json={"type": "phone", "value": "13800138000"})
    assert r.status_code == 200
    r = client.post("/api/v1/vault/tokenize", json={"type": "x"})
    assert r.status_code == 422
    body = r.json()
    assert body["code"] == "validation_error"
    assert set(body) == {"code", "message"}


# ---------------------------------------------------------------- Vault 契约
def test_vault_tokenize_masked_only():
    r = client.post("/api/v1/vault/tokenize", json={"type": "phone", "value": "13800138000"})
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"token", "type", "masked"}
    assert body["masked"] == "138****8000"
    assert "13800138000" not in json.dumps(body)


def test_vault_detokenize_roundtrip():
    tok = client.post("/api/v1/vault/tokenize", json={"type": "phone", "value": "13800138000"}).json()["token"]
    r = client.post("/api/v1/vault/detokenize", json={"token": tok, "reason": "站长联系"})
    assert r.status_code == 200
    body = r.json()
    assert body["value"] == "13800138000"
    assert body["reason"] == "站长联系"


def test_phone_in_chat_never_echoed():
    sid = new_session()
    out = say(sid, "我的手机 13800138000", "m-phone-0001")
    assert "13800138000" not in json.dumps(out, ensure_ascii=False)
    assert any(a["type"] == "require_vault" for a in out["actions"])


# ---------------------------------------------------------------- 文档同源
def test_openapi_doc_matches_app():
    doc = json.loads((ROOT / "docs" / "openapi.json").read_text(encoding="utf-8"))
    live = client.get("/openapi.json").json()
    assert set(doc["paths"]) == set(live["paths"]), "docs/openapi.json 与实现不同源，请重新导出"
    assert doc["info"]["version"] == live["info"]["version"]
