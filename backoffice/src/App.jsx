import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/authStore.js';
import Shell from './components/layout/Shell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/dashboard/DashboardPage.jsx';
import CategoriesPage from './pages/menu/CategoriesPage.jsx';
import ItemsPage from './pages/menu/ItemsPage.jsx';
import BulkUploadPage from './pages/menu/BulkUploadPage.jsx';
import ModifierGroupsPage from './pages/menu/ModifierGroupsPage.jsx';
import IntegrationsPage from './pages/integrations/IntegrationsPage.jsx';
import UnifiedMenuPage from './pages/menu/UnifiedMenuPage.jsx';
import LiveOrdersPage from './pages/orders/LiveOrdersPage.jsx';
import StaffPage from './pages/staff/StaffPage.jsx';
import CustomersPage from './pages/customers/CustomersPage.jsx';
import DiscountsPage from './pages/discounts/DiscountsPage.jsx';
import ReviewsPage from './pages/reviews/ReviewsPage.jsx';
import SettingsPage from './pages/settings/SettingsPage.jsx';
import CafeQrPage from './pages/dinein/CafeQrPage.jsx';
import OrderModeSelectionPage from './pages/dinein/OrderModeSelectionPage.jsx';

function RequireAuth({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Public customer-facing page — no auth required */}
      <Route path="/order" element={<OrderModeSelectionPage />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders/live" element={<LiveOrdersPage />} />
        <Route path="menu/unified" element={<UnifiedMenuPage />} />
        <Route path="menu/categories" element={<CategoriesPage />} />
        <Route path="menu/items" element={<ItemsPage />} />
        <Route path="menu/bulk-upload" element={<BulkUploadPage />} />
        <Route path="menu/modifier-groups" element={<ModifierGroupsPage />} />
        <Route path="integrations" element={<IntegrationsPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="discounts" element={<DiscountsPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="dinein/cafe-qr" element={<CafeQrPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
