import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Loader2, Send, Eye, RefreshCw, Store } from "lucide-react";
import { useState } from "react";
import {
  useJoinApplications,
  useSendInvite,
  useApproveApplication,
  type AppStatus,
  type JoinApplication,
} from "@/hooks/use-stores";

const STATUS_MAP: Record<AppStatus, { label: string; color: string }> = {
  pending_contact: { label: "待处理", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  invited: { label: "已邀请", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  submitted: { label: "待审核", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  completed: { label: "已转正", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
};

interface JoinApplicationsProps {
  onNavigateToStore?: (storeId: string) => void;
}

export function JoinApplications({ onNavigateToStore }: JoinApplicationsProps) {
  const [reviewApp, setReviewApp] = useState<JoinApplication | null>(null);

  const { data, isLoading, isError } = useJoinApplications();
  const items = data?.items ?? [];
  const sendInvite = useSendInvite();
  const approveApplication = useApproveApplication();

  const handleSendInvite = (app: JoinApplication) => {
    sendInvite.mutate(app.id, {
      onSuccess: () => {
        toast({ title: "邀请已发送", description: `已向 ${app.phone} 发送密码设置短信` });
      },
      onError: () => {
        toast({ title: "发送失败", description: "无法发送邀请", variant: "destructive" });
      },
    });
  };

  const handleApprove = (app: JoinApplication) => {
    approveApplication.mutate(
      { applicationId: app.id },
      {
        onSuccess: (result) => {
          toast({ title: "审核通过", description: `门店「${result.store_name}」已创建` });
          setReviewApp(null);
        },
        onError: () => {
          toast({ title: "审核失败", description: "无法完成审核", variant: "destructive" });
        },
      },
    );
  };

  const renderActions = (app: JoinApplication) => {
    const isLoading =
      (sendInvite.isPending && sendInvite.variables === app.id) ||
      (approveApplication.isPending && approveApplication.variables?.applicationId === app.id);

    switch (app.status) {
      case "pending_contact":
        return (
          <Button size="sm" variant="outline" onClick={() => handleSendInvite(app)} disabled={isLoading}
            className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10">
            {isLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Send className="w-3 h-3 mr-1" />}
            发送邀请
          </Button>
        );
      case "invited":
        return (
          <Button size="sm" variant="outline" onClick={() => handleSendInvite(app)} disabled={isLoading}
            className="border-muted text-muted-foreground hover:bg-muted/20">
            <RefreshCw className="w-3 h-3 mr-1" />
            重发邀请
          </Button>
        );
      case "submitted":
        return (
          <Button size="sm" variant="outline" onClick={() => setReviewApp(app)}
            className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
            <Eye className="w-3 h-3 mr-1" />
            审核资料
          </Button>
        );
      case "completed":
        return (
          <Button size="sm" variant="outline"
            onClick={() => app.store_id && onNavigateToStore?.(app.store_id)}
            className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10">
            <Store className="w-3 h-3 mr-1" />
            查看门店
          </Button>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground text-sm">
        加载加盟申请失败，请刷新重试
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-border/50 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="text-muted-foreground font-medium">申请手机号</TableHead>
              <TableHead className="text-muted-foreground font-medium">申请时间</TableHead>
              <TableHead className="text-muted-foreground font-medium">当前进度</TableHead>
              <TableHead className="text-muted-foreground font-medium text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-12">
                  暂无加盟申请
                </TableCell>
              </TableRow>
            ) : (
              items.map((app) => {
                const statusInfo = STATUS_MAP[app.status] ?? { label: app.status, color: "bg-muted text-muted-foreground border-border" };
                return (
                  <TableRow key={app.id} className="border-border/30">
                    <TableCell className="font-mono text-foreground tracking-wider">{app.phone}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(app.created_at).toLocaleDateString("zh-CN", {
                        year: "numeric", month: "2-digit", day: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusInfo.color}>
                        {statusInfo.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{renderActions(app)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Review Sheet */}
      <Sheet open={!!reviewApp} onOpenChange={(open) => !open && setReviewApp(null)}>
        <SheetContent className="sm:max-w-lg bg-background border-border">
          <SheetHeader>
            <SheetTitle className="text-foreground">审核加盟资料</SheetTitle>
          </SheetHeader>
          {reviewApp && (
            <div className="mt-6 space-y-5">
              <InfoRow label="申请手机号" value={reviewApp.phone} />
              <InfoRow label="门店名称" value={reviewApp.store_name || "—"} />
              <InfoRow label="门店地址" value={reviewApp.store_address || "—"} />
              <InfoRow label="经营介绍" value={reviewApp.business_intro || "—"} multiline />

              {reviewApp.store_front_photo && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">门头照</p>
                  <div className="w-full h-40 bg-muted/30 rounded-md flex items-center justify-center text-muted-foreground text-sm border border-border/50">
                    {reviewApp.store_front_photo}
                  </div>
                </div>
              )}
              {reviewApp.store_interior_photo && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">店内照片</p>
                  <div className="w-full h-40 bg-muted/30 rounded-md flex items-center justify-center text-muted-foreground text-sm border border-border/50">
                    {reviewApp.store_interior_photo}
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setReviewApp(null)}>
                  暂不处理
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => handleApprove(reviewApp)}
                  disabled={approveApplication.isPending}
                >
                  {approveApplication.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}
                  通过审核 · 一键开店
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function InfoRow({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={`text-sm text-foreground ${multiline ? "whitespace-pre-wrap" : ""}`}>{value}</p>
    </div>
  );
}
