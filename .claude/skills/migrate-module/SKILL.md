---
name: migrate-module
description: 将指定模块从 Supabase/Mock 数据层迁移到真实 REST API（useQuery + request.ts）
---

**如果 `$ARGUMENTS` 为空**，读取 `progress.md` 中"模块迁移"表格，以如下格式列出所有模块及当前状态，然后停止并询问用户选择哪个模块：

```
请选择要迁移的模块：

  1. Dashboard          ⬜ 未开始
  2. 门店管理           ⬜ 未开始
  3. 用户中心           ⬜ 未开始
  ...

请输入模块名或序号：
```

**如果 `$ARGUMENTS` 不为空**，直接以该参数作为目标模块名执行以下步骤。

---

## 前置检查

1. 读 `progress.md`，将目标模块对应行标记为 🔄 进行中
2. 确认 `src/lib/request.ts` 已存在。若不存在，停止执行并提示用户先创建它

## 执行步骤

### 1. 了解现状

- 读 `src/pages/` 中对应的页面组件，理解当前渲染的数据结构
- 读 `src/hooks/` 中对应的 hook（如有），记录字段名和数据形态
- 找出所有 Mock 常量和 Supabase 调用的位置

### 2. 查找对应 API 接口

- 在 `docs/api-docs.json` 中搜索与目标模块相关的接口段
- 参考 `CLAUDE.md` 中"模块与 API 路径前缀对照"表定位接口前缀
- 对每个数据需求确认：接口路径、请求参数、响应 schema 字段名

### 3. 重写 Hook

在 `src/hooks/use-<module>.ts` 创建或重写，遵守以下规范：

- 每个接口对应一个 `useQuery`（查询）或 `useMutation`（写操作）
- 通过 `src/lib/request.ts` 发请求，不得使用裸 `fetch` 或 Supabase client
- `queryKey` 格式：`['resource']` 或 `['resource', params]`
- **返回值字段名尽量与原 hook 保持一致**，降低页面改动量
- 写操作成功后调用 `queryClient.invalidateQueries` 刷新相关查询

### 4. 更新页面组件

- 将数据来源切换到新 hook 的返回值
- 用 React Query 提供的 `isLoading` / `isError` 替换原有加载状态逻辑
- 删除遗留的 Supabase import、Mock 常量定义、手写的 `useEffect` fetch 逻辑
- 保持 HUD 暗色视觉风格不变，不改动与数据无关的 UI 代码

### 5. 收尾

- 将 `progress.md` 中该模块状态更新为 ✅ 已完成
- 用一句话备注完成了哪些接口对接，以及已知限制或待后端确认的字段
