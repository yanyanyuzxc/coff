import { useState, useEffect, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Plus, Save, Trash2, Coffee, Package, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useProducts, useMaterials, type Material } from "@/hooks/use-supply-sku";
import { useProductBom, useAddBomItems, useUpdateBomItem, useDeleteBomItem } from "@/hooks/use-supply-bom";

/**
 * BOM 准入规则：只有食材类 + 包材·杯具 可以进入配方
 * 打包物严禁出现在配方选择列表中
 */
const isBomEligible = (m: Material): boolean => {
  // Backend returns English category keys (food/package, bean/dairy/syrup/cup/packaging…)
  const mainEng = m.mainCategory;
  const subEng = m.subCategory;
  // Food-category materials are all eligible
  if (["food", "bean", "dairy", "syrup", "食材"].includes(mainEng)) return true;
  // Packaging: only cups are eligible; bags/straws are handled by backend packing logic
  if (["package", "包材"].includes(mainEng) && ["cup", "杯具"].includes(subEng)) return true;
  return false;
};

export default function SupplyBOM() {
  const [searchParams] = useSearchParams();
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    searchParams.get("productId")
  );
  const [newRecipes, setNewRecipes] = useState<{ materialId: string; quantity: number }[]>([]);

  const { data: products = [] } = useProducts();
  const { data: allMaterials = [] } = useMaterials();

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const bomMaterials = useMemo(() => allMaterials.filter(isBomEligible), [allMaterials]);
  const materialMap = useMemo(
    () => new Map(allMaterials.map((m) => [m.id, m])),
    [allMaterials]
  );

  const { data: bom, isLoading: bomLoading } = useProductBom(selectedProductId);
  const bomItems = bom?.items ?? [];

  const addItemsMutation = useAddBomItems(selectedProductId);
  const updateItemMutation = useUpdateBomItem(selectedProductId);
  const deleteItemMutation = useDeleteBomItem(selectedProductId);

  useEffect(() => {
    if (activeProducts.length > 0 && !selectedProductId) {
      setSelectedProductId(activeProducts[0].id);
    }
  }, [activeProducts]); // intentionally omit selectedProductId: only auto-select when list first loads

  useEffect(() => { setNewRecipes([]); }, [selectedProductId]);

  const selectedProduct = activeProducts.find((p) => p.id === selectedProductId);

  const availableMaterials = useMemo(() => {
    const usedIds = new Set([
      ...bomItems.map((item) => item.materialId),
      ...newRecipes.map((nr) => nr.materialId),
    ]);
    return bomMaterials.filter((m) => !usedIds.has(m.id));
  }, [bomMaterials, bomItems, newRecipes]);

  const handleAddRecipeRow = () => {
    if (availableMaterials.length === 0) { toast.error("所有可用原料已添加"); return; }
    setNewRecipes([...newRecipes, { materialId: "", quantity: 0 }]);
  };

  const updateNewRecipe = (index: number, field: "materialId" | "quantity", value: string | number) => {
    const updated = [...newRecipes];
    if (field === "materialId") updated[index].materialId = value as string;
    else updated[index].quantity = value as number;
    setNewRecipes(updated);
  };

  const removeNewRecipe = (index: number) => setNewRecipes(newRecipes.filter((_, i) => i !== index));

  const handleSave = () => {
    const validRecipes = newRecipes.filter((r) => r.materialId && r.quantity > 0);
    if (validRecipes.length === 0) { toast.error("请选择原料并输入消耗量"); return; }
    addItemsMutation.mutate(
      validRecipes.map((r) => ({ materialId: r.materialId, usageQuantity: r.quantity })),
      {
        onSuccess: () => { setNewRecipes([]); toast.success("配方已保存"); },
        onError: () => toast.error("保存失败"),
      }
    );
  };

  return (
    <div className="h-full space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Coffee className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">BOM 配方配置</h1>
      </div>
      <div className="flex-1 flex gap-4 min-h-0">
      {/* Left: Product List */}
      <Card className="w-64 shrink-0 bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-foreground flex items-center gap-2">
            <Coffee className="w-4 h-4 text-primary" />
            上架产品
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-220px)] min-h-[240px]">
            <div className="px-2 pb-2 space-y-1">
              {activeProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground px-3 py-4 text-center">暂无上架产品</p>
              ) : (
                activeProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => setSelectedProductId(product.id)}
                    className={cn(
                      "w-full text-left px-3 py-2.5 rounded-md transition-all duration-200 text-sm font-medium",
                      selectedProductId === product.id
                        ? "bg-primary/20 text-primary border border-primary/50"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
                    )}
                  >
                    {product.name}
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Right: Recipe Details */}
      <Card className="flex-1 bg-card border-border">
        <CardHeader className="border-b border-border">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl text-foreground flex items-center gap-3">
              {selectedProduct ? (
                <>
                  <Package className="w-5 h-5 text-primary" />
                  {selectedProduct.name}
                  <span className="text-xs text-muted-foreground font-mono">¥{selectedProduct.price.toFixed(2)}</span>
                </>
              ) : "请选择产品"}
            </CardTitle>
            {bom && bom.totalCostPerCup > 0 && (
              <div className="text-right">
                <p className="text-xs text-muted-foreground">单杯物料成本</p>
                <p className="text-lg font-mono font-bold text-primary">¥{bom.totalCostPerCup.toFixed(2)}</p>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {!selectedProduct ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              从左侧选择一个产品以配置配方
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  原料消耗配方
                </h3>
                <p className="text-xs text-muted-foreground">
                  仅食材 + 杯具类物料可选 · 打包物已自动排除
                </p>
              </div>

              <div className="grid grid-cols-[1fr_120px_80px_48px] gap-3 px-3 py-2 bg-secondary/30 rounded-md">
                <span className="text-xs text-muted-foreground font-medium">原料名称</span>
                <span className="text-xs text-muted-foreground font-medium text-center">消耗量</span>
                <span className="text-xs text-muted-foreground font-medium text-center">单位</span>
                <span className="text-xs text-muted-foreground font-medium"></span>
              </div>

              <ScrollArea className="h-[calc(100vh-480px)] min-h-[240px]">
                <div className="space-y-2">
                  {bomLoading ? (
                    <p className="text-sm text-muted-foreground text-center py-4">加载中...</p>
                  ) : bomItems.length === 0 && newRecipes.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">该产品尚未配置配方</p>
                  ) : (
                    <>
                      {bomItems.map((item) => (
                        <div key={item.id} className="grid grid-cols-[1fr_120px_80px_48px] gap-3 items-center px-3 py-2 bg-secondary/10 rounded-md border border-border hover:border-primary/30 transition-colors">
                          <div>
                            <span className="text-sm font-medium text-foreground">{item.materialName}</span>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {item.mainCategory}·{item.subCategory}
                            </span>
                          </div>
                          <Input
                            type="number"
                            defaultValue={item.usageQuantity}
                            onBlur={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              if (val !== item.usageQuantity) {
                                updateItemMutation.mutate(
                                  { itemId: item.id, usageQuantity: val },
                                  {
                                    onSuccess: () => toast.success("已更新消耗量"),
                                    onError: () => toast.error("更新失败"),
                                  }
                                );
                              }
                            }}
                            className="h-8 bg-background border-border text-sm font-mono text-center"
                          />
                          <span className="text-sm text-primary font-mono text-center">{item.unitUsage}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              deleteItemMutation.mutate(item.id, {
                                onSuccess: () => toast.success("已删除原料"),
                                onError: () => toast.error("删除失败"),
                              })
                            }
                            disabled={deleteItemMutation.isPending}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}

                      {newRecipes.map((nr, index) => {
                        const selectedMaterial = materialMap.get(nr.materialId);
                        return (
                          <div key={`new-${index}`} className="grid grid-cols-[1fr_120px_80px_48px] gap-3 items-center px-3 py-2 bg-primary/5 rounded-md border border-primary/30">
                            <Select value={nr.materialId} onValueChange={(v) => updateNewRecipe(index, "materialId", v)}>
                              <SelectTrigger className="h-8 bg-background border-border text-sm">
                                <SelectValue placeholder="选择原料（食材/杯具）" />
                              </SelectTrigger>
                              <SelectContent>
                                {availableMaterials
                                  .filter((m) => m.id === nr.materialId || !newRecipes.some((r, i) => i !== index && r.materialId === m.id))
                                  .map((m) => (
                                    <SelectItem key={m.id} value={m.id}>
                                      {m.name}
                                      <span className="ml-2 text-xs text-muted-foreground">{m.mainCategory}·{m.subCategory}</span>
                                    </SelectItem>
                                  ))}
                                {/* Keep already-selected visible */}
                                {bomMaterials
                                  .filter((m) => m.id === nr.materialId && !availableMaterials.some((am) => am.id === m.id))
                                  .map((m) => (
                                    <SelectItem key={m.id} value={m.id}>
                                      {m.name}
                                      <span className="ml-2 text-xs text-muted-foreground">{m.mainCategory}·{m.subCategory}</span>
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                            <Input
                              type="number"
                              value={nr.quantity || ""}
                              onChange={(e) => updateNewRecipe(index, "quantity", parseFloat(e.target.value) || 0)}
                              placeholder="0"
                              className="h-8 bg-background border-border text-sm font-mono text-center"
                            />
                            <span className="text-sm text-primary font-mono text-center">{selectedMaterial?.unitUsage || "-"}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeNewRecipe(index)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </ScrollArea>

              <div className="flex gap-3 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={handleAddRecipeRow}
                  disabled={availableMaterials.length === 0}
                  className="border-border hover:border-primary hover:bg-primary/10"
                >
                  <Plus className="w-4 h-4 mr-2" />添加原料
                </Button>
                {newRecipes.length > 0 && (
                  <Button
                    onClick={handleSave}
                    disabled={addItemsMutation.isPending}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {addItemsMutation.isPending ? "保存中..." : "保存配方"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
