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

export default function App() {
  return (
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
            <OwnerRoute requireAdminGate={true} gateLabel="إعدادات النشاط التجاري">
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
  );
}