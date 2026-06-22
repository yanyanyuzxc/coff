import { useState } from 'react'
import { Loader2, MinusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { useDeductDeposit } from '@/hooks/use-deposits'

interface Props {
  merchantId: string
  merchantName: string
  disabled?: boolean
}

export function DeductDepositDialog({ merchantId, merchantName, disabled }: Props) {
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [penaltyId, setPenaltyId] = useState('')
  const [remark, setRemark] = useState('')

  const deductMutation = useDeductDeposit(merchantId)
  const isPending = deductMutation.isPending

  const reset = () => {
    setAmount('')
    setPenaltyId('')
    setRemark('')
  }

  const handleConfirm = () => {
    const num = parseFloat(amount)
    if (isNaN(num) || num <= 0) {
      toast.error('扣减金额必须大于 0')
      return
    }
    deductMutation.mutate(
      {
        amount: num,
        relatedPenaltyId: penaltyId.trim() || undefined,
        remark: remark.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(`已扣减「${merchantName}」保证金 ¥${num.toFixed(2)}`)
          reset()
          setOpen(false)
        },
        onError: (e: Error) => toast.error(e.message || '扣减失败'),
      },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5" disabled={disabled}>
          <MinusCircle className="w-4 h-4" />
          赔偿扣减
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle>商家责任赔偿扣减</DialogTitle>
          <DialogDescription>
            对「{merchantName}」保证金进行纯记账扣减（不搬动真实资金）。扣减额来源于客诉/取消/盘点商家责任定责。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">
              扣减金额（元）<span className="text-destructive">*</span>
            </label>
            <div className="relative w-full">
              <Input
                type="number"
                min={0.01}
                step={0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isPending}
                placeholder="如 11.30"
                className="h-9 text-sm font-mono pr-8 bg-background border-border focus-visible:ring-primary/50"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                元
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">
              关联客诉扣款单 ID（可空）
            </label>
            <Input
              value={penaltyId}
              onChange={(e) => setPenaltyId(e.target.value)}
              disabled={isPending}
              placeholder="after_sale_penalty.id，盘点赔偿等可留空"
              className="h-9 text-sm bg-background border-border focus-visible:ring-primary/50"
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">扣减原因（定责说明）</label>
            <Input
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              disabled={isPending}
              placeholder="台账留痕，如：客诉商家全责赔偿"
              className="h-9 text-sm bg-background border-border focus-visible:ring-primary/50"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={isPending}>
            取消
          </Button>
          <Button onClick={handleConfirm} disabled={isPending}>
            {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
            确认扣减
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
