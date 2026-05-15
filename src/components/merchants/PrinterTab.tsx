import { useState, useEffect } from "react";
import {
  Printer,
  Wifi,
  WifiOff,
  Loader2,
  Pencil,
  Trash2,
  TestTube2,
  AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  usePrinterBinding,
  useBindPrinter,
  useUnbindPrinter,
  useTestPrint,
  parseRemoteInfo,
  parseShangpengResponse,
} from "@/hooks/use-printer";
import { toast } from "@/hooks/use-toast";

interface PrinterTabProps {
  storeId: string;
  storeName: string;
}

export function PrinterTab({ storeId, storeName }: PrinterTabProps) {
  const { data: binding, isLoading } = usePrinterBinding(storeId);
  const bindMutation = useBindPrinter();
  const unbindMutation = useUnbindPrinter();
  const testPrintMutation = useTestPrint();

  // 表单态：未绑定时默认展示表单；已绑定时点击"换绑"切换到表单
  const [showForm, setShowForm] = useState(false);
  const [sn, setSn] = useState("");
  const [pkey, setPkey] = useState("");
  const [name, setName] = useState("");
  const [unbindDialogOpen, setUnbindDialogOpen] = useState(false);

  useEffect(() => {
    if (binding) {
      // 切换门店时，重置表单状态
      setShowForm(!binding.bound);
      setSn("");
      setPkey("");
      setName("");
    }
  }, [binding?.bound, storeId]);

  const remote = parseRemoteInfo(binding?.remoteInfo ?? null);
  const online = remote?.online === 1 || remote?.online === true;
  const hasRemote = !!remote;

  const handleBind = () => {
    if (!sn.trim() || sn.length > 64) {
      toast({ title: "请输入合法的 SN（64 字符内）", variant: "destructive" });
      return;
    }
    if (!pkey.trim() || pkey.length > 64) {
      toast({ title: "请输入合法的 KEY（64 字符内）", variant: "destructive" });
      return;
    }
    if (name.length > 64) {
      toast({ title: "打印机名称不能超过 64 字符", variant: "destructive" });
      return;
    }
    bindMutation.mutate(
      { storeId, payload: { sn: sn.trim(), pkey: pkey.trim(), name: name.trim() || undefined } },
      {
        onSuccess: () => {
          toast({ title: "打印机绑定成功" });
          setShowForm(false);
          setSn("");
          setPkey("");
          setName("");
        },
        onError: (err: Error) => {
          toast({
            title: "绑定失败",
            description: err.message || "请确认 SN 与 KEY 是否匹配，或该 SN 是否已被占用",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleUnbind = () => {
    unbindMutation.mutate(storeId, {
      onSuccess: () => {
        toast({ title: "已解绑打印机" });
        setUnbindDialogOpen(false);
        setShowForm(true);
      },
      onError: (err: Error) => {
        toast({ title: "解绑失败", description: err.message, variant: "destructive" });
      },
    });
  };

  const handleTestPrint = () => {
    testPrintMutation.mutate(
      { storeId },
      {
        onSuccess: (data) => {
          const parsed = parseShangpengResponse(data.response);
          const status = parsed?.errorcode ?? parsed?.code;
          if (status === 0) {
            toast({ title: "打印任务已发送", description: "请检查打印机是否出票" });
          } else {
            toast({
              title: "打印失败",
              description: parsed?.msg || "商鹏远端返回非零状态",
              variant: "destructive",
            });
          }
        },
        onError: (err: Error) => {
          toast({ title: "测试打印失败", description: err.message, variant: "destructive" });
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const bound = binding?.bound === true;

  // ─── 表单视图（未绑定 / 换绑） ───────────────────────────────────
  if (!bound || showForm) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">
              {bound ? "换绑打印机" : "绑定云打印机"}
            </span>
          </div>
          {bound && showForm && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => setShowForm(false)}
            >
              取消
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          SN 与 KEY 可在商鹏后台或打印机机身查看{bound ? "；提交后将自动解绑当前打印机" : ""}
        </p>

        <div className="space-y-2">
          <Label>SN（打印机编号）</Label>
          <Input
            placeholder="如 SPYU-001234"
            value={sn}
            onChange={(e) => setSn(e.target.value)}
            maxLength={64}
            className="font-mono"
          />
        </div>

        <div className="space-y-2">
          <Label>KEY（识别码）</Label>
          <Input
            placeholder="商鹏后台 KEY"
            value={pkey}
            onChange={(e) => setPkey(e.target.value)}
            maxLength={64}
            className="font-mono"
          />
        </div>

        <div className="space-y-2">
          <Label>打印机名称（可选）</Label>
          <Input
            placeholder={`留空将使用门店名「${storeName}」`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={64}
          />
        </div>

        <Button
          className="w-full"
          onClick={handleBind}
          disabled={bindMutation.isPending || !sn.trim() || !pkey.trim()}
        >
          {bindMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              提交中…
            </>
          ) : bound ? (
            "确认换绑"
          ) : (
            "绑定打印机"
          )}
        </Button>
      </div>
    );
  }

  // ─── 已绑定视图 ───────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-muted/30 border border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">当前打印机</span>
          </div>
          {hasRemote ? (
            online ? (
              <Badge className="bg-green-500/20 text-green-500 border-green-500/30 text-xs">
                <Wifi className="w-3 h-3 mr-1" />
                在线
              </Badge>
            ) : (
              <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30 text-xs">
                <WifiOff className="w-3 h-3 mr-1" />
                离线
              </Badge>
            )
          ) : (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              <AlertCircle className="w-3 h-3 mr-1" />
              无法获取实时状态
            </Badge>
          )}
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex">
            <span className="w-16 text-muted-foreground">SN</span>
            <span className="font-mono">{binding?.sn ?? "—"}</span>
          </div>
          {(remote?.model_name || remote?.model) && (
            <div className="flex">
              <span className="w-16 text-muted-foreground">型号</span>
              <span className="font-mono">{String(remote.model_name ?? remote.model)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleTestPrint}
          disabled={testPrintMutation.isPending}
        >
          {testPrintMutation.isPending ? (
            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          ) : (
            <TestTube2 className="w-4 h-4 mr-1" />
          )}
          测试打印
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowForm(true)}>
          <Pencil className="w-4 h-4 mr-1" />
          换绑
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => setUnbindDialogOpen(true)}
        >
          <Trash2 className="w-4 h-4 mr-1" />
          解绑
        </Button>
      </div>

      <AlertDialog open={unbindDialogOpen} onOpenChange={setUnbindDialogOpen}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>确认解绑打印机？</AlertDialogTitle>
            <AlertDialogDescription>
              解绑后，该门店商家接单将<span className="text-destructive font-medium">不再自动打印</span>小票。
              如需恢复打印，需要重新绑定。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUnbind}
              disabled={unbindMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {unbindMutation.isPending ? "解绑中…" : "确认解绑"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
