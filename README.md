# AI Pet Memory Website Demo

**A full-stack pet memory product for companionship records, memorial experiences, and structured pet care history.**

这是一个基于 **React + TypeScript + NestJS + PostgreSQL + Prisma** 开发的宠物记忆网站。项目围绕宠物陪伴与离世纪念场景，提供真实登录、宠物档案、图片上传、首页、时间线、相册和成长记录等功能，用于打造面向宠物主人的情感化数字记忆空间。

当前阶段规划、范围与优先级请以 [docs/ROADMAP.md](docs/ROADMAP.md) 为准；旧版 `TASKS.md` 仅保留为历史参考。

---

## What This Demo Does｜项目功能

这个 Demo 主要展示一个宠物记忆网站的完整前端交互流程：

* 用户登录与注册
* 创建宠物档案
* 上传宠物形象参考图
* 查看宠物首页
* 记录宠物时间线
* 管理宠物相册
* 保存成长与健康记录
* 在“陪伴中”和“纪念中”两种状态之间切换页面内容与视觉风格

项目中的宠物状态分为：

* **Companionship Mode｜陪伴中**：偏向日常陪伴、成长记录和生活信息展示
* **Memorial Mode｜纪念中**：偏向照片回忆、纪念时间线和生前记录整理

---

## Product Direction｜产品方向

项目当前优先完成真实业务数据链路：认证、宠物、图片、时间线、相册和成长记录均逐步以后端 API 与 PostgreSQL 为数据来源。

AI 能力将在后续 Phase 14 根据产品价值、成本和技术可行性重新评估；项目不再把“AI = 3D 宠物模型”作为固定方案。

现有 3D 宠物展示仅为早期交互 Demo 与可选视觉体验，不代表已接入真实 AI 生成服务。


---

## Main Features｜主要模块

### Home｜首页

首页展示宠物的核心信息、状态内容和回忆内容。
陪伴中状态强调日常陪伴和成长动态；纪念中状态强调照片回忆和纪念氛围。

### Timeline｜时间线

时间线用于记录宠物生命中的重要节点，例如第一次回家、生日、玩耍瞬间、外出散步和纪念日等。

### Album｜相册

相册用于集中保存和展示宠物照片，也可以作为首页“珍贵瞬间”内容的来源。

### Growth Records｜成长记录

成长记录用于保存宠物更结构化的健康与成长信息，包括：

* 疫苗
* 驱虫
* 体检
* 绝育
* 护理
* 就诊记录
* 其他成长事件

陪伴中状态下，成长记录更偏向日常健康管理；纪念中状态下，成长记录更偏向整理宠物生前的重要记录。


---

## Tech Stack｜技术栈

* **React**：构建前端页面与组件
* **TypeScript**：定义核心数据类型，提高代码结构清晰度
* **Vite**：项目构建与本地开发环境
* **Tailwind CSS**：页面样式与响应式布局
* **NestJS**：提供认证、宠物、上传、时间线、相册和成长记录 API
* **PostgreSQL + Prisma**：持久化真实业务数据
* **JWT**：身份认证与接口保护
* **localStorage**：仅保存必要的轻量客户端状态，例如访问令牌和当前宠物 ID
* **Mock / Example UI**：仅用于产品引导或视觉占位，不作为真实业务数据来源

---

## How to Run｜如何打开 Demo

### 1. Clone the repository

```bash
git clone https://github.com/williamqdy/ai-pet-memory-website-demo.git
cd ai-pet-memory-website-demo
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

### 4. Open in browser

运行成功后，在浏览器中打开终端显示的本地地址，通常是：

```bash
http://localhost:5173/
```

---

## Project Structure｜项目结构

```bash
src/
├── assets/              # 图片与视觉素材
├── components/          # 通用组件
├── data/                # 示例 UI 与静态数据
├── pages/               # 页面文件
├── types/               # TypeScript 类型定义
├── utils/               # 客户端辅助工具
├── App.tsx              # 路由与页面入口
├── main.tsx             # React 入口文件
└── index.css            # 全局样式

public/
├── images/              # 静态图片资源
└── models/              # 早期 3D Demo 静态资源（可选）
```

---

## Demo Notes｜Demo 说明

项目已接入 NestJS、PostgreSQL、Prisma、JWT 与本地开发期图片存储。Timeline、Album 和 Growth Records 等核心业务数据以后端为 source of truth；示例 UI 不会自动写入数据库。

AI 体验、移动端适配与生产部署尚处于后续 Roadmap 阶段。有关 AI 形态、对象存储和正式上线的决策，请参考 `docs/ROADMAP.md`。

---

## Highlights｜项目亮点

* 围绕宠物陪伴和离世纪念两个场景进行产品设计
* 使用“陪伴中 / 纪念中”状态系统改变页面内容和视觉风格
* 认证、宠物、上传、时间线、相册和成长记录逐步接入真实后端数据链路
* 示例照片与成长记录示例仅作为引导 UI，不会自动写入数据库
* 将首页、时间线、相册和成长记录拆分为清晰的信息模块
* 使用右侧抽屉完成新增内容操作，减少页面跳转
* 使用 TypeScript 类型定义组织核心数据
* 以 API 与 PostgreSQL 为真实业务数据来源，仅在浏览器保存必要轻量状态
* 结合 AI 工具完成产品构思、视觉参考、交互设计和前端 Demo 搭建

---

## Suitable For｜适用展示方向

这个项目适合作为以下方向的作品集展示：

* AI Product Manager｜AI 产品经理
* Front-end Development｜前端开发
* Interaction Design｜交互设计
* User Experience Design｜用户体验设计
* Product Prototype Design｜产品原型设计
* AI-assisted Development｜AI 工具协同开发

项目重点展示从用户情绪场景出发，将产品需求拆解为页面结构、交互流程和前端实现的能力。

---

## Author

**Dayan Qin**

GitHub: [williamqdy](https://github.com/williamqdy)

---

## Phase 5 Backend Integration

Phase 5 connects the existing front-end account and pet creation flow to the NestJS backend:

- Login and Register call the backend Auth APIs.
- CreatePet creates pets through the backend Pets API.
- Home loads the current user's pets from the backend.
- localStorage stores only `pet_memory_access_token` and `pet_memory_current_pet_id` for Auth/Pets.
- At the end of Phase 5, Timeline, Album, Diary, and GrowthRecords remained demo/mock-driven pending later backend phases.

Front-end API base URL is configured with:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## Phase 6 Upload Integration

Phase 6 adds real image upload for the CreatePet avatar flow:

- `POST /api/uploads/image` uploads an avatar image to the NestJS backend.
- Uploaded files are stored locally under `backend/uploads` for development.
- Uploaded file metadata is stored in PostgreSQL.
- CreatePet sends the returned image URL as `avatarUrl` when creating a pet.
- localStorage does not store base64 image data or full image files.
- At the end of Phase 6, Album, Timeline, Diary, GrowthRecords, and AI upload flows had not yet been backend-integrated.

## Phase 9 Growth Records Backend Integration

Phase 9 connects the existing Growth Records page to authenticated PostgreSQL persistence:

- Growth records support pet-scoped create, list, detail, update, and delete operations.
- Records are isolated by the authenticated user and the owned pet.
- The existing Growth Records drawer, active/memorial themes, categories, and edit/delete interactions are preserved.
- The page now reads from the backend and does not persist Growth Records in localStorage.
- Automated E2E coverage exercises real registration, login, JWT authentication, pet creation, Prisma, and PostgreSQL with unique test data and targeted cleanup.
