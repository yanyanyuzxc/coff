# 项目迁移进度

将 Supabase/Mock 数据层迁移到 Spring Boot REST API。接口文档：`docs/api-docs.json`。

## 基础设施

| 任务 | 状态 |
|---|---|
| `src/lib/request.ts`（axios 实例 + token 注入） | ✅ 已完成 |
| `src/types/api.ts`（openapi-typescript 生成类型） | ✅ 已完成 |
| 登录页 + token 存取逻辑 | ✅ 已完成 |

## 模块迁移

| 模块 | 路由 | 当前数据来源 | 迁移状态 | 备注 |
|---|---|---|---|---|
| Dashboard | `/dashboard` | Supabase realtime + Mock | ✅ 已完成 | 对接 `/dashboard/kpi`、`/dashboard/orders/stream`、`/dashboard/stores/map`、`/dashboard/alerts`；轮询替代 Supabase realtime |(TODO门店地图优化)
| 门店管理 | `/merchants` | Supabase + Mock | ✅ 已完成 | 对接 `/stores/*`（列表/创建/更新/删除/状态/概览/日汇总/账号/日志）、`/join-applications/*`（列表/邀请/审批）；`StoreData` 字段已从 snake_case 迁移到 camelCase |
| 用户中心 | `/users` | 全 Mock | ⬜ 未开始 | 无独立 hook |
| 营销中心 | `/marketing` | 全 Mock | ⬜ 未开始 | 无独立 hook |
| 财务中心 | `/finance` | Mock fallback | ⬜ 未开始 | `use-finance.ts` |
| 订单中心 | `/orders` | 全 Mock | ⬜ 未开始 | 无独立 hook |
| 供应链总览 | `/supply` | 全 Mock | ⬜ 未开始 | |
| 供应链 - Dashboard | `/supply/dashboard` | 全 Mock | ⬜ 未开始 | |
| 供应链 - SKU | `/supply/sku` | 全 Mock | ⬜ 未开始 | |
| 供应链 - BOM | `/supply/bom` | 全 Mock | ⬜ 未开始 | |

| 供应链 - 补货申请 | `/supply/request` | 全 Mock | ⬜ 未开始 | |
| 供应链 - 铺货 | `/supply/push` | 全 Mock | ⬜ 未开始 | |
| 供应链 - 库存调整 | `/supply/adjust` | 全 Mock | ⬜ 未开始 | |
| 供应链 - 总仓 | `/supply/hq-warehouse` | 全 Mock | ⬜ 未开始 | |
| 供应链 - 门店库存 | `/supply/store-inventory` | 全 Mock | ⬜ 未开始 | |
| 设置 | `/settings` | — | ⬜ 未开始 | |

## 状态说明

- ⬜ 未开始
- 🔄 进行中
- ✅ 已完成
