# Pet Memory 最新整体 Roadmap（Phase 1–16）

> **唯一有效 Roadmap，最后更新：2026-08。**
>
> 本文档覆盖此前所有旧版 Phase 编号、Diary 规划与“AI 固定为 3D 宠物模型”的设想。若本文档与其他项目文档冲突，以本文档为准。

## 项目定位

Pet Memory 是一个面向宠物主人、同时服务于“陪伴中”和“纪念中”场景的 Web 产品：记录日常、时间线、照片、成长记录和重要瞬间，并承接离世后的回忆整理与纪念体验。

当前策略是先完成核心 Web 产品与真实数据链路，再进行产品收尾、AI、H5 与正式部署。

## 核心开发原则

1. 不重新创建项目，不运行 `nest new`、`git init`，也不创建 `backend/.git`。
2. 不删除或重写已验证的核心功能；不手动修改旧 Prisma migration。
3. 不提交 `.env`、`backend/uploads/`、`node_modules/`、`dist/` 或 `backend/dist/`。
4. 真实业务数据必须通过 API、NestJS、Prisma 和 PostgreSQL；不以 localStorage 保存完整 Pet、Timeline、Album 或 GrowthRecord。
5. localStorage 原则上只保存 `pet_memory_access_token` 和 `pet_memory_current_pet_id` 等必要轻量状态。
6. 示例 UI 可以保留，但不得伪装为真实数据，也不能自动写入 PostgreSQL。
7. Diary 已从产品移除：不要实现、恢复、添加 `/diary` 或 Diary 导航。
8. 每个 Phase 完成前必须执行相应 build、手动验收、自动化测试、Git safety check，再 commit/push。

## Phase 总览

| Phase | 名称 | 状态 |
|---|---|---|
| 1 | Backend Foundation | 已完成 |
| 2 | PostgreSQL + Prisma | 已完成 |
| 3 | Authentication | 已完成 |
| 4 | Pets Backend | 已完成 |
| 5 | Frontend Auth + Pets Integration | 已完成 |
| 6 | Upload & Image Storage | 已完成 |
| 7 | Timeline Backend Integration | 主体开发完成 |
| 8 | Album Backend Integration | 已完成并验收 |
| 9 | Growth Records Backend Integration | 主体完成，收尾优化中 |
| 10 | Remove Mock / Local Business State | 已完成人工验收 |
| 11 | Full-site Data Flow & Functional Closure | 待开发 |
| 12 | Final Frontend Product Adjustment | 待开发 |
| 13 | Backendize Phase 12 Changes | 待开发 |
| 14 | AI Experience Exploration & Integration | 待开发 |
| 15 | Responsive H5 | 待开发 |
| 16 | Production Deployment | 待开发 |

## Phase 1–8：已完成的基础与核心数据链路

- **Phase 1**：独立 NestJS 后端、`/api` 前缀、CORS、`GET /api/health`。
- **Phase 2**：PostgreSQL、Prisma、User/Pet、数据库健康检查。
- **Phase 3**：注册、登录、密码哈希、JWT、`/auth/me` 与接口保护。
- **Phase 4**：Pet CRUD、用户隔离、宠物归属校验与 living/memorial 状态。
- **Phase 5**：前端 Auth、CreatePet、Home 接入真实 API；仅保存 token 与 current pet ID。
- **Phase 6**：统一 `StorageService`、`UploadedFile`、图片上传与头像持久化；开发期文件位于 `backend/uploads/`。
- **Phase 7**：Timeline 的列表、新增、编辑、删除、刷新持久化与宠物/用户隔离。
- **Phase 8**：Album 的上传、照片记录、编辑、删除、刷新持久化与隔离。Home 陪伴中展示当前宠物最新上传照片；纪念中展示随机真实照片；无真实照片时使用相册首张示例，且复用同一详情弹窗。

## Phase 9 — Growth Records Backend Integration

Growth Records 已替代旧 Diary 规划。核心是当前宠物、当前用户隔离的 List/Create/Edit/Delete 和刷新持久化：

```text
GET    /api/growth-records?petId=...
POST   /api/growth-records
GET    /api/growth-records/:id
PATCH  /api/growth-records/:id
DELETE /api/growth-records/:id
```

记录包括疫苗、驱虫、体检、绝育、护理、其他等。疫苗与驱虫的记录名称、产品、厂商、备注、日期必须彼此独立；卡片显示产品/厂商、备注与对应日期。

引导示例不是数据库记录：编辑示例会 `POST` 创建真实记录并永久隐藏原示例；删除示例也必须持久化隐藏。Growth Records 仅属于 Pet，不因 living/memorial 切换而清空、分裂或重新生成示例。

## Phase 10 — Remove Mock / Local Business State

Phase 10 实现、自动化验证与人工验收均已完成。全项目已检查并清除作为真实业务 source of truth 的：

```text
mockData、demoSeedData、localStorage、sessionStorage、fakePet、mockPet、
mockPhotos、mockTimeline、mockGrowth、demoRecords
```

可保留相册示例照片、成长记录引导示例、空态及视觉 placeholder，但必须明确“示例 UI 不等于业务数据”，不得自动写入数据库。当前保留的 `sessionStorage` 仅用于相册轮播位置和示例 UI 隐藏状态等非业务界面状态；`timelineSeededAt` 仅作为既有 Prisma schema / migration 的历史兼容字段，当前不再触发 seed 写入。

## Phase 11 — Full-site Data Flow & Functional Closure

不大规模新增功能，重点完整走通 Register → Login → CreatePet → Home → Timeline → Album → Growth Records → living/memorial。

检查 currentPet/currentPetId、status、avatar、Timeline、Album、Growth Records 是否以后端为准；刷新不回退、不 seed、不产生写请求；补齐初始化 gate、骨架/加载、错误与重试、未授权处理，并排查重复 GET/POST/PATCH。E2E 覆盖 Auth、Pets、Timeline、Album 与 Growth Records。

## Phase 12 — Final Frontend Product Adjustment

在 Feature Freeze 前进行最后一轮产品与交互调整。可调整页面结构、卡片、Modal、Drawer、按钮、文案、入口和轻量交互；新想法可用临时前端 mock 验证，但不要因试验立即修改 Prisma。

结束条件：页面结构、功能入口、信息架构与核心交互稳定，进入 **FEATURE FREEZE**。

## Phase 13 — Backendize Phase 12 Changes

将 Phase 12 最终确认、需要持久化的功能正式后端化。逐项确认实体、字段/表、API、DTO、验证、用户/宠物隔离、刷新行为和测试；必要时新增 Prisma migration、NestJS 模块及前端 API client。

结束条件：新正式功能不再依赖临时 React state、mockData 或 localStorage 业务数据，进入 **BACKEND FREEZE**。

## Phase 14 — AI Experience Exploration & Integration

重新根据产品价值、成本、技术复杂度、作品展示价值和可扩展性选择 AI，不预设为 3D 模型。候选包括回忆故事/总结、年度报告、相册整理、图片分类/标签、自动时间线、纪念信、对话式回忆和成长总结。

AI 统一通过 `AiModule`、`AiController`、`AiService`、`AiTask`，前端采用创建任务 → processing → completed/failed 的流程。

## Phase 15 — Responsive H5

统一适配 Desktop、Tablet 与 Mobile Web（非微信小程序）。覆盖主要页面、导航、Drawer、Modal、触控尺寸、图片加载和移动端性能。

## Phase 16 — Production Deployment

部署前端、NestJS、云 PostgreSQL 与对象存储；生产环境使用 `prisma migrate deploy`，不使用 `prisma migrate dev`。配置域名、HTTPS、CORS、环境变量与日志，并完成注册到核心业务、AI（如启用）、H5 的全链路验收。

## 当前推荐顺序

```text
Phase 9 Final Acceptance
→ Phase 10 清理 Mock / localStorage Business Data
→ Phase 11 数据链路与功能收尾
→ Phase 12 产品调整（FEATURE FREEZE）
→ Phase 13 后端化（BACKEND FREEZE）
→ Phase 14 AI
→ Phase 15 Responsive H5
→ Phase 16 Production Deployment
```

## 每个 Phase 的执行规则

1. 先阅读本文件、`AGENTS.md`、`docs/PROGRESS.md` 和相关现有代码。
2. 先搜索、后增量修改；不假定文件存在，不跨 Phase 实现未来功能。
3. 完成前执行手动验收、前端 build、涉及后端时的 backend build、涉及 Prisma 时的校验/迁移检查及适用 E2E。
4. 做 Git safety check，并报告根因、改动文件、API/Prisma 变更、测试、构建结果与剩余风险。
