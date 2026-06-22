import { useState } from "react";
import { StoreKPIHeader } from "@/components/merchants/StoreKPIHeader";
import { StoreBlock } from "@/components/merchants/StoreBlock";
import { StoreDetailDrawer } from "@/components/merchants/StoreDetailDrawer";
import { JoinApplications } from "@/components/merchants/JoinApplications";
import { toast } from "@/hooks/use-toast";
import { Loader2, Search } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  useStores,
  useCreateStore,
  useUpdateStore,
  useUpdateStoreStatus,
  useDeleteStore,
  useJoinApplications,
  type StoreData,
} from "@/hooks/use-stores";

export default function Merchants() {
  const [selectedStore, setSelectedStore] = useState<StoreData | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("matrix");
  const [searchQuery, setSearchQuery] = useState("");

  const { stores, loading, activeCount, totalCount } = useStores();

  const filteredStores = searchQuery.trim()
    ? stores.filter(
        (s) =>
          s.name.includes(searchQuery) ||
          s.id.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : stores;
  const createStore = useCreateStore();
  const updateStore = useUpdateStore();
  const updateStoreStatus = useUpdateStoreStatus();
  const deleteStore = useDeleteStore();
  const { data: applicationsData } = useJoinApplications();
  // 批次②：徽标语义 =「需要总台动作的数量」，由后端按 pending_contact/submitted/signed_inactive 口径计算
  const pendingAppCount = applicationsData?.pending_count ?? 0;

  const handleStoreClick = (store: StoreData) => {
    setSelectedStore(store);
    setDrawerOpen(true);
  };

  const handleAddStore = () => {
    // 打开一个空白门店表单（新建模式）
    const newStore: StoreData = {
      id: "",
      name: "新门店",
      status: "inactive",
      address: "",
      contactPhone: "",
      headBarista: "",
      coffeeMachineModel: "",
      grinderModel: "",
      coffeeBeanInfo: "",
      storeDescription: "",
      storeMessage: "",
      longitude: 0,
      latitude: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setSelectedStore(newStore);
    setDrawerOpen(true);
  };

  const handleSave = (store: StoreData) => {
    const isNew = !store.id;

    if (isNew) {
      createStore.mutate(
        {
          name: store.name,
          status: store.status,
          address: store.address,
          contactPhone: store.contactPhone,
          headBarista: store.headBarista,
          coffeeMachineModel: store.coffeeMachineModel,
          grinderModel: store.grinderModel,
          coffeeBeanInfo: store.coffeeBeanInfo,
          storeDescription: store.storeDescription,
          storeMessage: store.storeMessage,
          longitude: store.longitude,
          latitude: store.latitude,
        },
        {
          onSuccess: () => {
            toast({ title: "保存成功", description: `门店 ${store.name} 已创建` });
            setDrawerOpen(false);
          },
          onError: () => {
            toast({ title: "保存失败", description: "无法创建门店", variant: "destructive" });
          },
        },
      );
    } else {
      updateStore.mutate(
        {
          storeId: store.id,
          payload: {
            name: store.name,
            address: store.address,
            contactPhone: store.contactPhone,
            headBarista: store.headBarista,
            coffeeMachineModel: store.coffeeMachineModel,
            grinderModel: store.grinderModel,
            coffeeBeanInfo: store.coffeeBeanInfo,
            storeDescription: store.storeDescription,
            storeMessage: store.storeMessage,
            longitude: store.longitude,
            latitude: store.latitude,
          },
        },
        {
          onSuccess: () => {
            toast({ title: "保存成功", description: `门店 ${store.name} 已更新` });
            setDrawerOpen(false);
          },
          onError: () => {
            toast({ title: "保存失败", description: "无法保存门店数据", variant: "destructive" });
          },
        },
      );
    }
  };

  const handleDelete = (id: string) => {
    deleteStore.mutate(id, {
      onSuccess: () => {
        toast({ title: "删除成功", description: "门店已删除" });
        setDrawerOpen(false);
      },
      onError: () => {
        toast({ title: "删除失败", description: "无法删除门店", variant: "destructive" });
      },
    });
  };

  const handleStatusChange = (storeId: string, status: string) => {
    updateStoreStatus.mutate(
      { storeId, status },
      {
        onSuccess: () => {
          toast({ title: "状态已更新" });
        },
        onError: () => {
          toast({ title: "状态更新失败", variant: "destructive" });
        },
      },
    );
  };

  const handleNavigateToStore = (storeId: string) => {
    setActiveTab("matrix");
    const store = stores.find((s) => s.id === storeId);
    if (store) {
      setTimeout(() => {
        setSelectedStore(store);
        setDrawerOpen(true);
      }, 300);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-6 p-2 overflow-auto bg-background">
      <StoreKPIHeader totalStores={totalCount} openStores={activeCount} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="w-fit">
          <TabsTrigger value="matrix">门店矩阵</TabsTrigger>
          <TabsTrigger value="applications" className="relative">
            加盟申请管理
            {pendingAppCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
                {pendingAppCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matrix" className="flex-1 mt-4">
          <div className="relative mb-4 w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              className="pl-9"
              placeholder="搜索门店名称或 ID…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
            {!searchQuery && <StoreBlock isAddButton onClick={handleAddStore} />}
            {filteredStores.map((store) => (
              <StoreBlock key={store.id} store={store} onClick={() => handleStoreClick(store)} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="applications" className="flex-1 mt-4">
          <JoinApplications
            onNavigateToStore={handleNavigateToStore}
          />
        </TabsContent>
      </Tabs>

      <StoreDetailDrawer
        store={selectedStore}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSave={handleSave}
        onDelete={handleDelete}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
