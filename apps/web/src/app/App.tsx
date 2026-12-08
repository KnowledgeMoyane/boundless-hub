import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { LoginPage } from '@/features/auth/LoginPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { VerifyOtpPage } from '@/features/auth/VerifyOtpPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { AppLayout } from '@/features/dashboard/AppLayout';
import { AttendanceLayout } from '@/features/attendance/AttendanceLayout';
import { PublicRegisterPage } from '@/features/attendance/PublicRegisterPage';
import { SocialsLayout } from '@/features/socials/SocialsLayout';
import { AuditLayout } from '@/features/audit/AuditLayout';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { StorageLayout } from '@/features/storage/StorageLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-otp" element={<VerifyOtpPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Public tablet register (no auth required) */}
            <Route path="/attendance/register/:id" element={<PublicRegisterPage />} />

            {/* Protected app routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/socials/*" element={<SocialsLayout />} />
                <Route path="/attendance/*" element={<AttendanceLayout />} />
                <Route path="/audit/*" element={<AuditLayout />} />
                <Route path="/storage/*" element={<StorageLayout />} />
                <Route path="/admin/*" element={<AdminLayout />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
