# 项目迁移进度

Supabase/Mock 数据层 → Spring Boot REST API 迁移**已全部完成**，现按新增需求迭代维护。
接口契约以后端为准：`docs/api-docs.yaml`（`/sync-api-docs` 同步最新版）。
> 历史迁移明细与各需求批次记录见 git 提交历史，不在此累积。

## 待办

⬜ 履约费 `supply_service_fee_per_cup`：后端 `SystemSettings` DTO 未暴露该字段，前端「资金分账配置」面板暂未维护，待后端补字段后接入。

## 图例

⬜ 未开始 · 🔄 进行中 · ✅ 已完成
