import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Minus, Plus, Send, Package } from "lucide-react";
import { toast } from "sonner";
import { useStores } from "@/hooks/use-stores";
import { useMaterials } from "@/hooks/use-supply-sku";
import { useCreateMerchantRequest } from "@/hooks/use-supply-request";

type CartItem = {
  materialId: string;
  quantity: number;
};

const categoryLabels: Record<string, string> = {
  bean: "咖啡豆",
  milk: "乳制品",
  packaging: "包材",
  syrup: "糖浆",
  other: "其他",
};

const categoryOrder = ["bean", "milk", "packaging", "syrup", "other"];

export default function SupplyRequest() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>("");

  const { activeStores } = useStores();
  const { data: allMaterials = [] } = useMaterials();
  const createRequestMutation = useCreateMerchantRequest();

  // Core materials only (bean, milk, packaging)
  const materials = allMaterials.filter((m) =>
    ["bean", "milk", "packaging"].includes(m.category)
  );

  // Group materials by category
  const groupedMaterials = categoryOrder
    .map((cat) => ({
      category: cat,
      label: categoryLabels[cat],
      items: materials.filter((m) => m.category === cat),
    }))
    .filter((g) => g.items.length > 0);

  // Cart helpers
  const getQuantity = (materialId: string) =>
    cart.find((c) => c.materialId === materialId)?.quantity || 0;

  const updateQuantity = (materialId: string, delta: number) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.materialId === materialId);
      if (existing) {
        const newQty = Math.max(0, existing.quantity + delta);
        if (newQty === 0) return prev.filter((c) => c.materialId !== materialId);
        return prev.map((c) => (c.materialId === materialId ? { ...c, quantity: newQty } : c));
      } else if (delta > 0) {
        return [...prev, { materialId, quantity: delta }];
      }
      return prev;
    });
  };

  const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleSubmit = () => {
    if (!selectedStoreId) { toast.error("请选择门店"); return; }
    if (cart.length === 0) { toast.error("请先添加物料"); return; }

    createRequestMutation.mutate(
      {
        storeId: selectedStoreId,
        reason: "商户主动追加",
        items: cart.map((c) => ({ materialId: c.materialId, actualQty: c.quantity })),
      },
      {
        onSuccess: () => {
          toast.success("追加申请已提交，等待总部合并发货");
          setCart([]);
        },
        onError: () => toast.error("提交失败"),
      }
    );
  };

  return (
    <div className="min-h-full space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">商户要货</h1>
        </div>
        <div className="flex items-center gap-4">
          {/* Store Selector */}
          <select
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="h-10 px-3 rounded-md bg-card border border-border text-foreground text-sm focus:border-primary focus:outline-none"
          >
            <option value="">选择门店</option>
            {activeStores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
          {/* Cart Summary */}
          <Badge variant="outline" className="px-3 py-1 border-primary/50">
            <Package className="w-4 h-4 mr-2" />
            <span className="font-mono">{totalItems}</span> 件
          </Badge>
        </div>
      </div>

      {/* Material List */}
      <div className="space-y-4">
        {groupedMaterials.map((group) => (
          <Card key={group.category} className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {group.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="divide-y divide-border">
                {group.items.map((material) => {
                  const qty = getQuantity(material.id);
                  return (
                    <div
                      key={material.id}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{material.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          规格: 1{material.unitPurchase} = {material.conversionRate}
                          {material.unitUsage}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(material.id, -1)}
                          disabled={qty === 0}
                          className="h-9 w-9 border-border hover:border-primary hover:bg-primary/10"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <div className="w-16 text-center">
                          <span className={`text-xl font-bold font-mono ${qty > 0 ? "text-primary" : "text-muted-foreground"}`}>
                            {qty}
                          </span>
                          <p className="text-xs text-muted-foreground">{material.unitPurchase}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => updateQuantity(material.id, 1)}
                          className="h-9 w-9 border-border hover:border-primary hover:bg-primary/10"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Submit Button */}
      <div className="sticky bottom-0 z-10 -mx-4 px-4 pt-4 pb-4 bg-background">
        <Button
          onClick={handleSubmit}
          disabled={cart.length === 0 || !selectedStoreId || createRequestMutation.isPending}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-lg font-semibold"
        >
          <Send className="w-5 h-5 mr-2" />
          {createRequestMutation.isPending ? "提交中..." : `提交追加 (${totalItems} 件)`}
        </Button>
      </div>
    </div>
  );
}
