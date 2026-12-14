import { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { StockInPage } from './pages/StockInPage';
import { StockOutPage } from './pages/StockOutPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/barang" element={<ProtectedRoute><ItemsPage /></ProtectedRoute>} />
            <Route path="/pemasok" element={<ProtectedRoute><SuppliersPage /></ProtectedRoute>} />
            <Route path="/barang-masuk" element={<ProtectedRoute><StockInPage /></ProtectedRoute>} />
            <Route path="/barang-keluar" element={<ProtectedRoute><StockOutPage /></ProtectedRoute>} />
            <Route path="/laporan" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
            <Route path="/pengguna" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
