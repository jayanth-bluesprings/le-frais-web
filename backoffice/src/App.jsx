import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/authStore.js';
import Shell from './components/layout/Shell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/dashboard/DashboardPage.jsx';
import CategoriesPage from './pages/menu/CategoriesPage.jsx';
import ItemsPage from './pages/menu/ItemsPage.jsx';
import BulkUploadPage from './pages/menu/BulkUploadPage.jsx';
import IntegrationsPage from './pages/integrations/IntegrationsPage.jsx';
import UnifiedMenuPage from './pages/menu/UnifiedMenuPage.jsx';
import LiveOrdersPage from './pages/orders/LiveOrdersPage.jsx';

function RequireAuth({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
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
        <Route path="integrations" element={<IntegrationsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
