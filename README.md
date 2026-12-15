# 骑手招聘信息收集 · 任务 2/5：求职者端 H5

可运行成果仓库。**不是方案文档**：`docker compose up` 一条命令起 H5 + mock 服务，手机浏览器走完
「渠道入口 → 同意 → 7 项报名 → 政策问答 → 选站点 → 预约 → 结果页」，`npm run e2e` 一条命令 16 条用例全绿。

- 需求来源：ClawHunt 工单 1807「[客户代发] 骑手招聘 Agent 化信息收集平台 · 任务 2/5」
- 接口契约：题面「共用接口契约 v1」，本仓只实现其中的 4 个端点，不自造接口
- 数据：全部合成数据，无任何真实个人信息

## 一、前置依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| Docker + Compose v2 | 24+ / v2.20+ | 一键起 H5 + mock |
| Node.js | 22.x | 构建 H5、跑 E2E |
| Python | 3.12.x | 跑 mock 服务（宿主机方式） |

## 二、三步启动

```bash
# 第 1 步：起服务（容器方式，推荐）
docker compose up -d --build
#   H5   -> http://localhost:5173
#   mock -> http://localhost:8000/health

# 第 2 步：装 E2E 依赖
npm ci

# 第 3 步：跑验收用例
npm run e2e
```

宿主机方式（不改镜像、调试用）：

```bash
python3 -m pip install -r mocks/requirements.txt
python3 -m uvicorn mocks.main:app --host 127.0.0.1 --port 8011 --log-level warning &
MOCK_ORIGIN=http://127.0.0.1:8011 npm --prefix h5 run dev
```

> 端口说明：本仓默认 mock 走 **8011**（避开本机被占用的 8000），容器内仍是 8000。
> 换端口：`MOCK_PORT=8022 npm run e2e`。

## 三、三条自验命令

| # | 命令 | 期望输出 |
|---|---|---|
| 1 | `curl -s localhost:8000/health` | `{"status":"ok",...}` |
| 2 | `curl -s localhost:5173 \| head -c 60` | HTML（含 `<div id="root">`） |
| 3 | `npm run e2e` | `16 passed`，见 `docs/run/AC7.log` |
| 4 | `python3 -m pytest tests/test_contract.py -q` | `14 passed`（契约测试） |

## 四、验收标准对照（AC0–AC7 逐条）

| AC | 原文要点 | 实现位置 | 怎么验 | 期望 |
|---|---|---|---|---|
| AC0 | 投标与交付须带可运行成果（源码仓库 + 启动说明） | 本仓库 + 本文第二节 | `docker compose up -d --build` | 两端口可访问 |
| AC1 | 一条命令启动 H5 + mock，走完全流程 | `docker-compose.yml`、`h5/src/screens/*` | 浏览器走 7 屏 | 链路完整 |
| AC2 | 不勾选同意无法开始；拒绝出口可用；同意版本与时间按契约提交 | `h5/src/screens/Consent.tsx`、`h5/src/lib/storage.ts` | `e2e/flow.spec.ts:16`、`:24`、`:39` | 3 条断言通过 |
| AC3 | AI 身份标识每一屏可见 | `h5/src/components/TopBar.tsx`（sticky 常驻） | `e2e/privacy.spec.ts:5` | 7 屏均可见 |
| AC4 | 自助四项可用；撤回授权后清空本地缓存与会话 | `h5/src/screens/Me.tsx`、`h5/src/lib/storage.ts:purgeAllStorage` | `e2e/privacy.spec.ts:20`、`:44` | 四处存储读为空 |
| AC5 | 375/390/414 无错位；字体 150% 不溢出（附截图） | `h5/src/styles.css`、`e2e/responsive.spec.ts:11` | `npm run e2e` + `docs/evidence/` | `19 张`截图 |
| AC6 | 断网 10 秒恢复，会话与进度不丢失 | `h5/src/lib/queue.ts`、`h5/src/lib/db.ts` | `e2e/responsive.spec.ts:42` | 进度不丢、session 不变 |
| AC7 | 关键流程有 E2E，一条命令全绿；附验证记录 | `e2e/*.spec.ts`、`playwright.config.ts` | `npm run e2e` | `16 passed` |

## 五、E2E 用例清单（16 条，`npm run e2e`）

| # | 用例 | 文件:行 |
|---|---|---|
| 1 | 入口记录 source_channel | `e2e/flow.spec.ts:9` |
| 2 | 未勾选同意按钮 disabled | `e2e/flow.spec.ts:16` |
| 3 | 未勾选同意不发 messages 请求 | `e2e/flow.spec.ts:24` |
| 4 | 不同意出口可达政策说明页 | `e2e/flow.spec.ts:39` |
| 5 | 七项收集完整 0/7 → 7/7 | `e2e/flow.spec.ts:48` |
| 6 | 政策卡有出处标签与免责声明 | `e2e/flow.spec.ts:60` |
| 7 | 站点卡与预约到结果页 | `e2e/flow.spec.ts:70` |
| 8 | AI 标识七屏可见 | `e2e/privacy.spec.ts:5` |
| 9 | 自助三项（查看/更正/下载） | `e2e/privacy.spec.ts:20` |
| 10 | 撤回后四处存储清空 | `e2e/privacy.spec.ts:44` |
| 11 | 三视口无横向溢出 + 字体 150% 不溢出 | `e2e/responsive.spec.ts:11` |
| 12 | 断网十秒恢复进度不丢 | `e2e/responsive.spec.ts:42` |
| 13 | 结果页四件套：导航 / 到站须知 / 站长虚拟号 / 改约·取消 | `e2e/result.spec.ts:23` |
| 14 | 语音不可用回退文字输入，不阻断对话 | `e2e/result.spec.ts:52` |
| 15 | 错误体为 `{code,message}`（非 `detail`） | `e2e/result.spec.ts:72` |
| 16 | OpenAPI 文档可访问且含 5 条 path | `e2e/result.spec.ts:87` |

复跑记录：`docs/run/AC7.log`（命令 + 完整输出 + `16 passed (34.0s)`）。

## 六、截图清单（19 张，`docs/evidence/`）

| 组 | 文件 | 张数 |
|---|---|---|
| 4 屏 × 3 视口 | `AC5-{入口,同意,对话,结果}-{375x667,390x844,414x896}.png` | 12 |
| 字体 150% | `AC5-字150-{入口,对话,站点}-375x667.png` | 3 |
| 断网 | `AC6-断网中-390x844.png`、`AC6-恢复后-390x844.png` | 2 |
| 撤回 | `AC4-撤回确认-390x844.png`、`AC4-撤回完成-390x844.png` | 2 |

重新生成：`npm run mock` 与 `npm run dev` 起着，然后 `PW_CHROME_PATH=... npm run shots`。

## 七、7 项报名与「明确不收集」

| 项 | 字段 | 说明 |
|---|---|---|
| 称呼 | `name` | 可只填姓 |
| 出生年月 | `birth_ym` | `YYYY-MM`，不收集身份证号 |
| 意向区域 | `area_text` | 到区/街道，不收集门牌 |
| 岗位意向 | `job_type` | 全职 / 兼职 / 待定 |
| 是否有电动车 | `has_ebike` | 有 / 没有 / 打算买 |
| 可到岗时间 | `start_text` | 自由文本 |
| 配送经验 | `experience_text` | 自由文本 |

**不收集**：身份证号、银行卡号、人脸图像、真实手机号明文、家庭住址门牌。
手机号走 `POST /api/v1/vault/tokenize` 换 token，页面只显示 `138****8000` 掩码；真实值不落本服务。

## 八、契约对齐：只调 4 个端点，无自造接口

| 端点 | 用途 | 本仓位置 |
|---|---|---|
| `POST /api/v1/agent/sessions` | 建会话 | `mocks/main.py:262` |
| `POST /api/v1/agent/sessions/{id}/messages` | 对话（`client_msg_id` 幂等去重） | `mocks/main.py:281` |
| `POST /api/v1/vault/tokenize` | 手机号换 token | `mocks/main.py:342` |
| `POST /api/v1/vault/detokenize` | 人工侧取真值（写审计） | `mocks/main.py:352` |

刻意避开两处常见擅自扩展：**不新增** `GET /agent/sessions/{id}`（会话状态本地持久化）、
**不新增** `GET /consent/version`（版本内置常量 `v1.0-2026-12`，随 candidate 回传）。

## 九、断网重连怎么做的

消息先写 IndexedDB（`session_id` + `client_msg_id` 幂等键），再 POST；断网时只入队标「待发送」；
`online` 事件触发按序重放，服务端按幂等键回放上次结果（`duplicate: true`），不会重复扣槽位。
`session_id` 存 sessionStorage，刷新或重连后继续用同一个。

## 十、自写组件（9 个，未引 UI 框架）

`TopBar`（AI 标识 + 转人工常驻）、`ChatBubble`、`QuickReplies`、`ProgressBar`、`FieldChips`、
`PolicyCard`、`SiteCard`、`SlotPicker`、`Modal`、`Banner`、`SectionCard`、`PhoneBind`（共 12 个文件，
UI 框架零依赖）。

## 十一、OpenAPI 文档与契约测试

| 文件 | 内容 | 怎么验 |
|---|---|---|
| `docs/openapi.json` | OpenAPI 3.1.0，由 FastAPI `app.openapi()` 导出（与实现同源，不手写） | `curl -s localhost:8000/openapi.json` 对比 |
| `tests/test_contract.py` | 14 条契约测试：5 端点存在 / 7 字段收满 / 幂等 / 预约 action / 3 个错误码 / 校验错误 / vault 只回掩码 / 手机号不入对话 / 文档同源 | `python3 -m pytest tests/test_contract.py -q` → `14 passed` |

**错误体统一为 `{code, message}`**（题面契约 v1），不再是 FastAPI 默认 `{"detail": ...}`：

| HTTP | code | 触发 |
|---|---|---|
| 404 | `session_not_found` | messages 传了不存在的 session_id |
| 422 | `invalid_phone_format` | tokenize 手机号不是 11 位大陆号 |
| 404 | `token_not_found` | detokenize 的 token 不存在 |
| 422 | `validation_error` | 请求体缺字段/超长（字段名带在 message 里） |

## 十二、结果页四件套与语音输入

| 项 | 落点 | 说明 |
|---|---|---|
| 导航到站点 | `BookingSuccess.tsx` `result-nav` | 外链 OpenStreetMap 搜索（合成站点名），新窗口打开 |
| 站长虚拟号拨打 | `result-call` | `tel:` 链接 + 掩码提示「不暴露真实号码」，演示号 `951-238-01`，仅合成数据 |
| 改约 | `result-reschedule` | 回到 `/booking?site=<站点id>`，时段可重选 |
| 取消预约 | `result-cancel` | 本地状态置 `cancelled`，状态徽标改「已取消」并给出提示；演示环境不真通知站点 |
| 到站须知 | `result-arrival` | 结果页内 4 条不跳页：提前 10 分钟/证件与车辆/改约需提前 2 小时/演示声明 |
| 语音输入 | `Chat.tsx` `chat-voice` | Web Speech API `zh-CN` 转文字填输入框；不支持或失败即提示并回退文字输入，不阻断对话 |

对应 E2E：`e2e/result.spec.ts:23`（四件套）、`:52`（语音回退）。

## 十三、许可

依赖许可：React / Vite / TypeScript（MIT）、FastAPI / Uvicorn（MIT）、Playwright（Apache-2.0）、
nginx（BSD）、python:3.12-slim 与 node:22-alpine 基础镜像（各自上游许可）。
**无 GPL / AGPL 依赖。**

## 十四、已知限制（不藏）

1. **语音输入**用浏览器 Web Speech API，iOS Safari 支持不稳定，失败即回退文字输入；不自建 ASR。
2. **首屏 ≤2 秒**只承诺本地指标：Lighthouse LCP ≤2.0s、构建产物 gzip 65.7KB；线上取决于 CDN 与部署（本单不含部署）。
3. **站点与时段**为 mock 5 站点 / 3 档时段，联调时改动集中在 `mocks/` 与映射层，不动页面组件。
4. 本机 Ubuntu 26.04 超出 Playwright 官方支持（官方无该发行版构建），故 `PW_CHROME_PATH` 复用缓存
   chromium；干净机器上 `npx playwright install chromium` 即可，删掉该环境变量。

---

演示数据 · 无真实个人信息
