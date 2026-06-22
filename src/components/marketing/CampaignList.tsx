import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { CampaignForm } from "./CampaignForm";
import { Plus, Play, Pause, Pencil } from "lucide-react";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { useCampaigns, useUpdateCampaignStatus, type CampaignItem } from "@/hooks/use-marketing";

const segmentLabels: Record<string, string> = {
  new: "新用户", active: "活跃老客", sleeping: "沉睡用户", lost: "流失用户", all: "全部",
};

const triggerLabels: Record<string, string> = {
  immediate: "立即发放",
  scheduled: "定时发放",
  on_user_registered: "注册触发",
  on_low_rating_received: "差评触发",
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "草稿", variant: "secondary" },
  active: { label: "进行中", variant: "default" },
  paused: { label: "已暂停", variant: "outline" },
  completed: { label: "已结束", variant: "secondary" },
  ended: { label: "已结束", variant: "secondary" },
};

export function CampaignList() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignItem | null>(null);
  const [publishTarget, setPublishTarget] = useState<{ id: string; name: string } | null>(null);

  const openCreate = () => {
    setEditingCampaign(null);
    setFormOpen(true);
  };
  const openEdit = (c: CampaignItem) => {
    setEditingCampaign(c);
    setFormOpen(true);
  };
  const handleFormOpenChange = (open: boolean) => {
    setFormOpen(open);
    if (!open) setEditingCampaign(null);
  };

  const { data: campaignsData } = useCampaigns();
  const campaigns = campaignsData?.items ?? [];

  const toggleMutation = useUpdateCampaignStatus();

  const handleToggle = (id: string, name: string, status: string) => {
    if (status === "draft") {
      setPublishTarget({ id, name });
      return;
    }
    const newStatus = status === "active" ? "paused" : "active";
    toggleMutation.mutate(
      { id, status: newStatus },
      {
        onSuccess: () => toast({ title: "状态已更新" }),
        onError: (e) => toast({ title: "操作失败", description: e.message, variant: "destructive" }),
      }
    );
  };

  const handleConfirmPublish = () => {
    if (!publishTarget) return;
    toggleMutation.mutate(
      { id: publishTarget.id, status: "active" },
      {
        onSuccess: () => toast({ title: "活动已发布", description: `「${publishTarget.name}」已开始执行` }),
        onError: (e) => toast({ title: "发布失败", description: e.message, variant: "destructive" }),
        onSettled: () => setPublishTarget(null),
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" />
          创建活动
        </Button>
      </div>

      {formOpen && (
        <CampaignForm open={formOpen} onOpenChange={handleFormOpenChange} editing={editingCampaign} />
      )}

      <AlertDialog open={!!publishTarget} onOpenChange={(open) => !open && setPublishTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>发布活动</AlertDialogTitle>
            <AlertDialogDescription>
              确定发布「{publishTarget?.name}」？发布后活动将立即开始执行，无法撤回为草稿。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPublish} disabled={toggleMutation.isPending}>
              确认发布
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>活动名称</TableHead>
              <TableHead>触发类型</TableHead>
              <TableHead>目标人群</TableHead>
              <TableHead>关联券种</TableHead>
              <TableHead>发放/目标</TableHead>
              <TableHead>核销</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => {
              const sc = statusConfig[c.status] ?? statusConfig.draft;
              const isEnded = c.status === "completed" || c.status === "ended";
              return (
                <TableRow key={c.id} className="border-border">
                  <TableCell className="font-medium max-w-[160px] truncate" title={c.name}>{c.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-normal">
                      {triggerLabels[c.triggerType] ?? c.triggerType ?? "立即发放"}
                    </Badge>
                  </TableCell>
                  <TableCell>{segmentLabels[c.targetSegment] ?? c.targetSegment}</TableCell>
                  <TableCell className="max-w-[160px] truncate" title={c.couponName ?? "-"}>{c.couponName ?? "-"}</TableCell>
                  <TableCell className="numeric">{c.sentCount}/{c.targetCount}</TableCell>
                  <TableCell className="numeric">{c.usedCount}</TableCell>
                  <TableCell>
                    <Badge variant={sc.variant} className="text-xs">{sc.label}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {c.startAt ? format(new Date(c.startAt), "MM/dd HH:mm") : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {c.status === "draft" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => openEdit(c)}
                          title="编辑草稿"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleToggle(c.id, c.name, c.status)}
                        disabled={toggleMutation.isPending || isEnded}
                        title={c.status === "active" ? "暂停" : c.status === "draft" ? "发布" : "启动"}
                      >
                        {c.status === "active" ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {campaigns.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">暂无营销活动</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
