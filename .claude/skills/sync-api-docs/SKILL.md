---
name: sync-api-docs
description: 从已启动的 Spring Boot / springdoc 后端拉取最新 OpenAPI 文档覆盖到 docs/api-docs.yaml，并用 oasdiff 生成本次更新的语义化 diff 报告（接口新增/删除/参数变更/breaking changes）。当用户说"更新接口文档""同步 API 文档""刷新 api-docs""拉一下后端最新的 OpenAPI""sync openapi""看看接口有什么变化"或类似意图时务必触发。项目无关：base URL、OpenAPI 端点路径都由本 skill 自动发现，可直接复用到其他前端工程。
---

## 目标

后端 (Spring Boot + springdoc 或类似) 改动后，前端 `docs/api-docs.yaml` 容易过时。本 skill 完成：

1. 自动发现后端 base URL 和 OpenAPI 端点
2. 拉最新文档 → 覆盖 `docs/api-docs.yaml`
3. 输出**本次更新**的语义化 diff 报告到 `docs/api-diff.md`（每次覆盖，不留历史，靠 git 兜底）

**唯一项目特定的硬约定：写入路径固定为 `docs/api-docs.yaml` 和 `docs/api-diff.md`**。如果 `docs/` 不存在则先 `mkdir`。其他全部自动发现。

## 信息发现（保持项目无关的关键）

### A. 发现 base URL

按顺序在项目根扫这些文件，找形如 `*API*URL*` / `*BASE_URL*` 的环境变量：

```
.env.local
.env.development.local
.env.development
.env
.env.production
```

**优先级**：先用开发环境（`.local` > `.development` > `.env`），后用生产；同一文件里如果有多个 URL 变量，按这个常见命名优先级取一个：

```
VITE_API_BASE_URL > REACT_APP_API_BASE_URL > NEXT_PUBLIC_API_BASE_URL
> VUE_APP_API_BASE_URL > API_BASE_URL > BASE_URL
```

取值时注意去掉引号和尾部斜杠。

**特例**：用户在调用 skill 时显式提供了 URL（如"从 http://1.2.3.4:8080 同步"）→ 优先用用户给的。

**都找不到** → 停止，要用户提供。

### B. 探测 OpenAPI 端点

按 springdoc/常见框架的命中概率顺序，逐个 `curl` 探测，**第一个 200 的就用**：

```
/v3/api-docs.yaml      ← springdoc 默认 yaml（首选）
/v3/api-docs           ← springdoc 默认 json
/api-docs.yaml         ← 自定义 mapping
/api-docs.json
/openapi.yaml
/openapi.json
/swagger.yaml
/swagger.json
```

拿到 json 时也能 diff（oasdiff 双格式都吃），但保存到 `docs/api-docs.yaml` 之前要转 yaml（用 `yq` / python `pyyaml` 或者直接保留 json 并改后缀为 `.json`，二选一）。**优先用 yaml 端点避免转换**。

### C. 探测 diff 工具

按顺序：

1. **本地 `oasdiff`**：`command -v oasdiff` 命中就用，最快
2. **Docker fallback**：`command -v docker` 命中 → 检查 `tufin/oasdiff` 镜像，**没有就自动 `docker pull tufin/oasdiff`**，别停下来让用户装
3. **两者都没有** → 停止，输出安装指引：

```
未检测到 oasdiff，请任选一种装好后重跑：
  Scoop:        scoop install oasdiff
  Go:           go install github.com/oasdiff/oasdiff@latest
  Release exe:  https://github.com/oasdiff/oasdiff/releases
  Docker:       docker pull tufin/oasdiff
```

## 环境兜底

### 网络代理拦截局域网

许多开发机装了 clash/v2ray 之类，`HTTP_PROXY` / `HTTPS_PROXY` 会让 curl 把局域网请求也走代理，导致 502 / 403。**所有 curl 必须显式 `--noproxy '*'`**，宁愿失误绕过也不要被代理坑：

```bash
curl --noproxy '*' -fsS --max-time 10 "${BASE}${ENDPOINT}"
```

### Windows + Git Bash + Docker 路径

Git Bash 的 MSYS 会把 `/specs/old.yaml` 这种参数翻译成 `D:/Git/specs/...`，导致 oasdiff 在容器里找不到文件。必须：

1. `MSYS_NO_PATHCONV=1` 关闭路径翻译
2. 用 **Windows 风格绝对路径**（`D:/abs/path/.tmp-api-sync`），不要用 `$(pwd)` 因为 git bash 下它是 `/d/...` 格式

```bash
# Windows / Git Bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "D:/abs/path/.tmp-api-sync:/specs" \
  tufin/oasdiff changelog /specs/old.yaml /specs/new.yaml --format markdown
```

macOS / Linux 不需要这套体操，直接：

```bash
docker run --rm -v "$(pwd)/.tmp-api-sync:/specs" tufin/oasdiff ...
```

判断平台：`uname -s` 含 `MINGW` / `MSYS` / `CYGWIN` 视为 Windows。

## 执行流程

**任何一步失败立即停止报告，绝不静默覆盖主文档。**

### 1. 发现 base URL（见 A）

### 2. 探测 OpenAPI 端点（见 B）

### 3. 探测 diff 工具（见 C，缺 docker 镜像自动 pull）

### 4. 准备工作目录

```bash
mkdir -p .tmp-api-sync
mkdir -p docs   # 万一项目里还没有
```

把现有 `docs/api-docs.yaml` 拷到 `.tmp-api-sync/old.yaml`。**若主文档不存在**（首次使用）→ 跳过快照和 diff，直接下载 + 写入 + 告诉用户"首次同步，无 diff"。

### 5. 下载新文档到临时位置

```bash
curl --noproxy '*' -fsS --max-time 30 "${BASE}${ENDPOINT}" -o .tmp-api-sync/new.yaml
```

最小校验（**不通过就停止、不覆盖主文档**）：
- 文件非空
- yaml：头几行含 `openapi:`；json：前 200 字节含 `"openapi"`
- 防止后端返了 HTML 错误页

### 6. 跑 diff（两个命令都跑）

```bash
oasdiff changelog OLD NEW --format markdown > .tmp-api-sync/changelog.md
oasdiff breaking  OLD NEW --format markdown > .tmp-api-sync/breaking.md
```

Windows docker 调法见上文"环境兜底"。

### 7. 组装最终报告

oasdiff 自带的输出开头有两行需要剥掉，否则合并到我们自己的报告里会重复：

```
# API Changelog 1.0.0 vs. 1.0.0   ← 去掉

## API Changes                     ← 去掉
```

用 `tail -n +5` + `sed '/^## API Changes$/d'` 处理，然后组装：

```bash
{
  echo "# API Diff Report"
  echo ""
  echo "- 生成时间：$(date -Iseconds)"
  echo "- Base URL：${BASE}${ENDPOINT}"
  echo "- 工具：oasdiff (<local 或 docker>)"
  echo "- 影响接口：${CHANGED} / 新增字段：${ADDED} / 移除：${REMOVED} / Breaking：${BREAKING}"
  echo ""
  echo "## Breaking Changes"
  echo ""
  if [ -s .tmp-api-sync/breaking.md ] && grep -q '^### ' .tmp-api-sync/breaking.md; then
    tail -n +5 .tmp-api-sync/breaking.md | sed '/^## API Changes$/d'
  else
    echo "本次无破坏性变更。"
  fi
  echo ""
  echo "## All Changes"
  echo ""
  if grep -q '^### ' .tmp-api-sync/changelog.md; then
    tail -n +5 .tmp-api-sync/changelog.md | sed '/^## API Changes$/d'
  else
    echo "本次无任何接口变更。"
  fi
} > docs/api-diff.md
```

计数解析建议：

```bash
CHANGED=$(grep -c '^### ' .tmp-api-sync/changelog.md)
BREAKING=$(grep -c '^- :warning:' .tmp-api-sync/changelog.md)
ADDED=$(grep -cE 'added the (new|optional)' .tmp-api-sync/changelog.md)
REMOVED=$(grep -cE '(removed|deleted)' .tmp-api-sync/changelog.md)
```

解析不到具体数字时可以省略对应行，不要伪造。

### 8. 原子替换 + 清理

只有前面全部成功才执行：

```bash
mv .tmp-api-sync/new.yaml docs/api-docs.yaml
rm -rf .tmp-api-sync
```

### 9. 汇报

聊天里只输出精简摘要，**不要复述整份 diff**：

```
✓ docs/api-docs.yaml 已更新（来源：<base><endpoint>）
✓ Diff 报告：docs/api-diff.md
  - 影响接口：N / Breaking：N / 新增字段：N / 移除：N
```

如果有 breaking 变更，简单点一下涉及哪几个接口（从 breaking.md grep `^### `）。**不要分析对前端代码的影响**（用户已明确不需要）。

## 输出风格

- 接口路径用反引号包裹
- 不要把整份 changelog 倒到聊天里，让用户去看报告文件
- 跨平台命令注意 Windows path / bash 兼容

## 不要做的事

- ❌ 不要更新其他 yaml 子文档（如 `docs/API/*.yaml`），它们的维护方式由项目自行决定
- ❌ 不要 commit 任何文件
- ❌ 不要在 `docs/` 下留任何 `.prev` / `.bak` / 时间戳备份（历史由 git 兜底）
- ❌ 后端拉取或 diff 失败时不要静默回退或写空文件
- ❌ 不要分析 diff 对前端代码的影响（用户会自己看后端的改动报告）
