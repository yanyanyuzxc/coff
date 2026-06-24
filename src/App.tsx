import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CommandLayout } from "@/components/layout/CommandLayout";
import { authStorage } from "@/hooks/use-auth";
import Login from "./pages/Login";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import Merchants from "./pages/Merchants";
import Supply from "./pages/Supply";
import SupplyBOM from "./pages/SupplyBOM";
import SupplySKU from "./pages/SupplySKU";
import SupplyDashboard from "./pages/SupplyDashboard";
import SupplyRequest from "./pages/SupplyRequest";
import SupplyPush from "./pages/SupplyPush";
import SupplyAdjust from "./pages/SupplyAdjust";
import SupplyHQWarehouse from "./pages/SupplyHQWarehouse";
import SupplyStoreInventory from "./pages/SupplyStoreInventory";
import SupplyPackingRules from "./pages/SupplyPackingRules";
import SupplyCompensations from "./pages/SupplyCompensations";


import Marketing from "./pages/Marketing";
import Finance from "./pages/Finance";
import OrderCenter from "./pages/OrderCenter";
import EscalationCenter from "./pages/EscalationCenter";
import AfterSaleReview from "./pages/AfterSaleReview";
import MerchantAppeal from "./pages/MerchantAppeal";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: React.ReactNode }) {
  return authStorage.isLoggedIn() ? <>{children}</> : <Navigate to="/login" replace />;
}

function ProtectedPage({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <CommandLayout>{children}</CommandLayout>
    </RequireAuth>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              authStorage.isLoggedIn() ? <Navigate to="/dashboard" replace /> : <Login />
            }
          />
          <Route path="/" element={<Index />} />

          {/* 受保护路由 */}
          <Route path="/dashboard" element={<ProtectedPage><Dashboard /></ProtectedPage>} />
          <Route path="/users" element={<ProtectedPage><Users /></ProtectedPage>} />
          <Route path="/merchants" element={<ProtectedPage><Merchants /></ProtectedPage>} />
          <Route path="/supply" element={<ProtectedPage><Supply /></ProtectedPage>} />
          <Route path="/supply/bom" element={<ProtectedPage><SupplyBOM /></ProtectedPage>} />
          <Route path="/supply/sku" element={<ProtectedPage><SupplySKU /></ProtectedPage>} />
          <Route path="/supply/dashboard" element={<ProtectedPage><SupplyDashboard /></ProtectedPage>} />
          <Route path="/supply/request" element={<ProtectedPage><SupplyRequest /></ProtectedPage>} />
          <Route path="/supply/push" element={<ProtectedPage><SupplyPush /></ProtectedPage>} />
          <Route path="/supply/adjust" element={<ProtectedPage><SupplyAdjust /></ProtectedPage>} />
          <Route path="/supply/hq-warehouse" element={<ProtectedPage><SupplyHQWarehouse /></ProtectedPage>} />
          <Route path="/supply/store-inventory" element={<ProtectedPage><SupplyStoreInventory /></ProtectedPage>} />
          <Route path="/supply/packing-rules" element={<ProtectedPage><SupplyPackingRules /></ProtectedPage>} />
          <Route path="/supply/compensations" element={<ProtectedPage><SupplyCompensations /></ProtectedPage>} />
          <Route path="/marketing" element={<ProtectedPage><Marketing /></ProtectedPage>} />
          <Route path="/finance" element={<ProtectedPage><Finance /></ProtectedPage>} />
          {/* 保证金台账已并入财务模块（总部赠饮账单右侧 Tab），旧路由重定向 */}
          <Route path="/deposits" element={<Navigate to="/finance" replace />} />
          <Route path="/settings" element={<ProtectedPage><SettingsPage /></ProtectedPage>} />
          <Route path="/orders" element={<ProtectedPage><OrderCenter /></ProtectedPage>} />
          {/* 待处置升级单已并入售后与客诉模块第三 Tab，旧路由重定向 */}
          <Route path="/escalations" element={<Navigate to="/after-sales/escalations" replace />} />
          <Route path="/after-sales" element={<Navigate to="/after-sales/review" replace />} />
          <Route path="/after-sales/review" element={<ProtectedPage><AfterSaleReview /></ProtectedPage>} />
          <Route path="/after-sales/appeals" element={<ProtectedPage><MerchantAppeal /></ProtectedPage>} />
          <Route path="/after-sales/escalations" element={<ProtectedPage><EscalationCenter /></ProtectedPage>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
