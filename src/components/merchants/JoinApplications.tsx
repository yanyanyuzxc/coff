import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Loader2, Send, Eye, RefreshCw, Store } from "lucide-react";
import {
  useJoinApplications,
  useJoinApplicationDetail,
  useNotifyLogin,
  useApproveApplication,
  type AppStatus,
  type JoinApplication,
} from "@/hooks/use-stores";

const STATUS_MAP: Record<AppStatus, { label: string; color: string }> = {
  pending_contact: { label: "待开通登录", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  invited: { label: "已开通登录 / 待商家补资料", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  submitted: { label: "待审核", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  completed: { label: "已转正", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
};

interface JoinApplicationsProps {
  onNavigateToStore?: (storeId: string) => void;
}

export function JoinApplications({ onNavigateToStore }: JoinApplicationsProps) {
  const [reviewAppId, setReviewAppId] = useState<string | null>(null);

  const { data, isLoading, isError } = useJoinApplications();
  const items = data?.items ?? [];
  const { data: reviewDetail, isLoading: detailLoading } = useJoinApplicationDetail(reviewAppId ?? undefined);
  const notifyLogin = useNotifyLogin();
  const approveApplication = useApproveApplication();

  const handleNotifyLogin = (app: JoinApplication) => {
    const isResend = app.status === "invited";
    notifyLogin.mutate(app.id, {
      onSuccess: () => {
        toast(
          isResend
            ? { title: "已重新发送通知短信", description: `已向 ${app.phone} 重发登录通知` }
            : { title: "已开放登录权限并通知商家", description: `已向 ${app.phone} 发送登录短信` },
        );
      },
      onError: (err: Error) => {
        toast({ title: "操作失败", description: err.message || "无法通知商家登录", variant: "destructive" });
      },
    });
  };

  const handleApprove = (app: JoinApplication) => {
    approveApplication.mutate(
      { applicationId: app.id },
      {
        onSuccess: (result) => {
          toast({ title: "审核通过", description: `门店「${result.store_name}」已激活` });
          setReviewAppId(null);
        },
        onError: () => {
          toast({ title: "审核失败", description: "无法完成审核", variant: "destructive" });
        },
      },
    );
  };

  const renderActions = (app: JoinApplication) => {
    const isLoading =
      (notifyLogin.isPending && notifyLogin.variables === app.id) ||
      (approveApplication.isPending && approveApplication.variables?.applicationId === app.id);

    switch (app.status) {
      case "pending_contact":
        return (
          <Button size="sm" variant="outline" onClick={() => handleNotifyLogin(app)} disabled={isLoading}
            className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10">
            {isLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Send className="w-3 h-3 mr-1" />}
            通知商家登录
          </Button>
        );
      case "invited":
        return (
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="outline" onClick={() => handleNotifyLogin(app)} disabled={isLoading}
              className="border-muted text-muted-foreground hover:bg-muted/20">
              <RefreshCw className="w-3 h-3 mr-1" />
              重发通知
            </Button>
            <Button size="sm" variant="outline" onClick={() => setReviewAppId(app.id)}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
              <Eye className="w-3 h-3 mr-1" />
              审核资料
            </Button>
          </div>
        );
      case "submitted":
        return (
          <Button size="sm" variant="outline" onClick={() => setReviewAppId(app.id)}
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
      <Sheet open={!!reviewAppId} onOpenChange={(open) => !open && setReviewAppId(null)}>
        <SheetContent className="sm:max-w-lg bg-background border-border">
          <SheetHeader>
            <SheetTitle className="text-foreground">审核加盟资料</SheetTitle>
          </SheetHeader>
          {detailLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : reviewDetail ? (
            <div className="mt-6 space-y-6 overflow-y-auto max-h-[calc(100vh-8rem)] pr-1">
              {/* 基础信息 */}
              <SectionTitle title="基础信息" />
              <InfoRow label="申请手机号" value={reviewDetail.phone} />
              <InfoRow label="申请状态" value={STATUS_MAP[reviewDetail.status]?.label ?? reviewDetail.status} />
              <InfoRow label="申请时间" value={formatTime(reviewDetail.created_at)} />

              {/* 店主信息 */}
              <SectionTitle title="店主信息" />
              <InfoRow label="店主姓名" value={reviewDetail.owner_name || "—"} />
              <InfoRow label="店主英文名" value={reviewDetail.owner_name_en || "—"} />

              {/* 门店基本信息 */}
              <SectionTitle title="门店基本信息" />
              <InfoRow label="门店名称" value={reviewDetail.store_name || "—"} />
              <InfoRow label="门店英文名" value={reviewDetail.store_name_en || "—"} />
              <InfoRow label="门店地址" value={reviewDetail.store_address || "—"} />

              {/* 门店介绍 */}
              <SectionTitle title="门店介绍" />
              <InfoRow label="门店简介" value={reviewDetail.business_intro || "—"} multiline />
              <InfoRow label="欢迎语" value={reviewDetail.greeting_message || "—"} multiline />
              <InfoRow label="门店特色" value={reviewDetail.store_features || "—"} multiline />

              {/* 设备与经营 */}
              <SectionTitle title="设备与经营" />
              <InfoRow label="咖啡机型号" value={reviewDetail.coffee_machine_model || "—"} />
              <InfoRow label="磨豆机型号" value={reviewDetail.grinder_model || "—"} />
              <InfoRow label="日高峰杯数" value={reviewDetail.daily_peak_cups != null ? String(reviewDetail.daily_peak_cups) : "—"} />
              <InfoRow label="营业时间" value={reviewDetail.business_hours || "—"} />

              {/* 照片与资质 */}
              <SectionTitle title="照片与资质" />
              {reviewDetail.business_license_url && (
                <PhotoRow label="营业执照" src={reviewDetail.business_license_url} />
              )}
              {reviewDetail.food_permit_url && (
                <PhotoRow label="食品经营许可证" src={reviewDetail.food_permit_url} />
              )}
              {reviewDetail.health_cert_url && (
                <PhotoRow label="健康证" src={reviewDetail.health_cert_url} />
              )}
              {reviewDetail.store_front_photo && (
                <PhotoRow label="门头照" src={reviewDetail.store_front_photo} />
              )}
              {reviewDetail.store_interior_photo && (
                <PhotoRow label="店内照" src={reviewDetail.store_interior_photo} />
              )}
              {reviewDetail.store_photo_urls?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">门店照片</p>
                  <div className="grid grid-cols-2 gap-2">
                    {reviewDetail.store_photo_urls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`门店照片 ${idx + 1}`}
                        className="w-full h-32 object-cover rounded-md border border-border/50"
                      />
                    ))}
                  </div>
                </div>
              )}
              {!reviewDetail.business_license_url && !reviewDetail.food_permit_url && !reviewDetail.health_cert_url
                && !reviewDetail.store_front_photo && !reviewDetail.store_interior_photo
                && (!reviewDetail.store_photo_urls || reviewDetail.store_photo_urls.length === 0) && (
                <p className="text-sm text-muted-foreground">暂无照片或资质文件</p>
              )}

              <div className="pt-4 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setReviewAppId(null)}>
                  暂不处理
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => handleApprove(reviewDetail)}
                  disabled={approveApplication.isPending}
                >
                  {approveApplication.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}
                  通过审核 · 一键开店
                </Button>
              </div>
            </div>
          ) : null}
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

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="border-b border-border/30 pb-1">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
    </div>
  );
}

function PhotoRow({ label, src }: { label: string; src: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <img
        src={src}
        alt={label}
        className="w-full h-40 object-cover rounded-md border border-border/50"
      />
    </div>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleDateString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}
