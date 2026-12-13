import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Register from './pages/auth/Register';
import Login from './pages/auth/Login';
import Dashboard from './pages/Dashboard';
import SetupStore from './pages/SetupStore';
import AdminPanel from './pages/AdminPanel';
import Pos from './pages/Pos';
import {
  ProtectedRoute,
  GuestRoute,
  OwnerRoute,
} from './components/auth/ProtectedRoute';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F4F6FC] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 max-w-md w-full text-center space-y-3">
            <h1 className="text-base font-extrabold text-[#1A1D38]">
              حدث خطأ غير متوقع في الواجهة
            </h1>
            <p className="text-xs text-[#646A85]">
              يمكنك إعادة تحميل الصفحة لاستعادة الجلسة بأمان.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#4B3EC4] text-white text-xs font-extrabold cursor-pointer"
            >
              إعادة تحميل النظام
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <OwnerRoute>
                <Dashboard />
              </OwnerRoute>
            }
          />
          <Route
            path="/setup-store"
            element={
              <OwnerRoute
                requireAdminGate={true}
                gateLabel="إعدادات النشاط التجاري"
              >
                <SetupStore />
              </OwnerRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <OwnerRoute requireAdminGate={true} gateLabel="لوحة الإدارة">
                <AdminPanel />
              </OwnerRoute>
            }
          />
          <Route
            path="/pos"
            element={
              <ProtectedRoute>
                <Pos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={
              <GuestRoute>
                <Login />
              </GuestRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestRoute>
                <Register />
              </GuestRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}