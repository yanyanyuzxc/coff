# CLAUDE.md

## 强制要求

**每次开始任何任务前，必须先阅读 `progress.md`，了解当前迁移状态。**
**任务完成后，判断是否需要更新 `progress.md` 对应模块的状态。**
**subagent使用model:sonnet**

---

## 项目概述

**Kakago 咖啡平台总台管理端**（Command Center Web）。原型由 Lovable.dev 生成，当前核心任务：在保持视觉效果不变的前提下，将 Supabase/Mock 数据层全部替换为真实 Spring Boot 后端 REST API。

**技术栈：** React 18 · TypeScript · Vite 5 (SWC) · shadcn/ui · Tailwind CSS 3 · TanStack Query v5 · react-router-dom v6 · axios · Recharts · react-hook-form + zod

---

## 常用命令

```bash
bun run dev      # 启动开发服务器（http://localhost:8080）
bun run build    # 构建生产包
bun run lint     # ESLint 检查
bun run test     # 运行全部测试（Vitest）
```

---

## 后端 API 规范

- **接口文档（主）：** `docs/api-docs..yaml`（OpenAPI 3.0，110 个接口，20 个控制器）
- **接口文档（补充）：** `docs/API/*.yaml`，当 `api-docs..yaml` 中找不到所需接口时，优先查对应模块的 yaml 文件：

| 模块 | 文件 |
|---|---|
| Dashboard | `docs/API/api-dashboard.yaml` |
| 营销中心 | `docs/API/api-marketing.yaml` |
| 订单中心 | `docs/API/api-orders.yaml` |
| 财务中心 | `docs/API/api-finance.yaml` |
| 用户中心 | `docs/API/api-users.yaml` |
| 供应链总部 | `docs/API/api-supply-hq.yaml` |
| 门店管理 | `docs/API/api-merchants.yaml` |
| SKU 共享配置 | `docs/API/api-sku-share-config.yaml` |
| 供应链 SKU | `docs/API/api-supply-sku.yaml` |
| 供应链门店 | `docs/API/api-supply-store.yaml` |
- **后端地址：** `http://localhost:8083`（`VITE_API_BASE_URL`）
- **认证：** 所有接口需携带 `Authorization: Bearer <token>`
- **响应格式：** 统一 `ApiResponse<T>` 包装体，请求层解包，hook 直接拿到 `T`

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

> `code === 0` 表示成功，非 0 为业务错误；`request.ts` 拦截器负责检查 code 并解包 `data`，上层只处理 `T`。

| 页面模块 | API 前缀 |
|---|---|
| Dashboard | `/dashboard/*` |
| 门店管理 | `/stores/*`, `/join-applications/*` |
| 用户中心 | `/users/*`, `/reviews/*` |
| 营销中心 | `/marketing/*`, `/campaigns/*`, `/coupons/*` |
| 财务中心 | `/finance/*` |
| 订单中心 | `/orders/*` |
| 供应链 | `/supply/*` |
| 文件上传 | `/oss/presigned-url` |

---

## 请求层规范

所有接口调用必须通过 `src/lib/request.ts`（axios 统一实例，自动注入 Bearer Token，自动解包 `ApiResponse<T>`）。

**禁止：**
- 直接调用 Supabase（`src/integrations/supabase/client.ts` 为遗留代码）
- 在组件或 hook 内使用裸 `fetch()`
- 手写 `useEffect` + `useState` 管理异步数据

---

## 数据获取层规范

使用 **TanStack Query v5**，`QueryClientProvider` 已在 `src/App.tsx` 配置。

```typescript
// 标准 hook 模板
export function useStores() {
  return useQuery({
    queryKey: ['stores'],
    queryFn: () => request.get('/stores'),
  })
}
```

- hook 文件：`src/hooks/use-<module>.ts`
- `queryKey`：`['resource']` 或 `['resource', id/filters]`
- 写操作用 `useMutation`，成功后 `queryClient.invalidateQueries`

---

## 视觉主题约束

HUD 暗色风格，**严禁破坏视觉一致性**：

| 元素 | 规范 |
|---|---|
| 背景 | `hud-bg`（`#121212`） |
| 边框 | `hud-border`（`#333`） |
| 主色调 | 紫色 `#7F00FF` |
| 数字字体 | `font-mono`（JetBrains Mono） |
| 正文字体 | Noto Sans SC |

- 始终用 `cn()` 合并 class，不写内联 `style`
- 使用 Tailwind 自定义 token，不硬编码颜色值
- 动画使用已定义的 `pulse-glow`、`slide-in` keyframes

---

## 目录规范

```
src/
├── pages/           # 路由页面（PascalCase）
├── components/
│   ├── ui/          # shadcn/ui 原语（禁止手动修改）
│   ├── layout/      # CommandLayout、CommandSidebar、HUDHeader
│   └── <module>/    # 业务组件
├── hooks/           # use-<module>.ts
├── lib/
│   ├── utils.ts     # cn()
│   └── request.ts   # axios 实例
└── types/api.ts     # OpenAPI 生成类型
```

- 路由集中在 `src/App.tsx`，所有页面用 `<CommandLayout>` 包裹
- 路径别名 `@` = `src/`

---

## 排查页面问题

当页面数据异常、渲染错误或功能不符合预期时，**主动向用户索要后端实际返回的响应内容**（可让用户打开 DevTools Network 面板复制 Response JSON），不要仅凭接口文档或类型推断，以实际返回为准。

---

## 模块开发工作流

**迁移现有模块：** 使用 `/migrate-module`

**开发新模块：**
1. 查 `docs/api-docs.json` 找对应接口；若未找到，再查 `docs/API/<module>.yaml`
2. 创建 `src/hooks/use-<module>.ts`
3. 创建页面，在 `src/App.tsx` 注册路由
4. `bun run dev` 视觉验证
