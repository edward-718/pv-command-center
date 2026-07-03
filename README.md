<div align="center">

# PV智枢 · 药物警戒项目管理中心

> 面向制药 / CRO / MAH 团队的轻量级项目管理工具，覆盖 ICSR · 监管问询 · CAPA · PSUR 全流程。

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-38B2AC?logo=tailwind-css&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## ✨ 产品功能

| 模块 | 说明 |
| --- | --- |
| **项目驾驶舱** | 逾期风险、待复核、证据缺失、活跃项目一屏掌握，今日高风险任务智能排序 |
| **项目管理** | 支持 ICSR（个例安全报告）、监管问询、CAPA 整改、PSUR 定期安全更新四类项目 |
| **模板驱动** | 预置项目模板，从模板一键创建项目，自动生成任务节点、默认角色、必填证据 |
| **任务状态机** | 未开始 → 处理中 → 待复核 → 需补充 → 已完成，退回时必须填写原因 |
| **看板视图** | 拖拽式任务看板，按状态分列展示，支持优先级与风险标签 |
| **证据追踪** | 每个任务节点标明「必填证据」，自动检查是否已上传，缺失一目了然 |
| **审计日志** | 登录、状态变更、评论、复核、导出——全部写入审计记录，支持筛选与导出 |
| **角色权限** | PV 项目经理 / Case Processor / Safety Physician / QA / CRO 供应商 / 系统管理员 六种角色 |
| **AI 工作助手** | 周报 / 会议纪要 / CAPA 初稿 / 风险摘要 4 类输出，默认仅作草稿，必须人工确认 |
| **供应商协作** | CRO 供应商受限视图，仅能看到分配给自己的任务 |
| **通知中心** | 任务分配、状态变更、复核提醒、逾期预警等消息统一管理 |
| **监管时限** | 支持 NMPA / EMA / FDA 等多种监管时限规则配置，到期自动预警 |

## 🚀 快速启动

**环境要求**：Node.js ≥ 18

```bash
# 安装依赖
npm install

# 启动开发环境（前后端同时启动）
npm run dev

# 浏览器打开 http://localhost:5173
```

## 🧪 演示账号

打开登录页后，可直接选择任一角色进入工作台，无需注册：

| 角色 | 典型权限 |
| --- | --- |
| **PV 项目经理** | 创建项目、配置模板、分配任务、查看全部项目数据 |
| **Case Processor** | 处理被分配任务、上传附件、提交复核 |
| **Safety Physician** | 填写医学意见、标记升级事项 |
| **QA / 质量** | 查看审计记录、发起质量复核、导出审计包 |
| **CRO 供应商** | 仅能访问被分配的任务，受限视图 |
| **系统管理员** | 管理组织、角色、模板、提醒规则 |

## 📦 部署

### 构建

```bash
npm install
npm run build
```

构建产物输出到 `dist` 目录。

### 部署方式

- **Vercel / Netlify**：直接导入仓库即可，已配置 SPA 路由回退
- **GitHub Pages**：仓库 → Settings → Pages → Source: GitHub Actions
- **Docker**：
  ```bash
  npm run docker:build
  npm run docker:up
  ```

## 🛠 技术栈

| 层 | 选型 |
| --- | --- |
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 6 |
| 样式 | Tailwind CSS 3 |
| 图标 | Lucide React |
| 状态管理 | Zustand 5 |
| 路由 | React Router DOM 7 |
| 后端 | Express 4 + TypeScript |
| 字体 | Sora（展示）+ Manrope（正文）+ JetBrains Mono（编号/代码） |

## 📂 项目结构

```
PV项目管理/
├─ src/                       # 前端 React + Vite
│  ├─ pages/                  # 页面（登录、驾驶舱、项目、任务、审计、AI、模板等）
│  ├─ components/             # Layout / Sidebar / TopBar / Avatar / Badge / KanbanBoard
│  ├─ store/                  # Zustand 状态管理
│  ├─ data/seed.ts            # 预置演示数据
│  ├─ types/index.ts          # TypeScript 类型定义
│  ├─ hooks/                  # 自定义 Hook
│  └─ lib/                    # 工具函数、API 客户端、CSV 导出
├─ api/                       # Express 后端
│  ├─ routes/                 # auth / tasks / projects / audit / ai / users / templates
│  ├─ middleware/             # 认证中间件
│  ├─ services/               # 业务服务
│  ├─ app.ts                  # 应用装配
│  └─ server.ts               # 服务启动
├─ data/                      # JSON 数据文件
├─ index.html                 # HTML 入口
├─ tailwind.config.js         # 主题配置
├─ vercel.json                # Vercel 部署配置
├─ docker-compose.yml         # Docker Compose 配置
└─ package.json
```

## 🔒 合规与安全

- **AI 输出均为草稿**：AI 生成的周报/纪要/CAPA 不直接改变任务状态，不自动外发，不替代医学判断；必须由有权限角色手动确认。
- **审计日志不可擦除**：所有关键操作（登录、状态变更、评论、复核、导出）均写入审计日志，且对 QA/Admin 以外的角色只读。
- **角色数据隔离**：不同角色只能看到权限范围内的项目和任务，供应商视图受限。

## ❓ 常见问题

**Q：如何重置演示数据？**
右上角用户菜单 → 「重置演示数据」。

**Q：后端必须部署吗？**
前端可独立运行。若需 API 服务、团队数据同步等能力，部署后端即可。

## 📜 License

MIT — 可自由修改与商用。
