import { useState } from "react";
import { Download, Loader2, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import request from "@/lib/request";
import { useStores } from "@/hooks/use-stores";

export function BulkExportDialog() {
  const [open, setOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    () => { const d = new Date(); d.setDate(d.getDate() - 30); return d; }
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [selectedStore, setSelectedStore] = useState("all");
  const [exporting, setExporting] = useState(false);

  const { activeStores: stores } = useStores();

  const handleExport = async () => {
    setExporting(true);
    try {
      const params: Record<string, string> = {};
      if (dateFrom) params.startDate = format(dateFrom, "yyyy-MM-dd");
      if (dateTo) params.endDate = format(dateTo, "yyyy-MM-dd");
      if (selectedStore !== "all") params.storeId = selectedStore;

      const blob = await request.get<Blob>("/orders/export", {
        params,
        responseType: "blob",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `全量订单对账_${format(new Date(), "yyyyMMdd")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("导出成功");
      setOpen(false);
    } catch {
      toast.error("导出失败");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-7 text-xs gap-1.5 bg-primary hover:bg-primary/90">
          <Download className="w-3 h-3" />
          导出全量订单明细
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card/80 backdrop-blur-xl border-primary/20">
        <DialogHeader>
          <DialogTitle className="text-sm">导出全量订单对账明细</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Date range */}
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">日期范围</label>
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 flex-1">
                    <CalendarDays className="w-3 h-3" />
                    {dateFrom ? format(dateFrom, "yyyy-MM-dd") : "开始日期"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={setDateFrom}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              <span className="text-xs text-muted-foreground">至</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 flex-1">
                    <CalendarDays className="w-3 h-3" />
                    {dateTo ? format(dateTo, "yyyy-MM-dd") : "截止日期"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={setDateTo}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Store filter */}
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">筛选门店</label>
            <div className="max-h-[160px] overflow-y-auto border border-border rounded-lg p-2 space-y-1">
              <button
                onClick={() => setSelectedStore("all")}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded text-xs transition-all",
                  selectedStore === "all"
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:bg-secondary"
                )}
              >
                全部门店
              </button>
              {stores.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStore(s.id)}
                  className={cn(
                    "w-full text-left px-2 py-1.5 rounded text-xs transition-all truncate",
                    selectedStore === s.id
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:bg-secondary"
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleExport}
            disabled={exporting}
            className="w-full gap-1.5"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {exporting ? "正在导出..." : "确认导出"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
