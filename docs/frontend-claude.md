# 前端开发 Claude Code 策略备忘

> 本��档记录后端开发过程中关于前端开发策略的讨论结论，为后续生成前端项目 CLAUDE.md 提供输入。

---

## 1. 项目背景

- **Kakago** 咖啡平台，前后端分离，后端提供 REST API
- 三端对应三个前端：用户端（微信小程序）、商家端（Web）、总台（Web）
- 客户提供了 **React 编写的 Web 原型**（外观模仿微信小程序），需转换为真正可运行的小程序
- 最终视觉效果要求与原型**几乎一致**

## 2. 技术栈决策

| 端 | 技术栈 | 说明 |
|----|--------|------|
| 用户端小程序 | **Taro 3.x + React** | 原型就是 React，Taro 3.x 使用 React 语法，转换成本最低 |
| 商家端 Web | 待定（Vue 3 / React） | 选 Claude 训练数据覆盖好的主流���架 + 组件库 |
| 总台 Web | 待定（Vue 3 / React） | 同上 |

## 3. API 文档策略

**决策：后端开发完成后，从代码生成 API 文档，供前端使用。**

- 方案：集成 `springdoc-openapi-starter-webmvc-ui`
- 运行时自动扫描 Controller 生成 OpenAPI 3.0 JSON/YAML
- Controller 加 `@Operation`、`@Parameter` 注解补充描述
- DTO 字段加 `@Schema` 注解说明含义和示例值
- 导出的 OpenAPI 文件放入前端项目，前端 CLAUDE.md 引用该文件路径
- 前端 Claude 读 OpenAPI 文件自动生成请求代码和 TypeScript 类型定义

## 4. React → Taro 转换策略

核心认知：**Claude 非常熟悉 React，Taro 3.x 本身就是 React 语法**，所以这是"带约束的代码翻译"，不是从零学框架。

### 4.1 转换规则（写入前端 CLAUDE.md）

需要在前端项目的 CLAUDE.md 中建立明确的转换规则表：

- `<div>` → `<View>`，`<span>` → `<Text>`，`<img>` → `<Image>`
- `onClick` → 统一使用 `onTap`（或保持 `onClick`，Taro 3.x 均支持，但需统一）
- `window.location` / `react-router` → `Taro.navigateTo` / `Taro.redirectTo`
- `px` → `rpx`（或启用 Taro 的 `pxtransform` 自动转换）
- 禁止使用 DOM API（`document.*`、`window.*`）
- CSS：Flexbox 完全支持，直接复用；不支持的 CSS 特性列黑名单
- 列出微信小程序禁止使用的 API（如动态执行代码），避免生成违规代码

### 4.2 开发流程

- **逐页面转换**，每次 prompt 给一个原型组件/页面
- 样式还原是重点：原型 CSS 大部分可直接复用，只需 px → rpx 换算
- 组件库优先���现成的（如 NutUI-Taro），不要从零写 UI 样式

### 4.3 视觉还原兜底方案：screenshot-to-code

对于 Claude 直接转换效果不理想的复杂视觉组件（卡片布局、异形列表、营销活动页等）：

```
原型截图 → screenshot-to-code → 生成基础 HTML/CSS
                                      ↓
                              Claude Code 接手
                                      ↓
                        按转换规则改写为 Taro 组件
                        接入真实数据和业务逻辑
```

- screenshot-to-code 定位：**视觉参考工具**，生成的 HTML/Tailwind 不能直接用
- Claude Code 定位：**主力开发工具**，负责 Taro 化改写 + 业务逻辑
- 生成结果放 `docs/reference/` 目录供 Claude 读取
- 简单页面（表单、列表、标准布局）不需要用，Claude 直接转即可

## 5. 前端 CLAUDE.md 应包含的内容（待生成）

- [ ] 项目概述与三端架构说明
- [ ] API 基础路径和 OpenAPI 文件位置
- [ ] 状态管理规范
- [ ] 请求封装约定（axios/Taro.request 实例、token 注入方式）
- [ ] React → Taro 转换规则表（完整版）
- [ ] 组件命名和目录结构约定
- [ ] CSS/样式规范（rpx、Flexbox、黑名单属性）
- [ ] 微信小程序审核限制清单
- [ ] 开发工作流技能（类似后端的 `/develop-module`）
- [ ] 会话纪律（每次只做一个页面，完成后更新进度）

## 6. Taro 文档支撑

- 将 Taro 官方文档的关键页面放入项目 `docs/taro/` 目录
- 或通过 MCP / WebFetch 让 Claude 现查官方文档
- 目的：弥补 Claude 对 Taro 训练数据不足的问题

## 7. 前后端联动要点

- 前后端分开仓库，互不干扰
- API 合同：后端导出的 OpenAPI 文件是前端的"需求文档"
- 类型同步：从 OpenAPI 自动生成 TypeScript 类型，不手写
- 接口变更流程：后端先更新代码/注解 → 重新生成 OpenAPI → 前端跟进
