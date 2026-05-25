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
| Dashboard | `/dashboard` | Supabase realtime + Mock | ✅ 已完成 | 对接 `/dashboard/kpi`、`/dashboard/orders/stream`、`/dashboard/stores/map`、`/dashboard/alerts`；轮询替代 Supabase realtime；**需求文档核对 ✅**：①ExceptionMonitor severity 三色（high红/medium橙/low蓝）②Alert type 扩展为 order/supply/system/reputation 四分类 ③StoreMapItem.todayOrderCount 已对接，hover浮窗今日出单正常显示；2026-05-25 UU 升级人工客服适配（E3）：AlertItem.type 扩 `delivery_escalation`，ExceptionMonitor 加 Car 图标 + "配送升级" label，该类型 alert 可点击，从 detail 提取订单号跳转 `/orders?keyword=<orderNo>` |
| 门店管理 | `/merchants` | Supabase + Mock | ✅ 已完成 | 对接 `/stores/*`（列表/创建/更新/删除/状态/概览/日汇总/账号/日志/打印机）、`/join-applications/*`（列表/邀请/审批/**拒绝**）；`StoreData` 字段已从 snake_case 迁移到 camelCase；门店详情新增「打印机」Tab，支持云打印机绑定/换绑/解绑/测试打印，对接商鹏 `/stores/{id}/printer*` 系列接口，展示远端在线状态；2026-05-19 适配后端 Wave 1+2+3：加盟审核 Sheet 加「拒绝」按钮（reason 必填，调 `POST /join-applications/{id}/reject`，9005 友好提示），AppStatus 扩 `rejected`，审核通过提示语补「已自动发送通知短信」 |
| 用户中心 | `/users` | 全 Mock | ✅ 已完成 | 对接 `/users/overview`、`/users/segments`、`/users/insights`、`/users/repurchase-trend`、`/users/segments/{id}/coupons`、POST `/users/segments/{id}/send-coupon`、`/reviews/stats`、`/reviews`；Supabase realtime 替换为 TanStack Query |
| 营销中心 | `/marketing` | 全 Mock | ✅ 已完成 | 对接 `/marketing/overview`、`/marketing/analytics/campaigns`、`/marketing/analytics/coupons`、`/coupons/*`（列表/创建/更新/状态）、`/campaigns/*`（列表/创建/状态）、`/campaigns/audience-estimate`、`GET /users/coupons?phone=`（用户手机号反查） |
| 财务中心 | `/finance` | Mock fallback | ✅ 已完成 | 对接 `/finance/summary`、`/finance/cashflow`、`/finance/operation-trend`、`/finance/fund-pool`、`/finance/payables`、`/finance/settlements`、`POST /finance/settlements/{id}/confirm`、`GET /finance/settlements/export`（Blob下载）、`GET /orders/export`（Blob下载）；Supabase 全部移除，前端 xlsx 生成替换为服务端导出；成本构成从 usePayables 实时获取；2026-05-25 reassign 适配（C2）：FundFlowPanel / PayablesPanel 的"运费"行加 hover tooltip，数据源由后端切换为 `SUM(orders.platform_delivery_subsidy)`（前端 0 改动）；后续语义扩展为「UU 平台净支出 = 改派补贴 + 平台承担的 UU 取消手续费（`uu_cancel_fee_bearer='PLATFORM'`），商家承担的取消费通过结算扣回不计入」，tooltip 文案已同步更新（接口契约 0 改动，字段 `cashflow.items[3].amount` / `operation-trend.items[*].freight` / `payables.items[2].amount` / `fund-pool.fundPoolAmount` 类型位置不变） |
| 订单中心 | `/orders` | 全 Mock | ✅ 已完成 | 对接 `GET /orders`（分页列表）、`GET /orders/summary`（汇总栏聚合统计）、`GET /orders/export`（服务端导出，替换前端 xlsx 生成）；2026-05-19 状态筛选下拉补充 `completed`（已完成 — 自提/堂食订单首次纳入收益统计）；2026-05-25 reassign 适配（C1）：OrderResponse 扩 `reassign_count` / `original_merchant_id` / `original_merchant_name`，列表状态列下方在 `reassign_count > 0` 时增加橙色「改派 N 次」chip，hover tooltip 展示「原: A → B」 |
| 供应链总览 | `/supply` | 全 Mock | ✅ 已完成 | 纯静态导航卡片，无动态数据，无需 API 对接 |
| 供应链 - Dashboard | `/supply/dashboard` | 全 Mock | ✅ 已完成 | 对接 `GET /supply/dos-snapshot`，移除 4 张 Supabase 表查询及前端 DoS 计算，dos 状态由前端阈值重新映射确保一致性 |
| 供应链 - SKU | `/supply/sku` | 全 Mock | ✅ 已完成 | 对接 `GET/POST /supply/products`、`PUT /supply/products/{id}`、`GET/POST /supply/materials`、`PUT/DELETE /supply/materials/{id}`；字段 snake_case→camelCase，`bomConfigured` 直接从列表接口取，移除独立 BOM recipes 查询；产品支持 `categoryId/categoryName` 字段（通过分类选择下拉绑定） |
| 供应链 - BOM | `/supply/bom` | 全 Mock | ✅ 已完成 | 对接 `GET /supply/products/{id}/bom`、`POST .../bom/items`、`PUT .../bom/items/{itemId}`、`DELETE .../bom/items/{itemId}`；`totalCostPerCup` 由后端计算，移除前端单杯成本计算；复用 use-supply-sku.ts 的 useProducts/useMaterials |

| 供应链 - 补货申请 | `/supply/request` | 全 Mock | ✅ 已完成 | 对接 `POST /supply/merchant-requests`；字段 `quantity→actualQty`、`notes→reason`（顶层必填）；复用 useStores(activeStores) 和 useMaterials() |
| 供应链 - 铺货 | `/supply/push` | 全 Mock | ✅ 已完成 | 对接 `GET /supply/replenishment-suggestions`、`GET /supply/replenishment/export`（Blob下载）、`POST /supply/replenishment/dispatch`；移除4张Supabase表查询及前端铺货量计算；summary 字段直接用后端返回值 |
| 供应链 - 库存调整 | `/supply/adjust` | 全 Mock | ✅ 已完成 | 对接 `GET /supply/inventory-adjustments`、`POST /supply/inventory-adjustments`（含 forceConfirm）、`GET /supply/stores/{id}/inventory/snapshot`；移除3张Supabase表操作；`currentQuantity` 替代旧 `current_quantity`；日志字段全camelCase |
| 供应链 - 总仓 | `/supply/hq-warehouse` | 全 Mock | ✅ 已完成 | 对接 `GET/POST hq-inventory/adjust`、`GET/POST hq-inbounds`、`GET hq-outbounds`、`POST .../ship`、`GET .../delivery-note`（JSON→打印）、`GET direct-supply-ledger`；移除全部 Supabase 多表操作；pendingShipmentQty 内嵌库存列表无需单独查询 |
| 供应链 - 门店库存 | `/supply/store-inventory` | 全 Mock | ✅ 已完成 | 对接 dos-snapshot(看板)、replenishment-policies/batch-apply(策略)、replenishment-suggestions+dispatch+auto-mode(推配)、merchant-requests CRUD+export(要货)、stocktake/confirm+export(盘点)；移除全部 Mock 常量和 initStores/initRequests；复用已有 hook |
| 设置 | `/settings` | — | ✅ 已完成 | 对接 `GET/PUT/DELETE /supply/sku-share-configs`（SKU分成）+ `GET/PUT /settings`（服务距离 / DoS 阈值 / UU 配送异常阈值）+ `GET/POST/PUT/DELETE /supply/categories`（产品分类 CRUD）；左侧导航四个板块；SKU分成支持 RATE/FIXED_AMOUNT 双模式行内编辑；服务距离行内编辑 100~100000 m；产品分类支持新增/编辑/删除；2026-05-25 UU 升级人工客服适配（E1+E2）：新增 UuEscalationPanel，编辑 `uuDispatchTimeoutMinutes`（5~240，默认30）和 `uuDriverCancelThreshold`（1~20，默认3） |
| 供应链 - 打包规则 | `/supply/packing-rules` | — | ✅ 已完成 | 对接 `GET/POST /packaging-rules`、`PUT/DELETE /packaging-rules/{id}`；表格展示物料名称/容量/启用状态，支持新增（打包物类型物料下拉过滤）、启用/禁用切换、删除确认弹框 |
| 供应链 - 赔偿单管理 | `/supply/compensations` | — | ✅ 已完成 | 对接 `POST /supply/stocktake/{stocktakeId}/compensate`（盘点审计行内入口，body 仅 amount/reason/remark）、`PATCH /supply/compensations/{id}/waive`（pending 撤销）、`GET /supply/compensations`（按 merchantId/status/settlementId 过滤）；结算流页面新增可展开行，按 settlementId 反查合并赔偿单，展示 bom_cost / compensation_total；商品上架前 BOM 校验：`PRODUCT_BOM_REQUIRED=4002`，未配置时禁用上架并提示跳转 BOM 配置页 |

## 状态说明

- ⬜ 未开始
- 🔄 进行中
- ✅ 已完成

---

## 需求文档核对进度

逐模块对照需求文档（PRD）与当前实现，记录差异修复情况。

| 模块 | 核对状态 | 发现差异 | 处理结果 |
|---|---|---|---|
| Dashboard | ✅ 已完成 | ①severity 只有红/橙两色，缺蓝色（F2普通）②Alert type 缺 system/reputation 两类③StoreMapItem 缺 todayOrderCount 字段 | 全部已修复并对接后端 |
| 门店管理 | ✅ 已完成 | ①门店矩阵缺搜索框②审核资料弹窗图片显示为文字而非img | 已修复：①矩阵顶部加搜索框（按名称/ID模糊过滤，搜索时隐藏添加按钮）②store_front_photo/store_interior_photo 改为 `<img>` 渲染 |
| 用户中心 | ✅ 已完成 | 无差异 | 全部符合需求：KPI四指标、四类人群投券、饼图+复购趋势、消费多维分析、评价统计+差评列表；差评过滤由后端控制 |
| 营销中心 | ✅ 已完成 | ①券模板页缺顶部4个KPI统计②列表缺库存总量列③创建活动表单缺触发机制字段 | 全部已修复：①加4卡KPI行（totalCoupons/活跃中/总发放量/核销率）②列表加库存总量列（totalQuota）③活动表单加触发机制三选一 RadioGroup |
| 财务中心 | ✅ 已完成 | ①总营收/物料成本 trend 值硬编码假数据②待结算 subValue 硬编码"本周" | 已修复：①移除硬编码 trend，物料成本改用后端 materialCostRate 显示占比②待结算改用 pendingSettlementRate 显示占营收比 |
| 供应链 | ✅ 已完成 | ①BOM isBomEligible 中英文字符串比较 Bug（后端返英文key，前端用中文对比导致 BOM 物料列表为空）②supplyMode 字段提交时未映射为英文（统配/直供 → hq/direct）③总仓看板缺状态列（正常/临期/过期）④盘点审计缺「需赔偿量」列⑤策略配置 MPU/fullCapacity 后端接口不支持修改（已标注只读说明） | 全部已修复/标注 |
