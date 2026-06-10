import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileText, Eye, Download, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useApplicationContracts,
  type ContractItem,
  type ContractSignStatus,
} from "@/hooks/use-stores";

const SIGN_STATUS_MAP: Record<ContractSignStatus, { label: string; color: string }> = {
  signed: { label: "已签署", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  acknowledged: { label: "已知悉", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  pending: { label: "待签署", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
};

interface ContractViewDialogProps {
  applicationId: string | null;
  onClose: () => void;
}

export function ContractViewDialog({ applicationId, onClose }: ContractViewDialogProps) {
  const [previewDoc, setPreviewDoc] = useState<ContractItem | null>(null);
  const { data, isLoading, isError } = useApplicationContracts(applicationId ?? undefined);

  const handleDownload = (item: ContractItem) => {
    const html = buildContractHtml(item, data?.storeName ?? "");
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${item.title}_${item.templateVersion}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* 文件清单弹窗 */}
      <Dialog open={!!applicationId} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-2xl bg-background border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              已签署法律文件
              {data?.storeName ? <span className="text-muted-foreground font-normal">· {data.storeName}</span> : null}
            </DialogTitle>
            <DialogDescription>
              以下为该门店入驻签约链已生成的法律文件清单，支持预览电子签章版与下载留档。
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : isError ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              合同清单加载失败，请稍后重试
            </div>
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {(data?.items ?? []).map((item) => {
                const statusInfo = SIGN_STATUS_MAP[item.signStatus] ?? SIGN_STATUS_MAP.pending;
                return (
                  <div
                    key={item.docType}
                    className="flex items-center gap-3 rounded-md border border-border/50 bg-muted/20 px-4 py-3"
                  >
                    <FileText className="w-4 h-4 shrink-0 text-cyan-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">《{item.title}》</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                        {item.templateVersion}
                        {item.signedAt ? ` · ${formatDateTime(item.signedAt)}` : ""}
                      </p>
                    </div>
                    <Badge variant="outline" className={cn("shrink-0", statusInfo.color)}>
                      {statusInfo.label}
                    </Badge>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm" variant="outline"
                        className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
                        onClick={() => setPreviewDoc(item)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        PDF预览
                      </Button>
                      <Button
                        size="sm" variant="outline"
                        className="border-muted text-muted-foreground hover:bg-muted/20"
                        onClick={() => handleDownload(item)}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        下载
                      </Button>
                    </div>
                  </div>
                );
              })}
              {data && data.items.length === 0 && (
                <p className="py-10 text-center text-sm text-muted-foreground">暂无合同文件</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 模拟 PDF 预览弹窗 */}
      <Dialog open={!!previewDoc} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-3xl bg-background border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              《{previewDoc?.title}》电子签署版预览
            </DialogTitle>
            <DialogDescription>
              模拟 PDF 渲染 · 含电子签章与签署时间戳（{previewDoc?.templateVersion}）
            </DialogDescription>
          </DialogHeader>
          {previewDoc && (
            <ContractPaper item={previewDoc} storeName={data?.storeName ?? ""} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── 模拟纸张渲染（合同正文 + 签章区）─────────────────────────────────

function ContractPaper({ item, storeName }: { item: ContractItem; storeName: string }) {
  return (
    <div className="max-h-[65vh] overflow-y-auto rounded-md bg-zinc-200 p-4">
      <div className="relative mx-auto max-w-2xl bg-white text-zinc-900 shadow-lg px-10 py-12">
        {/* 斜向水印 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
        >
          <span className="-rotate-[30deg] text-5xl font-bold tracking-[0.5em] text-red-600/5">
            电子签署生效
          </span>
        </div>

        {/* 正文 */}
        <div className="relative space-y-3">
          {renderMarkdown(item.templateContent)}
        </div>

        {/* 签署落款区 */}
        <div className="relative mt-12 border-t border-zinc-300 pt-8">
          <div className="grid grid-cols-2 gap-8">
            {/* 甲方：平台 */}
            <div className="relative">
              <p className="text-sm font-medium">甲方（盖章）：</p>
              <p className="mt-2 text-sm">KAKAGO（TRIVA）平台运营方</p>
              <PlatformSeal />
            </div>
            {/* 乙方：商家法人 */}
            <div>
              <p className="text-sm font-medium">乙方（签署）：</p>
              <p className="mt-2 text-sm">{storeName || "—"}</p>
              {item.requiresSignature ? (
                <div className="mt-3 space-y-1.5">
                  {item.signatureImageUrl ? (
                    <img
                      src={item.signatureImageUrl}
                      alt="法人手写签名"
                      className="h-14 max-w-[180px] object-contain"
                    />
                  ) : (
                    <p className="font-serif italic text-lg text-zinc-700">
                      {item.legalRepName ?? "—"}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500">
                    法定代表人：{item.legalRepName ?? "—"}
                  </p>
                  <p className="text-xs font-mono text-zinc-500">
                    证件号：{item.legalRepIdNoMasked ?? "—"}
                  </p>
                  {item.faceVerifiedAt && (
                    <p className="text-xs text-zinc-500">
                      人脸核身通过：{formatDateTime(item.faceVerifiedAt)}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-1.5">
                  <p className="text-xs text-zinc-500">
                    本文件为阅读知悉类规范文件，无需手写签名。
                  </p>
                  <p className="text-xs text-zinc-500">
                    已确认知悉：{item.legalRepName ?? "商家经办人"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 签署时间戳 */}
          <div className="mt-8 flex justify-end">
            <p className="font-mono text-xs text-red-600/80">
              电子签署时间戳：{item.signedAt ? formatDateTime(item.signedAt) : "—"} · {item.templateVersion}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** CSS 模拟红色公章 */
function PlatformSeal() {
  return (
    <div className="relative mt-2 h-28 w-28 -rotate-12 select-none" aria-hidden>
      <div className="absolute inset-0 rounded-full border-4 border-red-600/70" />
      <div className="absolute inset-x-2 top-4 text-center text-[9px] font-bold leading-tight text-red-600/80">
        KAKAGO（TRIVA）
        <br />
        平台运营方
      </div>
      <div className="absolute inset-0 flex items-center justify-center text-xl text-red-600/80">
        ★
      </div>
      <div className="absolute inset-x-0 bottom-5 text-center text-[9px] font-bold text-red-600/80">
        合同专用章
      </div>
    </div>
  );
}

// ─── 极简 Markdown 渲染（仅标题/列表/段落，合同模板够用）────────────────

function renderMarkdown(content: string) {
  return content.split("\n").map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    if (trimmed.startsWith("### ")) {
      return (
        <h4 key={idx} className="text-sm font-bold">{trimmed.slice(4)}</h4>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h3 key={idx} className="text-base font-bold">{trimmed.slice(3)}</h3>
      );
    }
    if (trimmed.startsWith("# ")) {
      return (
        <h2 key={idx} className="text-center text-xl font-bold tracking-wide">
          {trimmed.slice(2)}
        </h2>
      );
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      return (
        <p key={idx} className="pl-4 text-sm leading-relaxed">· {trimmed.slice(2)}</p>
      );
    }
    return (
      <p key={idx} className="text-sm leading-relaxed">{trimmed}</p>
    );
  });
}

// ─── 下载：导出独立 HTML（含正文与签署信息）────────────────────────────

function buildContractHtml(item: ContractItem, storeName: string) {
  const body = escapeHtml(item.templateContent);
  const meta = item.requiresSignature
    ? `法定代表人：${escapeHtml(item.legalRepName ?? "—")}\n证件号：${escapeHtml(item.legalRepIdNoMasked ?? "—")}\n签署状态：已签署`
    : `已确认知悉：${escapeHtml(item.legalRepName ?? "商家经办人")}\n签署状态：已知悉`;
  return [
    "<!DOCTYPE html>",
    '<html lang="zh-CN"><head><meta charset="utf-8" />',
    `<title>${escapeHtml(item.title)} ${escapeHtml(item.templateVersion)}</title>`,
    "</head><body>",
    `<pre style="white-space:pre-wrap;font-family:'Noto Sans SC',sans-serif;max-width:48rem;margin:2rem auto;">`,
    body,
    "\n\n────────────────────────\n",
    `门店：${escapeHtml(storeName)}\n`,
    meta,
    `\n电子签署时间：${item.signedAt ? formatDateTime(item.signedAt) : "—"}`,
    `\n模板版本：${escapeHtml(item.templateVersion)}`,
    "</pre></body></html>",
  ].join("");
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}
