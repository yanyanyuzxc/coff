# Kakago Command Center

Kakago 咖啡平台总台管理端 — 面向运营团队的全功能后台管理系统。

## 技术栈

- **框架：** React 18 + TypeScript
- **构建：** Vite 5 (SWC)
- **UI：** shadcn/ui + Tailwind CSS 3
- **数据层：** TanStack Query v5 + axios
- **路由：** react-router-dom v6
- **图表：** Recharts
- **表单：** react-hook-form + zod

## 快速开始

### 前置条件

- [Bun](https://bun.sh/) (推荐) 或 Node.js 18+
- 后端服务运行于 `http://localhost:8083`

### 安装与启动

```bash
# 安装依赖
bun install

# 启动开发服务器（默认 http://localhost:8080）
bun run dev

# 构建生产包
bun run build

# ESLint 检查
bun run lint

# 运行测试
bun run test
```

### 环境变量

在项目根目录创建 `.env.local`：

```env
VITE_API_BASE_URL=http://localhost:8083
```

## 功能模块

| 模块 | 路由 | 说明 |
|---|---|---|
| Dashboard | `/dashboard` | 实时 KPI、订单流、门店地图、异常监控 |
| 门店管理 | `/merchants` | 门店 CRUD、加盟申请审批、结算状态、日志 |
| 用户中心 | `/users` | 用户分群、消费洞察、复购趋势、评价管理 |
| 营销中心 | `/marketing` | 优惠券模板、营销活动、效果分析 |
| 财务中心 | `/finance` | 营收概览、资金池、应付账款、门店结算 |
| 订单中心 | `/orders` | 订单列表、汇总统计、服务端导出 |
| 供应链 | `/supply/*` | Dashboard、SKU、BOM、补货、铺货、库存调整、总仓、门店库存 |
| 设置 | `/settings` | SKU 分成配置 |

## 项目结构

```
src/
├── pages/              # 路由页面（PascalCase）
├── components/
│   ├── ui/             # shadcn/ui 基础组件
│   ├── layout/         # CommandLayout、CommandSidebar、HUDHeader
│   └── <module>/       # 各模块业务组件
├── hooks/              # 数据 hooks（use-<module>.ts）
├── lib/
│   ├── request.ts      # axios 实例（Token 注入 + ApiResponse 解包）
│   └── utils.ts        # cn() 等工具函数
├── types/
│   └── api.ts          # API 类型定义
└── App.tsx             # 路由注册 + QueryClientProvider
```

## API 对接

- 所有请求通过 `src/lib/request.ts` 发出，自动携带 `Authorization: Bearer <token>`
- 后端统一返回 `{ code, message, data }` 格式，请求层自动解包 `data`
- 接口文档：`docs/api-docs.json`（OpenAPI 3.0）

## 视觉风格

HUD 暗色主题：

- 背景 `#121212` / 边框 `#333` / 主色调紫 `#7F00FF`
- 数字使用 JetBrains Mono（`font-mono`）
- 正文使用 Noto Sans SC
