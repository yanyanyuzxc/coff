import { useState } from "react"
import { Truck } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface DeadlineDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (deadlineAt?: string) => void
  loading?: boolean
}

export function DeadlineDialog({ open, onOpenChange, onConfirm, loading }: DeadlineDialogProps) {
  const [deadline, setDeadline] = useState("")

  const handleClose = (o: boolean) => {
    if (!o) setDeadline("")
    onOpenChange(o)
  }

  const handleConfirm = (withDeadline: boolean) => {
    onConfirm(withDeadline && deadline ? deadline : undefined)
    setDeadline("")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border max-w-sm max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>填写最晚到货时间</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            内部配送，可选填最晚到货时间，配送人员将在此时间前完成送达。
          </p>
          <div className="space-y-2">
            <Label>最晚到货时间（可选）</Label>
            <Input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="bg-[#0a0a0a] border-[#333]"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 border-[#333]"
              onClick={() => handleConfirm(false)}
              disabled={loading}
            >
              跳过
            </Button>
            <Button
              className="flex-1"
              onClick={() => handleConfirm(true)}
              disabled={loading}
            >
              <Truck className="w-4 h-4 mr-1" />
              {loading ? "处理中..." : "确认发货"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
