import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BoxSelect, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useMaterials } from "@/hooks/use-supply-sku";
import {
  usePackingRules,
  useCreatePackingRule,
  useUpdatePackingRule,
  useDeletePackingRule,
} from "@/hooks/use-supply-packing-rules";

export default function SupplyPackingRules() {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ materialId: "", capacity: "1" });

  const { data: rules = [], isLoading } = usePackingRules();
  const { data: materials = [] } = useMaterials();
  const createMutation = useCreatePackingRule();
  const updateMutation = useUpdatePackingRule();
  const deleteMutation = useDeletePackingRule();

  const packingMaterials = materials.filter(
    (m) => m.mainCategory === "包材" && m.subCategory === "打包物"
  );

  const handleCreate = () => {
    if (!form.materialId || !form.capacity) return;
    createMutation.mutate(
      { materialId: form.materialId, capacity: Number(form.capacity) },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setForm({ materialId: "", capacity: "1" });
          toast.success("规则已创建");
        },
        onError: (e: Error) => toast.error("创建失败", { description: e.message }),
      }
    );
  };

  const handleToggle = (id: string, enabled: boolean) => {
    updateMutation.mutate(
      { id, enabled: !enabled },
      {
        onSuccess: () => toast.success(enabled ? "规则已禁用" : "规则已启用"),
        onError: (e: Error) => toast.error("操作失败", { description: e.message }),
      }
    );
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id, {
      onSuccess: () => toast.success("规则已删除"),
      onError: (e: Error) => toast.error("删除失败", { description: e.message }),
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <BoxSelect className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-semibold font-mono">打包规则管理</h1>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" />
              新增打包规则
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>新增打包规则</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>打包物料</Label>
                <Select
                  value={form.materialId}
                  onValueChange={(v) => setForm({ ...form, materialId: v })}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="选择打包物料..." />
                  </SelectTrigger>
                  <SelectContent>
                    {packingMaterials.length === 0 ? (
                      <SelectItem value="__empty__" disabled>
                        暂无打包物料（需在 SKU 管理中维护）
                      </SelectItem>
                    ) : (
                      packingMaterials.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>容量（杯数）</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="bg-background border-border font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setCreateOpen(false)}>
                  取消
                </Button>
                <Button
                  onClick={handleCreate}
                  disabled={!form.materialId || !form.capacity || createMutation.isPending}
                >
                  {createMutation.isPending ? "创建中..." : "确认创建"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card border-border">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/30 text-muted-foreground text-left">
                <th className="py-3 px-4 font-medium">物料名称</th>
                <th className="py-3 px-4 font-medium text-right">容量（杯）</th>
                <th className="py-3 px-4 font-medium text-center">状态</th>
                <th className="py-3 px-4 font-medium">创建时间</th>
                <th className="py-3 px-4 font-medium text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground">
                    加载中...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground">
                    暂无打包规则，请点击右上角新增
                  </td>
                </tr>
              ) : (
                rules.map((rule) => (
                  <tr key={rule.id} className="border-b border-border/10 hover:bg-muted/5 transition-colors">
                    <td className="py-3 px-4 font-medium text-foreground">{rule.materialName}</td>
                    <td className="py-3 px-4 text-right font-mono text-foreground">{rule.capacity}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={rule.enabled ? "default" : "secondary"}
                        className={rule.enabled ? "bg-green-500/20 text-green-400 border-green-500/30" : ""}
                      >
                        {rule.enabled ? "启用" : "禁用"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-xs">
                      {new Date(rule.createdAt).toLocaleDateString("zh-CN")}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7"
                          onClick={() => handleToggle(rule.id, rule.enabled)}
                          disabled={updateMutation.isPending}
                        >
                          {rule.enabled ? "禁用" : "启用"}
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-card border-border">
                            <AlertDialogHeader>
                              <AlertDialogTitle>确认删除</AlertDialogTitle>
                              <AlertDialogDescription>
                                确定要删除「{rule.materialName}」的打包规则吗？此操作不可撤销。
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>取消</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(rule.id)}
                                className="bg-destructive hover:bg-destructive/90"
                              >
                                删除
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
