import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Package, Layers, Tags, Check, AlertTriangle, Pencil, Trash2, RefreshCw, PenLine, ArrowLeft } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useProducts, useCreateProduct, useUpdateProduct,
  useMaterials, useCreateMaterial, useUpdateMaterial, useDeleteMaterial,
  type Product, type Material,
} from "@/hooks/use-supply-sku";
import {
  useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory,
  type Category,
} from "@/hooks/use-supply-categories";
import { ERROR_CODES, isApiError } from "@/lib/request";

// Backend stores Chinese values; these maps normalize legacy English keys to Chinese for display
const MAIN_CATEGORY_LABELS: Record<string, string> = {
  bean: "食材",
  dairy: "食材",
  syrup: "食材",
  food: "食材",
  package: "包材",
  packaging: "包材",
  other: "其他",
  "食材": "食材",
  "包材": "包材",
};

const SUB_CATEGORY_LABELS: Record<string, string> = {
  espresso: "咖啡豆",
  bean: "咖啡豆",
  milk: "乳制品",
  cream: "乳制品",
  caramel: "糖浆",
  syrup: "糖浆",
  cup: "杯具",
  straw: "打包物",
  packaging: "打包物",
  other: "其他",
  "咖啡豆": "咖啡豆",
  "乳制品": "乳制品",
  "糖浆": "糖浆",
  "杯具": "杯具",
  "打包物": "打包物",
};

function toMainLabel(mainCategory: string): string {
  return MAIN_CATEGORY_LABELS[mainCategory] ?? mainCategory;
}

function toSubLabel(subCategory: string): string {
  return SUB_CATEGORY_LABELS[subCategory] ?? subCategory;
}

// Two-level category mapping (UI labels, used in dialog selects)
const CATEGORY_TREE: Record<string, string[]> = {
  "食材": ["咖啡豆", "乳制品", "糖浆", "其他"],
  "包材": ["杯具", "打包物", "其他"],
};

const MAIN_CATEGORIES = Object.keys(CATEGORY_TREE);

const getSortWeight = (mainCategory: string, subCategory: string): number => {
  const main = toMainLabel(mainCategory);
  const sub = toSubLabel(subCategory);
  if (main === "食材") return 1;
  if (main === "包材" && sub === "杯具") return 2;
  if (main === "包材" && sub === "打包物") return 3;
  return 4;
};

export default function SupplySKU() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("products");
  const [productSearch, setProductSearch] = useState("");
  const [materialSearch, setMaterialSearch] = useState("");

  const { data: products = [] } = useProducts();
  const { data: materials = [] } = useMaterials();
  const deleteMaterialMutation = useDeleteMaterial();

  const filteredProducts = useMemo(
    () => products.filter((p) => (p.name ?? '').toLowerCase().includes(productSearch.toLowerCase())),
    [products, productSearch]
  );

  const { groupedMaterials, mainSpans } = useMemo(() => {
    const sorted = [...materials]
      .filter((m) => (m.name ?? '').toLowerCase().includes(materialSearch.toLowerCase()))
      .sort((a, b) => {
        const wa = getSortWeight(a.mainCategory, a.subCategory);
        const wb = getSortWeight(b.mainCategory, b.subCategory);
        if (wa !== wb) return wa - wb;
        const aSubLabel = toSubLabel(a.subCategory);
        const bSubLabel = toSubLabel(b.subCategory);
        if (aSubLabel !== bSubLabel) return (aSubLabel ?? '').localeCompare(bSubLabel ?? '');
        return a.name.localeCompare(b.name);
      });

    // Group materials by mainLabel → subLabel (preserving sort order)
    const grouped: { main: string; sub: string; items: Material[] }[] = [];
    for (const m of sorted) {
      const mainLabel = toMainLabel(m.mainCategory);
      const subLabel = toSubLabel(m.subCategory);
      const last = grouped[grouped.length - 1];
      if (last && last.main === mainLabel && last.sub === subLabel) {
        last.items.push(m);
      } else {
        grouped.push({ main: mainLabel, sub: subLabel, items: [m] });
      }
    }

    // Pre-compute mainCategory spans
    const spans: Record<string, number> = {};
    for (const g of grouped) {
      spans[g.main] = (spans[g.main] || 0) + g.items.length;
    }

    return { groupedMaterials: grouped, mainSpans: spans };
  }, [materials, materialSearch]);

  // Track which main categories have been rendered
  const mainRendered = new Set<string>();

  return (
    <div className="h-full space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Package className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">SKU 主数据</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="products" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Package className="w-4 h-4 mr-2" />
            产品管理
          </TabsTrigger>
          <TabsTrigger value="materials" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Layers className="w-4 h-4 mr-2" />
            原物料管理
          </TabsTrigger>
          <TabsTrigger value="categories" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Tags className="w-4 h-4 mr-2" />
            产品分类
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Products */}
        <TabsContent value="products" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索产品..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="pl-9 bg-card border-border"
              />
            </div>
            <ProductDialog />
          </div>

          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-16">图片</TableHead>
                  <TableHead>产品名称</TableHead>
                  <TableHead>分类</TableHead>
                  <TableHead className="text-right">售价</TableHead>
                  <TableHead className="text-center">状态</TableHead>
                  <TableHead className="text-center">配方状态</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      暂无产品数据
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product) => (
                    <TableRow key={product.id} className="border-border">
                      <TableCell>
                        <div className="w-10 h-10 rounded bg-muted flex items-center justify-center overflow-hidden">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {product.categoryName ?? <span className="text-muted-foreground/40">—</span>}
                      </TableCell>
                      <TableCell className="text-right font-mono">¥{(product.price ?? 0).toFixed(2)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={product.isActive ? "default" : "secondary"} className={product.isActive ? "bg-success text-success-foreground" : ""}>
                          {product.isActive ? "上架" : "下架"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {product.bomConfigured ? (
                          <Badge className="bg-success/20 text-success border-success/30">
                            <Check className="w-3 h-3 mr-1" />
                            已配置
                          </Badge>
                        ) : (
                          <Badge
                            variant="destructive"
                            className="bg-destructive/20 text-destructive border-destructive/30 cursor-pointer hover:bg-destructive/40 transition-colors"
                            onClick={() => navigate(`/supply/bom?productId=${product.id}`)}
                          >
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            未配置
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <ProductDialog product={product} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 2: Materials — weight-sorted, sticky header, vertical scroll */}
        <TabsContent value="materials" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索原物料..."
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                className="pl-9 bg-card border-border"
              />
            </div>
            <MaterialDialog />
          </div>

          <div className="rounded-lg border border-border bg-card overflow-x-auto max-h-[calc(100vh-250px)] overflow-y-auto relative">
            <table className="w-full caption-bottom text-sm table-fixed min-w-[920px]">
              <thead className="sticky top-0 z-10 bg-card border-b border-border">
                 <tr className="border-border">
                  <th className="h-11 px-3 text-left align-middle font-medium text-muted-foreground w-[9%]">一级分类</th>
                  <th className="h-11 px-3 text-left align-middle font-medium text-muted-foreground w-[9%]">二级分类</th>
                  <th className="h-11 px-3 text-left align-middle font-medium text-muted-foreground w-[14%]">物料名称</th>
                  <th className="h-11 px-3 text-center align-middle font-medium text-muted-foreground w-[7%]">采购规格</th>
                  <th className="h-11 px-3 text-center align-middle font-medium text-muted-foreground w-[7%]">消耗规格</th>
                  <th className="h-11 px-3 text-center align-middle font-medium text-muted-foreground w-[15%]">换算率</th>
                  <th className="h-11 px-3 text-center align-middle font-medium text-muted-foreground w-[7%]">供货模式</th>
                  <th className="h-11 px-3 text-left align-middle font-medium text-muted-foreground w-[9%]">供应商</th>
                  <th className="h-11 px-3 text-right align-middle font-medium text-muted-foreground w-[13%]">
                    <span title="统配物料由入库加权计算；直供物料手动定义">单价（消耗单位）</span>
                    <span className="block text-[10px] text-muted-foreground/60 font-normal">（统配只读 / 直供可编辑）</span>
                  </th>
                  <th className="h-11 px-3 align-middle font-medium text-muted-foreground w-[10%]">操作</th>
                </tr>
              </thead>
              <tbody>
                {groupedMaterials.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-muted-foreground py-8">
                      暂无物料数据
                    </td>
                  </tr>
                ) : (
                  groupedMaterials.map((group) => {
                    const showMain = !mainRendered.has(group.main);
                    if (showMain) mainRendered.add(group.main);

                    return group.items.map((material, idx) => {
                      const isDirect = material.supplyMode === "direct" || material.supplyMode === "直供";
                      const supplyLabel = isDirect ? "直供" : "统配";
                      return (
                      <tr key={material.id} className="border-b border-border transition-colors hover:bg-muted/50">
                        {/* Main category rowSpan */}
                        {showMain && idx === 0 && (
                          <td
                            rowSpan={mainSpans[group.main]}
                            className="px-3 py-2 align-top font-semibold text-primary border-r border-border bg-primary/5"
                          >
                            {group.main}
                          </td>
                        )}
                        {/* Sub category rowSpan */}
                        {idx === 0 && (
                          <td
                            rowSpan={group.items.length}
                            className="px-3 py-2 align-top text-muted-foreground border-r border-border"
                          >
                            {group.sub}
                          </td>
                        )}
                        <td className="px-3 py-2 font-medium">{material.name}</td>
                        <td className="px-3 py-2 text-center text-muted-foreground">{material.unitPurchase}</td>
                        <td className="px-3 py-2 text-center text-muted-foreground">{material.unitUsage}</td>
                        <td className="px-3 py-2 text-center">
                          <div
                            className="flex items-center justify-center gap-1 min-w-0"
                            title={`1${material.unitPurchase}=${material.conversionRate}${material.unitUsage}`}
                          >
                            <span className="font-mono text-primary font-semibold shrink-0">{material.conversionRate}</span>
                            <span className="text-xs text-muted-foreground truncate">
                              (1{material.unitPurchase}={material.conversionRate}{material.unitUsage})
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Badge variant={isDirect ? 'secondary' : 'outline'} className="text-[10px]">
                            {supplyLabel}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-sm text-muted-foreground truncate">
                          {material.supplier || <span className="text-muted-foreground/40">—</span>}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-flex items-center gap-1">
                                  ¥{(material.cost ?? 0).toFixed(2)}/{material.unitUsage}
                                  {isDirect ? (
                                    <PenLine className="w-3 h-3 text-warning inline-block" />
                                  ) : (
                                    <RefreshCw className="w-3 h-3 text-primary inline-block" />
                                  )}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                {isDirect ? '人工定义采购单价' : '由入库记录加权计算'}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1">
                            <MaterialDialog material={material} />
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  disabled={deleteMaterialMutation.isPending}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-card border-border">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>删除原物料</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    确认删除「{material.name}」？若该物料已被 BOM 引用，后端将拒绝此操作。
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive hover:bg-destructive/90"
                                    onClick={() => deleteMaterialMutation.mutate(material.id, {
                                      onError: (e: Error) => toast.error(e.message || "删除失败"),
                                    })}
                                  >
                                    删除
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </td>
                      </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* Tab 3: Product Categories */}
        <TabsContent value="categories" className="space-y-4">
          <CategoryTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Product Dialog ────────────────────────────────────────────────────────────

function ProductDialog({ product }: { product?: Product }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(product?.name || "");
  const [price, setPrice] = useState(product?.price?.toString() || "0");
  // 上架前提：BOM 必须已配置（新建产品默认下架，确保流程：先建产品 → 配 BOM → 再上架）
  const bomConfigured = product?.bomConfigured ?? false;
  const [isActive, setIsActive] = useState(product?.isActive ?? false);
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || "");
  const [categoryId, setCategoryId] = useState(product?.categoryId || "");
  const [descZh, setDescZh] = useState(product?.descZh || "");
  const [descEn, setDescEn] = useState(product?.descEn || "");
  const [tagZh, setTagZh] = useState(product?.tagZh || "");
  const [tagEn, setTagEn] = useState(product?.tagEn || "");
  const [specZh, setSpecZh] = useState(product?.specZh || "");
  const [specEn, setSpecEn] = useState(product?.specEn || "");

  const { data: categories = [] } = useCategories();
  const isEdit = !!product;
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSave = () => {
    const payload = {
      name: name.trim(),
      price: parseFloat(price) || 0,
      isActive,
      imageUrl: imageUrl.trim() || null,
      categoryId: categoryId || null,
      descZh: descZh.trim() || null,
      descEn: descEn.trim() || null,
      tagZh: tagZh.trim() || null,
      tagEn: tagEn.trim() || null,
      specZh: specZh.trim() || null,
      specEn: specEn.trim() || null,
    };
    const onError = (err: Error) => {
      if (isApiError(err) && err.code === ERROR_CODES.PRODUCT_BOM_REQUIRED) {
        toast.error("上架前请先配置物料 BOM", {
          action: product ? {
            label: "去配置",
            onClick: () => navigate(`/supply/bom?productId=${product.id}`),
          } : undefined,
        });
        return;
      }
      toast.error(err.message || "操作失败");
    };

    if (isEdit) {
      updateMutation.mutate(
        { id: product.id, ...payload },
        {
          onSuccess: () => { toast.success("产品已更新"); setOpen(false); },
          onError,
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success("产品已添加");
          setOpen(false);
          setName(""); setPrice("0"); setIsActive(false); setImageUrl(""); setCategoryId(""); setDescZh(""); setDescEn(""); setTagZh(""); setTagEn(""); setSpecZh(""); setSpecEn("");
        },
        onError,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="w-4 h-4" /></Button>
        ) : (
          <Button className="bg-primary hover:bg-primary/90"><Plus className="w-4 h-4 mr-2" />新增产品</Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-card border-border flex flex-col max-h-[85vh]">
        <DialogHeader><DialogTitle>{isEdit ? "编辑产品" : "新增产品"}</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-4 overflow-y-auto pr-1">
          <div className="space-y-2">
            <Label>产品名称 *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：拿铁" className="bg-background border-border" />
          </div>
          <div className="space-y-2">
            <Label>分类</Label>
            <Select value={categoryId || "__none__"} onValueChange={(v) => setCategoryId(v === "__none__" ? "" : v)}>
              <SelectTrigger className="bg-background border-border"><SelectValue placeholder="请选择分类（可选）" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— 不设置 —</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.nameZh}{c.nameEn ? ` (${c.nameEn})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>售价 *</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className="bg-background border-border" />
          </div>
          <div className="space-y-2">
            <Label>图片链接</Label>
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." className="bg-background border-border" />
          </div>
          <div className="space-y-2">
            <Label>中文介绍</Label>
            <Textarea value={descZh} onChange={(e) => setDescZh(e.target.value)} placeholder="产品中文描述（可选）" className="bg-background border-border resize-none" rows={2} />
          </div>
          <div className="space-y-2">
            <Label>英文介绍</Label>
            <Textarea value={descEn} onChange={(e) => setDescEn(e.target.value)} placeholder="Product description in English (optional)" className="bg-background border-border resize-none" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>中文标签</Label>
              <Input value={tagZh} onChange={(e) => setTagZh(e.target.value)} placeholder="如：招牌" className="bg-background border-border" />
            </div>
            <div className="space-y-2">
              <Label>英文标签</Label>
              <Input value={tagEn} onChange={(e) => setTagEn(e.target.value)} placeholder="e.g. Signature" className="bg-background border-border" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>中文规格说明</Label>
            <Textarea value={specZh} onChange={(e) => setSpecZh(e.target.value)} placeholder="如：中杯 / 大杯（可选）" className="bg-background border-border resize-none" rows={2} />
          </div>
          <div className="space-y-2">
            <Label>英文规格说明</Label>
            <Textarea value={specEn} onChange={(e) => setSpecEn(e.target.value)} placeholder="e.g. Medium / Large (optional)" className="bg-background border-border resize-none" rows={2} />
          </div>
          <div className="space-y-2">
            <Label>状态</Label>
            <Select
              value={isActive ? "active" : "inactive"}
              onValueChange={(v) => {
                if (v === "active" && isEdit && !bomConfigured) {
                  toast.error("上架前请先配置物料 BOM", {
                    action: {
                      label: "去配置",
                      onClick: () => navigate(`/supply/bom?productId=${product!.id}`),
                    },
                  });
                  return;
                }
                setIsActive(v === "active");
              }}
            >
              <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active" disabled={isEdit && !bomConfigured}>
                  上架{isEdit && !bomConfigured ? "（需先配置 BOM）" : ""}
                </SelectItem>
                <SelectItem value="inactive">下架</SelectItem>
              </SelectContent>
            </Select>
            {!isEdit && (
              <p className="text-[11px] text-muted-foreground/70">新建产品默认下架，请配置物料 BOM 后再上架</p>
            )}
          </div>
          <Button onClick={handleSave} disabled={!name.trim() || isPending} className="w-full bg-primary hover:bg-primary/90">
            {isPending ? "保存中..." : "保存"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Material Dialog ───────────────────────────────────────────────────────────

const SUB_TO_CATEGORY: Record<string, string> = {
  "咖啡豆": "bean",
  "乳制品": "milk",
  "糖浆": "syrup",
};

function mapToCategory(mainLabel: string, subLabel: string): string {
  if (mainLabel === "包材") return "packaging";
  return SUB_TO_CATEGORY[subLabel] ?? "other";
}

const SUPPLY_MODE_LABEL: Record<string, string> = {
  hq: "统配",
  direct: "直供",
  统配: "统配",
  直供: "直供",
};

function toSupplyModeLabel(raw: string): string {
  return SUPPLY_MODE_LABEL[raw] ?? raw;
}

function MaterialDialog({ material }: { material?: Material }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(material?.name || "");
  // Convert backend English category to Chinese UI label
  const [mainCategory, setMainCategory] = useState(toMainLabel(material?.mainCategory || "") || "食材");
  const [subCategory, setSubCategory] = useState(toSubLabel(material?.subCategory || "") || "咖啡豆");
  const [unitPurchase, setUnitPurchase] = useState(material?.unitPurchase || "箱");
  const [unitUsage, setUnitUsage] = useState(material?.unitUsage || "g");
  const [conversionRate, setConversionRate] = useState(material?.conversionRate?.toString() || "1");
  const [supplyMode, setSupplyMode] = useState(toSupplyModeLabel(material?.supplyMode || "") || "统配");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [fullCapacity, setFullCapacity] = useState(material?.fullCapacity?.toString() || "");
  const [defaultRestockPct, setDefaultRestockPct] = useState(material?.defaultRestockPct?.toString() || "");
  const [defaultShutdownPct, setDefaultShutdownPct] = useState(material?.defaultShutdownPct?.toString() || "");
  const [supplier, setSupplier] = useState(material?.supplier || "");

  const isEdit = !!material;
  const isDirect = supplyMode === "直供";
  const rate = parseFloat(conversionRate) || 0;

  const createMutation = useCreateMaterial();
  const updateMutation = useUpdateMaterial();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const initPurchasePrice = () => {
    if (isEdit && toSupplyModeLabel(material?.supplyMode ?? "") === "直供" && material!.cost > 0) {
      setPurchasePrice(((material!.cost ?? 0) * (material!.conversionRate || 1)).toFixed(2));
    } else {
      setPurchasePrice("");
    }
  };

  const computedConsumptionPrice = (() => {
    const pp = parseFloat(purchasePrice);
    if (!pp || !rate || rate <= 0) return null;
    return pp / rate;
  })();

  const subOptions = CATEGORY_TREE[mainCategory] || ["其他"];

  const handleMainChange = (val: string) => {
    setMainCategory(val);
    const subs = CATEGORY_TREE[val] || ["其他"];
    setSubCategory(subs[0]);
  };

  const handleSave = () => {
    const rateVal = parseFloat(conversionRate);
    if (!rateVal || rateVal <= 0) { toast.error("换算率必须大于0"); return; }

    const supplyModeEng = supplyMode === "直供" ? "direct" : "hq";

    const payload: Parameters<typeof createMutation.mutate>[0] = {
      name: name.trim(),
      mainCategory,
      subCategory,
      category: mapToCategory(mainCategory, subCategory),
      unitPurchase: unitPurchase.trim(),
      unitUsage: unitUsage.trim(),
      conversionRate: rateVal,
      supplyMode: supplyModeEng,
      supplier: isDirect ? (supplier.trim() || undefined) : undefined,
    };

    if (isDirect) {
      const pp = parseFloat(purchasePrice);
      if (!pp || pp <= 0) { toast.error("直供物料需填写采购单价"); return; }
      payload.purchasePrice = pp;
    }

    const fc = parseFloat(fullCapacity);
    if (!isNaN(fc) && fullCapacity !== "") payload.fullCapacity = fc;

    const rp = parseFloat(defaultRestockPct);
    const sp = parseFloat(defaultShutdownPct);
    if (!isNaN(rp) && defaultRestockPct !== "") payload.defaultRestockPct = rp;
    if (!isNaN(sp) && defaultShutdownPct !== "") payload.defaultShutdownPct = sp;

    const onSuccess = () => {
      toast.success(isEdit ? "物料已更新" : "物料已添加");
      setOpen(false);
      if (!isEdit) {
        setName(""); setMainCategory("食材"); setSubCategory("咖啡豆");
        setUnitPurchase("箱"); setUnitUsage("g"); setConversionRate("1");
        setSupplyMode("统配"); setPurchasePrice(""); setFullCapacity("");
        setDefaultRestockPct(""); setDefaultShutdownPct(""); setSupplier("");
      }
    };
    const onError = (err: Error) => toast.error(err.message || "操作失败");

    if (isEdit) {
      updateMutation.mutate({ id: material.id, ...payload }, { onSuccess, onError });
    } else {
      createMutation.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v) initPurchasePrice(); }}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="w-4 h-4" /></Button>
        ) : (
          <Button className="bg-primary hover:bg-primary/90"><Plus className="w-4 h-4 mr-2" />新增物料</Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-lg">
        <DialogHeader><DialogTitle>{isEdit ? "编辑物料" : "新增物料"}</DialogTitle></DialogHeader>
        <div className="space-y-5 pt-4 overflow-y-auto max-h-[70vh] pr-1">
          {/* Section: 分类信息 */}
          <div className="space-y-3 p-3 rounded-lg border border-border bg-secondary/10">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">分类信息</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">一级分类 *</Label>
                <Select value={mainCategory} onValueChange={handleMainChange}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MAIN_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">二级分类 *</Label>
                <Select value={subCategory} onValueChange={setSubCategory}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {subOptions.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Section: 基础信息 */}
          <div className="space-y-3 p-3 rounded-lg border border-border bg-secondary/10">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">基础信息</p>
            <div className="space-y-2">
              <Label className="text-xs">物料名称 *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：厚椰乳" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">供货模式 *</Label>
              <Select value={supplyMode} onValueChange={setSupplyMode}>
                <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="统配">统配 — 进KAKAGO仓</SelectItem>
                  <SelectItem value="直供">直供 — 不进仓</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {isDirect && (
              <div className="space-y-1.5">
                <Label className="text-xs">供应商</Label>
                <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="如：xxx供应商" className="bg-background border-border" />
              </div>
            )}
          </div>

          {/* Section: 规格换算 */}
          <div className="space-y-3 p-3 rounded-lg border border-border bg-secondary/10">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">规格换算</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">采购规格</Label>
                <Input value={unitPurchase} onChange={(e) => setUnitPurchase(e.target.value)} className="bg-background border-border" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">消耗规格</Label>
                <Input value={unitUsage} onChange={(e) => setUnitUsage(e.target.value)} className="bg-background border-border" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">换算率</Label>
                <Input type="number" value={conversionRate} onChange={(e) => setConversionRate(e.target.value)} className="bg-background border-border" />
              </div>
            </div>
            {rate > 0 && (
              <p className="text-xs text-primary font-mono">
                1 {unitPurchase} = {conversionRate} {unitUsage}
              </p>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">满载容量（{unitUsage}）</Label>
              <Input
                type="number"
                value={fullCapacity}
                onChange={(e) => setFullCapacity(e.target.value)}
                placeholder={`请按消耗单位填写，如 24000 ${unitUsage || "ml"}`}
                className="bg-background border-border"
              />
              <p className="text-[11px] text-muted-foreground/70">
                以<span className="text-primary">消耗单位</span>计（非采购单位），如 24000 ml = 24 L。门店策略配置的满载基准值，留空表示不设置。
              </p>
            </div>
          </div>

          {/* Section: 采购单价 */}
          <div className="space-y-3 p-3 rounded-lg border border-border bg-secondary/10">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">采购单价</p>
            {isDirect ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs">采购单价（¥/{unitPurchase}）*</Label>
                  <Input
                    type="number"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    placeholder="请输入采购单价"
                    className="bg-background border-border"
                  />
                </div>
                {computedConsumptionPrice !== null && (
                  <p className="text-[11px] text-muted-foreground/70">
                    折合消耗单价：<span className="font-mono text-primary">¥{computedConsumptionPrice.toFixed(4)}/{unitUsage}</span>
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground/70 italic">⚠️ 修改单价仅对之后新建的单据生效，不影响历史单据</p>
              </>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs">单位成本</Label>
                <Input
                  value={isEdit ? `¥${(material?.cost ?? 0).toFixed(2)}/${material?.unitUsage || unitUsage}` : '¥0.00'}
                  disabled
                  className="bg-muted border-border text-muted-foreground cursor-not-allowed"
                />
                <p className="text-[11px] text-muted-foreground/70 italic">🔄 单价由「总部库存管理 → 采购入库」自动加权核算</p>
              </div>
            )}
          </div>

          {/* Section: 默认阈值 */}
          <div className="space-y-3 p-3 rounded-lg border border-border bg-secondary/10">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">默认阈值</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">默认备货线 (%)</Label>
                <Input
                  type="number"
                  value={defaultRestockPct}
                  onChange={(e) => setDefaultRestockPct(e.target.value)}
                  placeholder="如：60"
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">默认熔断线 (%)</Label>
                <Input
                  type="number"
                  value={defaultShutdownPct}
                  onChange={(e) => setDefaultShutdownPct(e.target.value)}
                  placeholder="如：20"
                  className="bg-background border-border"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground/70">新门店首次配置策略时将以此为默认值，留空表示不设默认</p>
          </div>

          <Button onClick={handleSave} disabled={!name.trim() || isPending} className="w-full bg-primary hover:bg-primary/90">
            {isPending ? "保存中..." : "保存"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Category Tab ──────────────────────────────────────────────────────────────

function CategoryDialog({ category }: { category?: Category }) {
  const [open, setOpen] = useState(false);
  const [nameZh, setNameZh] = useState(category?.nameZh ?? "");
  const [nameEn, setNameEn] = useState(category?.nameEn ?? "");
  const [sortOrder, setSortOrder] = useState(category?.sortOrder?.toString() ?? "1");

  const isEdit = !!category;
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleOpen = (v: boolean) => {
    setOpen(v);
    if (v) {
      setNameZh(category?.nameZh ?? "");
      setNameEn(category?.nameEn ?? "");
      setSortOrder(category?.sortOrder?.toString() ?? "1");
    }
  };

  const handleSave = () => {
    const order = parseInt(sortOrder, 10);
    if (!nameZh.trim()) { toast.error("分类名称不能为空"); return; }
    if (!order || order < 1) { toast.error("排序值必须为正整数"); return; }
    const payload = { nameZh: nameZh.trim(), nameEn: nameEn.trim() || null, sortOrder: order };
    if (isEdit) {
      updateMutation.mutate({ id: category.id, ...payload }, {
        onSuccess: () => { toast.success("分类已更新"); setOpen(false); },
        onError: (e: Error) => toast.error(e.message || "操作失败"),
      });
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success("分类已创建");
          setOpen(false);
          setNameZh(""); setNameEn(""); setSortOrder("1");
        },
        onError: (e: Error) => toast.error(e.message || "操作失败"),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="w-4 h-4" /></Button>
        ) : (
          <Button className="bg-primary hover:bg-primary/90"><Plus className="w-4 h-4 mr-2" />新增分类</Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-sm">
        <DialogHeader><DialogTitle>{isEdit ? "编辑分类" : "新增分类"}</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>分类名称（中文）*</Label>
            <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} placeholder="如：意式基石系列" className="bg-background border-border" />
          </div>
          <div className="space-y-2">
            <Label>分类名称（英文）</Label>
            <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="如：Espresso Essentials" className="bg-background border-border" />
          </div>
          <div className="space-y-2">
            <Label>排序值 *</Label>
            <Input type="number" min={1} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} placeholder="1" className="bg-background border-border" />
            <p className="text-[11px] text-muted-foreground">数值越小排序越靠前</p>
          </div>
          <Button onClick={handleSave} disabled={!nameZh.trim() || isPending} className="w-full bg-primary hover:bg-primary/90">
            {isPending ? "保存中..." : "保存"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteCategoryButton({ category }: { category: Category }) {
  const deleteMutation = useDeleteCategory();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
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
            onClick={() => deleteMutation.mutate(category.id, {
              onError: (e: Error) => {
                if (isApiError(e) && e.code === ERROR_CODES.CATEGORY_HAS_PRODUCTS) {
                  toast.error("分类下仍有产品，请先迁移或下架");
                } else {
                  toast.error(e.message || "删除失败");
                }
              },
            })}
          >
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CategoryTab() {
  const { data: categories = [], isLoading } = useCategories();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">共 {categories.length} 个分类</span>
        <CategoryDialog />
      </div>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-20 text-center">排序</TableHead>
              <TableHead>中文名称</TableHead>
              <TableHead>英文名称</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">加载中...</TableCell></TableRow>
            ) : categories.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">暂无分类，点击「新增分类」创建</TableCell></TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat.id} className="border-border">
                  <TableCell className="text-center font-mono text-muted-foreground">{cat.sortOrder}</TableCell>
                  <TableCell className="font-medium">{cat.nameZh}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{cat.nameEn || <span className="text-muted-foreground/40">—</span>}</TableCell>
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
  );
}
