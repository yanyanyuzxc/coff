import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Loader2, Send, Eye, RefreshCw, Store, XCircle, BellRing, FileText, Rocket, FileCheck2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useJoinApplications,
  useJoinApplicationDetail,
  useNotifyLogin,
  useReviewPassApplication,
  useActivateApplication,
  useRejectApplication,
  type AppStatus,
  type JoinApplication,
} from "@/hooks/use-stores";
import { ContractViewDialog } from "@/components/merchants/ContractViewDialog";
import { ERROR_CODES, isApiError } from "@/lib/request";

const STATUS_MAP: Record<AppStatus, { label: string; color: string }> = {
  pending_contact: { label: "待处理", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  invited: { label: "已邀请", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  submitted: { label: "待审核", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  pending_signature: { label: "待签约", color: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  signed_inactive: { label: "已签约/待激活", color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
  completed: { label: "已转正", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  rejected: { label: "已拒绝", color: "bg-rose-500/20 text-rose-400 border-rose-500/30" },
};

interface JoinApplicationsProps {
  onNavigateToStore?: (storeId: string) => void;
}

export function JoinApplications({ onNavigateToStore }: JoinApplicationsProps) {
  const [reviewAppId, setReviewAppId] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  // 批次②：审核弹窗「触发首批开业扶持补充协议」勾选框（默认勾选，可人工取消）
  const [supplementaryChecked, setSupplementaryChecked] = useState(true);
  // 批次②：激活开店确认弹窗 / 查看合同弹窗
  const [activateApp, setActivateApp] = useState<JoinApplication | null>(null);
  const [contractAppId, setContractAppId] = useState<string | null>(null);

  const { data, isLoading, isError } = useJoinApplications();
  const items = data?.items ?? [];
  const { data: reviewDetail, isLoading: detailLoading } = useJoinApplicationDetail(reviewAppId ?? undefined);
  const notifyLogin = useNotifyLogin();
  const reviewPassApplication = useReviewPassApplication();
  const activateApplication = useActivateApplication();
  const rejectApplication = useRejectApplication();

  const openReview = (app: JoinApplication) => {
    setSupplementaryChecked(true);
    setReviewAppId(app.id);
  };

  const handleNotifyLogin = (app: JoinApplication) => {
    const isResend = app.status === "invited";
    notifyLogin.mutate(app.id, {
      onSuccess: () => {
        toast(
          isResend
            ? { title: "已重发邀请", description: `${app.phone} 已可正常登录` }
            : { title: "已发送邀请并开放登录权限", description: `已向 ${app.phone} 发送登录短信` },
        );
      },
      onError: (err: Error) => {
        toast({ title: "操作失败", description: err.message || "无法通知商家登录", variant: "destructive" });
      },
    });
  };

  // 批次②：通过资料审核 → 状态流转待签约，生成合同包并短信通知商家签署
  const handleReviewPass = (app: JoinApplication) => {
    reviewPassApplication.mutate(
      { applicationId: app.id, supplementaryAgreement: supplementaryChecked },
      {
        onSuccess: () => {
          toast({
            title: "已通过资料审核",
            description: "状态已流转为待签约，系统已短信通知商家前往签署合同包",
          });
          setReviewAppId(null);
        },
        onError: (err: Error) => {
          if (isApiError(err) && err.code === ERROR_CODES.JOIN_APPLICATION_INVALID_STATE) {
            toast({ title: "操作失败", description: "申请状态不允许此操作", variant: "destructive" });
          } else {
            toast({ title: "审核失败", description: err.message || "无法完成资料审核", variant: "destructive" });
          }
        },
      },
    );
  };

  // 批次②：激活开店 → 已转正，正式创建门店并初始化基础资料
  const handleConfirmActivate = () => {
    if (!activateApp) return;
    activateApplication.mutate(
      { applicationId: activateApp.id },
      {
        onSuccess: (result) => {
          toast({
            title: "激活成功",
            description: `门店「${result.storeName}」已正式开业，基础资料已初始化，已自动发送通知短信`,
          });
          setActivateApp(null);
        },
        onError: (err: Error) => {
          if (isApiError(err) && err.code === ERROR_CODES.CONTRACT_NOT_ALL_SIGNED) {
            toast({ title: "无法激活", description: "合同包尚未全部签署完成", variant: "destructive" });
          } else if (isApiError(err) && err.code === ERROR_CODES.JOIN_APPLICATION_INVALID_STATE) {
            toast({ title: "无法激活", description: "申请状态不允许此操作", variant: "destructive" });
          } else {
            toast({ title: "激活失败", description: err.message || "无法完成激活开店", variant: "destructive" });
          }
          setActivateApp(null);
        },
      },
    );
  };

  const handleConfirmReject = () => {
    if (!reviewAppId || !rejectReason.trim()) return;
    rejectApplication.mutate(
      { applicationId: reviewAppId, reason: rejectReason.trim() },
      {
        onSuccess: () => {
          toast({ title: "已拒绝该申请", description: "拒绝短信已发送给商家" });
          setRejectOpen(false);
          setRejectReason("");
          setReviewAppId(null);
        },
        onError: (err: Error) => {
          if (isApiError(err) && err.code === ERROR_CODES.JOIN_APPLICATION_INVALID_STATE) {
            toast({ title: "操作失败", description: "申请状态不允许此操作", variant: "destructive" });
          } else {
            toast({ title: "拒绝失败", description: err.message || "无法完成操作", variant: "destructive" });
          }
        },
      },
    );
  };

  const renderActions = (app: JoinApplication) => {
    const isLoading =
      (notifyLogin.isPending && notifyLogin.variables === app.id) ||
      (activateApplication.isPending && activateApplication.variables?.applicationId === app.id);

    switch (app.status) {
      case "pending_contact":
        return (
          <Button size="sm" variant="outline" onClick={() => handleNotifyLogin(app)} disabled={isLoading}
            className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10">
            {isLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Send className="w-3 h-3 mr-1" />}
            发送邀请
          </Button>
        );
      case "invited":
        return (
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="outline" onClick={() => handleNotifyLogin(app)} disabled={isLoading}
              className="border-muted text-muted-foreground hover:bg-muted/20">
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RefreshCw className="w-3 h-3 mr-1" />}
              重发邀请
            </Button>
            <Button size="sm" variant="outline" onClick={() => openReview(app)}
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
              <Eye className="w-3 h-3 mr-1" />
              审核资料
            </Button>
          </div>
        );
      case "submitted":
        return (
          <Button size="sm" variant="outline" onClick={() => openReview(app)}
            className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
            <Eye className="w-3 h-3 mr-1" />
            审核资料
          </Button>
        );
      case "pending_signature":
        // 纯展示：等待商家在电子签约舱完成签署，无任何真实催办动作
        return (
          <div className="flex items-center gap-2 justify-end">
            <span className="text-xs text-muted-foreground">等待商家签署</span>
            <Button size="sm" variant="outline" disabled
              className={cn("border-muted text-muted-foreground", "opacity-50 cursor-not-allowed")}>
              <BellRing className="w-3 h-3 mr-1" />
              催办签约
            </Button>
          </div>
        );
      case "signed_inactive":
        return (
          <div className="flex items-center gap-2 justify-end">
            <Button size="sm" variant="ghost" onClick={() => setContractAppId(app.id)}
              className="text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300">
              <FileText className="w-3 h-3 mr-1" />
              查看合同
            </Button>
            <Button size="sm" onClick={() => setActivateApp(app)} disabled={isLoading}
              className={cn(
                "bg-emerald-600 hover:bg-emerald-700 text-white",
                "shadow-[0_0_12px_rgba(16,185,129,0.35)]",
              )}>
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Rocket className="w-3 h-3 mr-1" />}
              激活开店
            </Button>
          </div>
        );
      case "completed":
        return (
          <div className="flex items-center gap-2 justify-end">
            <Button size="sm" variant="ghost" onClick={() => setContractAppId(app.id)}
              className="text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300">
              <FileText className="w-3 h-3 mr-1" />
              查看合同
            </Button>
            <Button size="sm" variant="outline"
              onClick={() => app.store_id && onNavigateToStore?.(app.store_id)}
              className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10">
              <Store className="w-3 h-3 mr-1" />
              查看门店
            </Button>
          </div>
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
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="text-muted-foreground font-medium">申请手机号</TableHead>
              <TableHead className="text-muted-foreground font-medium">申请时间</TableHead>
              <TableHead className="text-muted-foreground font-medium">当前进度</TableHead>
              <TableHead className="text-muted-foreground font-medium text-right whitespace-nowrap">操作</TableHead>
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
                    <TableCell className="text-right whitespace-nowrap">{renderActions(app)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </div>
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

              {/* 批次②：首批开业扶持补充协议勾选框 */}
              <div className="flex items-start gap-3 rounded-md border border-orange-500/30 bg-orange-500/5 p-3">
                <Checkbox
                  id="supplementary-agreement"
                  checked={supplementaryChecked}
                  onCheckedChange={(checked) => setSupplementaryChecked(checked === true)}
                  className={cn(
                    "mt-0.5 border-orange-500/60",
                    "data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500 data-[state=checked]:text-white",
                  )}
                />
                <div className="space-y-1">
                  <Label htmlFor="supplementary-agreement" className="text-sm text-foreground cursor-pointer">
                    触发首批开业扶持补充协议
                  </Label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    勾选后《开业扶持补充协议》将自动并入商家端签署合同包，可人工取消勾选。
                  </p>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 border-border bg-background text-foreground hover:bg-muted/30"
                  onClick={() => { setRejectReason(""); setRejectOpen(true); }}
                  disabled={reviewPassApplication.isPending || rejectApplication.isPending}
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  拒绝 / 暂不处理
                </Button>
                <Button
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
                  onClick={() => handleReviewPass(reviewDetail)}
                  disabled={reviewPassApplication.isPending || rejectApplication.isPending}
                >
                  {reviewPassApplication.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : (
                    <FileCheck2 className="w-4 h-4 mr-1" />
                  )}
                  通过资料审核
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Reject Dialog */}
      <AlertDialog open={rejectOpen} onOpenChange={(open) => { setRejectOpen(open); if (!open) setRejectReason(""); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>拒绝该加盟申请</AlertDialogTitle>
            <AlertDialogDescription>
              拒绝原因将通过短信发送给申请商家，请如实填写；若仅暂不处理，点击「取消」返回即可。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs text-muted-foreground">拒绝原因（必填）</Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="如：营业执照不齐 / 门店地址不符合条件"
              rows={3}
              maxLength={200}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rejectApplication.isPending}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleConfirmReject(); }}
              disabled={!rejectReason.trim() || rejectApplication.isPending}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {rejectApplication.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
              确认拒绝
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 批次②：激活开店确认弹窗 */}
      <AlertDialog open={!!activateApp} onOpenChange={(open) => !open && setActivateApp(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认激活开店？</AlertDialogTitle>
            <AlertDialogDescription>
              商家「{activateApp?.store_name || activateApp?.phone}」已完成全部法律文件签署。
              激活后申请状态将变更为「已转正」，系统将正式创建门店并初始化基础资料（门店库存、店主账号等），同时短信通知商家。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={activateApplication.isPending}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleConfirmActivate(); }}
              disabled={activateApplication.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {activateApplication.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Rocket className="w-4 h-4 mr-1" />}
              确认激活
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 批次②：查看合同弹窗（含模拟 PDF 预览/下载） */}
      <ContractViewDialog applicationId={contractAppId} onClose={() => setContractAppId(null)} />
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
