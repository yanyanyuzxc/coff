import { useState } from 'react'
import { Plus, Pencil, Trash2, Tags } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  type Category,
} from '@/hooks/use-supply-categories'
import { ERROR_CODES, isApiError } from '@/lib/request'

// ── Category Dialog (Create / Edit) ──────────────────────────────────────────

function CategoryDialog({ category }: { category?: Category }) {
  const [open, setOpen] = useState(false)
  const [nameZh, setNameZh] = useState(category?.nameZh ?? '')
  const [nameEn, setNameEn] = useState(category?.nameEn ?? '')
  const [sortOrder, setSortOrder] = useState(category?.sortOrder?.toString() ?? '1')

  const isEdit = !!category
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()
  const isPending = createMutation.isPending || updateMutation.isPending

  const handleOpen = (v: boolean) => {
    setOpen(v)
    if (v) {
      setNameZh(category?.nameZh ?? '')
      setNameEn(category?.nameEn ?? '')
      setSortOrder(category?.sortOrder?.toString() ?? '1')
    }
  }

  const handleSave = () => {
    const order = parseInt(sortOrder, 10)
    if (!nameZh.trim()) { toast.error('分类名称不能为空'); return }
    if (!order || order < 1) { toast.error('排序值必须为正整数'); return }

    const payload = {
      nameZh: nameZh.trim(),
      nameEn: nameEn.trim() || null,
      sortOrder: order,
    }

    if (isEdit) {
      updateMutation.mutate(
        { id: category.id, ...payload },
        {
          onSuccess: () => { toast.success('分类已更新'); setOpen(false) },
          onError: (e: Error) => toast.error(e.message || '操作失败'),
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success('分类已创建')
          setOpen(false)
          setNameZh(''); setNameEn(''); setSortOrder('1')
        },
        onError: (e: Error) => toast.error(e.message || '操作失败'),
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Pencil className="w-4 h-4" />
          </Button>
        ) : (
          <Button className="bg-primary hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" />新增分类
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? '编辑分类' : '新增分类'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>分类名称（中文）*</Label>
            <Input
              value={nameZh}
              onChange={(e) => setNameZh(e.target.value)}
              placeholder="如：意式基石系列"
              className="bg-background border-border"
            />
          </div>
          <div className="space-y-2">
            <Label>分类名称（英文）</Label>
            <Input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="如：Espresso Essentials"
              className="bg-background border-border"
            />
          </div>
          <div className="space-y-2">
            <Label>排序值 *</Label>
            <Input
              type="number"
              min={1}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="1"
              className="bg-background border-border"
            />
            <p className="text-[11px] text-muted-foreground">数值越小排序越靠前</p>
          </div>
          <Button
            onClick={handleSave}
            disabled={!nameZh.trim() || isPending}
            className="w-full bg-primary hover:bg-primary/90"
          >
            {isPending ? '保存中...' : '保存'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Confirm ────────────────────────────────────────────────────────────

function DeleteCategoryButton({ category }: { category: Category }) {
  const deleteMutation = useDeleteCategory()

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle>删除分类</AlertDialogTitle>
          <AlertDialogDescription>
            确认删除「{category.nameZh}」？若该分类下仍有关联产品，后端将拒绝此操作。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive hover:bg-destructive/90"
            onClick={() =>
              deleteMutation.mutate(category.id, {
                onError: (e: Error) => {
                  if (isApiError(e) && e.code === ERROR_CODES.CATEGORY_HAS_PRODUCTS) {
                    toast.error('分类下仍有产品，请先迁移或下架')
                  } else {
                    toast.error(e.message || '删除失败')
                  }
                },
              })
            }
          >
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// ── Main Panel ────────────────────────────────────────────────────────────────

export function CategoryPanel() {
  const { data: categories = [], isLoading } = useCategories()

  return (
    <div className="h-full flex flex-col gap-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Tags className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">产品分类</h2>
          <span className="text-xs text-muted-foreground">共 {categories.length} 个分类</span>
        </div>
        <CategoryDialog />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden flex-1 overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-16 text-center">排序</TableHead>
              <TableHead>中文名称</TableHead>
              <TableHead>英文名称</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  加载中...
                </TableCell>
              </TableRow>
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  暂无分类，点击「新增分类」创建
                </TableCell>
              </TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat.id} className="border-border">
                  <TableCell className="text-center font-mono text-muted-foreground">
                    {cat.sortOrder}
                  </TableCell>
                  <TableCell className="font-medium">{cat.nameZh}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {cat.nameEn || <span className="text-muted-foreground/40">—</span>}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <CategoryDialog category={cat} />
                      <DeleteCategoryButton category={cat} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
