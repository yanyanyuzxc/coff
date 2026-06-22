# 项目迁移进度

将 Supabase/Mock 数据层迁移到 Spring Boot REST API。接口文档：`docs/api-docs.yaml`。

## 当前状态

✅ **全部模块已完成迁移**（基础设施、Dashboard、门店管理、用户中心、营销中心、财务中心、订单中心、供应链全套、设置、打包规则、赔偿单管理）

✅ **需求文档核对全部完成**，发现差异均已修复。

✅ **新增需求批次②③已完成**（2026-06）：入驻审核流升级（六色标签/动态操作列/合同查看）；售后与客诉一级模块（审核列表+Drawer 全景含 Timeline 与记账底盘、三分支处理弹窗、申诉双向对账看板与改判裁决）。

✅ **资金流分账模型 P7 前端已完成**（2026-06-22）：
  - 下线 SKU 分成配置：删除 SkuSharePanel / DeleteShareConfigDialog、use-settings 中 sku-share hooks、api.ts 中 SkuShare 类型（后端 `/supply/sku-share-configs` 已由 P1 移除）。
  - 设置页新增「资金分账配置」面板（FundConfigPanel）：维护 makingFeePerCup / profitShareRatioCap / depositRequiredAmount / depositLowThreshold / settlementWeekday（对接 `/settings` GET+PUT 既有契约）。
  - 新增「保证金台账」页（/deposits）：商家选择 + 余额/状态/差额概览 + 流水分页与类型过滤 + 赔偿扣减弹窗 + 退还审批弹窗（对接 `/deposits/{merchantId}` 系列）。侧边栏加入口。
  - 遗留：履约费 supply_service_fee_per_cup 后端 SystemSettings DTO 未暴露，前端暂未维护（见下）。

## 待办

⬜ 暂无遗留迁移任务。后续按新增需求迭代。

## 状态说明

- ⬜ 未开始 / 🔄 进行中 / ✅ 已完成
