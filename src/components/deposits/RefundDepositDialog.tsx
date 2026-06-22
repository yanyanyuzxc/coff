import { useState } from 'react'
import { Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { useRefundDeposit } from '@/hooks/use-deposits'

interface Props {
  merchantId: string
  merchantName: string
  balance: number
  /** 余额为负（有欠款）时禁止退还。 */
  hasDebt: boolean
  disabled?: boolean
}

export function RefundDepositDialog({ merchantId, merchantName, balance, hasDebt, disabled }: Props) {
  const [open, setOpen] = useState(false)
  const [remark, setRemark] = useState('')

  const refundMutation = useRefundDeposit(merchantId)
  const isPending = refundMutation.isPending

  const handleConfirm = () => {
    if (hasDebt) {
      toast.error('存在未结欠款（余额为负），不可退还')
      return
    }
    refundMutation.mutate(remark.trim() || undefined, {
      onSuccess: () => {
        toast.success(`已退还「${merchantName}」保证金 ¥${balance.toFixed(2)}`)
        setRemark('')
        setOpen(false)
      },
      onError: (e: Error) => toast.error(e.message || '退还失败'),
    })
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) setRemark('')
      }}
    >
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5" disabled={disabled || hasDebt}>
          <RotateCcw className="w-4 h-4" />
          退还审批
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle>退店退还保证金</AlertDialogTitle>
          <AlertDialogDescription>
            将全额退还「{merchantName}」当前保证金余额{' '}
            <span className="font-mono text-primary font-semibold">¥{balance.toFixed(2)}</span>
            ，台账置为已退还（REFUNDED，终态不可再扣减）。仅在无未结欠款时可操作。此操作不可撤销。
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-1">
          <label className="text-xs text-muted-foreground mb-1.5 block">退还备注（如退店审批单号）</label>
          <Input
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            disabled={isPending}
            placeholder="留痕，可空"
            className="h-9 text-sm bg-background border-border focus-visible:ring-primary/50"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel className="border-border" disabled={isPending}>
            取消
          </AlertDialogCancel>
          <Button
            onClick={handleConfirm}
            disabled={isPending || hasDebt}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
            确认退还
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
