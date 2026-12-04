import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import AdminGateModal from './AdminGateModal';

export function ProtectedRoute({ children }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function GuestRoute({ children }) {
  if (authService.isAuthenticated()) {
    if (!authService.isOwner()) {
      return <Navigate to="/pos" replace />;
    }
    return <Navigate to="/" replace />;
  }
  return children;
}

export function OwnerRoute({
  children,
  requireAdminGate = false,
  gateLabel = 'لوحة الإدارة',
}) {
  const navigate = useNavigate();
  const [, setGateUnlocked] = useState(false);

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  // منع الكاشير من الوصول لأي مسار إداري أو إعدادات وتوجيهه لشاشة البيع
  if (!authService.isOwner()) {
    return <Navigate to="/pos" replace />;
  }

  if (requireAdminGate) {
    let store;
    try {
      store = JSON.parse(localStorage.getItem('multipos_store') || 'null');
    } catch {
      store = null;
    }

    const isInitialOnboarding = !store || Number(store.onboarding_step || 0) < 4;

    if (!isInitialOnboarding && !authService.hasValidAdminSession()) {
      return (
        <div
          dir="rtl"
          className="min-h-screen w-full bg-linear-to-br from-[#EAEFFA] via-[#F4F6FC] to-[#E3E8FA] flex items-center justify-center p-4"
        >
          <AdminGateModal
            isOpen={true}
            targetLabel={gateLabel}
            onVerified={() => setGateUnlocked(true)}
            onClose={() => navigate('/pos', { replace: true })}
          />
        </div>
      );
    }
  }

  return children;
}