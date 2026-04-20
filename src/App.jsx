import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './app/AppShell.jsx'
import { DashboardPage } from './pages/DashboardPage.jsx'
import { PosPage } from './pages/PosPage.jsx'
import { BillsPage } from './pages/BillsPage.jsx'
import { ReportsPage } from './pages/ReportsPage.jsx'
import { OperationsPage } from './pages/OperationsPage.jsx'
import { ItemsManagementPage } from './pages/ItemsManagementPage.jsx'
import { OnlineOrdersPage } from './pages/OnlineOrdersPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/pos" element={<PosPage />} />
        <Route path="/bills" element={<BillsPage />} />
        <Route path="/online-orders" element={<OnlineOrdersPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/operations" element={<OperationsPage />} />
        <Route path="/operations/items" element={<ItemsManagementPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
