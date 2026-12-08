import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiClient } from '@/shared/api-client';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[0-9!@#$%^&*]/, 'Must contain a number or symbol'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const resetSessionToken = (location.state as any)?.resetSessionToken || '';
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!resetSessionToken) navigate('/forgot-password', { replace: true });
  }, [resetSessionToken, navigate]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const newPw = watch('newPassword', '');
  const confirmPw = watch('confirmPassword', '');
  const lengthOk = newPw.length >= 8;
  const matchOk = newPw.length > 0 && newPw === confirmPw;

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      await apiClient.post('/auth/reset-password', {
        resetSessionToken,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      navigate('/login', { state: { message: 'Password reset successfully. Please log in.' } });
    } catch (e: any) {
      setError(e.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen items-center justify-center p-4 sm:p-6 lg:p-8 bg-white">
      {/* Logo */}
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
          <span className="material-symbols-outlined text-lg leading-none" style={{ fontVariationSettings: "'FILL' 1" }}>dataset</span>
        </div>
        <span className="font-semibold text-slate-900 tracking-tight">Boundless Tech</span>
      </div>

      {/* Card */}
      <div className="w-full max-w-[460px] bg-white rounded-2xl shadow-xl border border-slate-200 p-8 sm:p-10 relative overflow-hidden">
        {/* Ambient glows */}
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-44 h-44 bg-blue-300/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative flex flex-col items-center text-center">
          {/* Icon */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="absolute inset-0 rounded-full bg-blue-500/20 scale-125 blur-md animate-pulse" />
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center text-white shadow-md">
              <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>shield_lock</span>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">Set new password</h1>
          <p className="text-sm text-slate-500 max-w-sm">
            Must be at least 8 characters and different from previous passwords.
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {/* New Password */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5" htmlFor="new-password">New password</label>
            <div className="relative flex items-center">
              <input
                {...register('newPassword')}
                className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-all pr-10 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
                id="new-password"
                placeholder="Enter new password"
                type={showNew ? 'text' : 'password'}
              />
              <button
                type="button"
                className="absolute right-3 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                onClick={() => setShowNew(!showNew)}
              >
                <span className="material-symbols-outlined text-xl">{showNew ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {errors.newPassword && <p className="text-red-500 text-xs mt-1">{errors.newPassword.message}</p>}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5" htmlFor="confirm-password">Confirm password</label>
            <div className="relative flex items-center">
              <input
                {...register('confirmPassword')}
                className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-all pr-10 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
                id="confirm-password"
                placeholder="Re-enter new password"
                type={showConfirm ? 'text' : 'password'}
              />
              <button
                type="button"
                className="absolute right-3 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                <span className="material-symbols-outlined text-xl">{showConfirm ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>}
          </div>

          {/* Requirements */}
          <div className="pt-1 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className={`material-symbols-outlined text-base transition-colors ${lengthOk ? 'text-blue-600' : 'text-slate-400'}`} style={{ fontVariationSettings: lengthOk ? "'FILL' 1" : "'FILL' 0" }}>check_circle</span>
              <span className={lengthOk ? 'text-slate-900 font-medium' : 'text-slate-500'}>At least 8 characters</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`material-symbols-outlined text-base transition-colors ${matchOk ? 'text-blue-600' : 'text-slate-400'}`} style={{ fontVariationSettings: matchOk ? "'FILL' 1" : "'FILL' 0" }}>check_circle</span>
              <span className={matchOk ? 'text-slate-900 font-medium' : 'text-slate-500'}>Passwords match</span>
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <div className="pt-2"><div className="h-px bg-slate-200 w-full" /></div>

          <div className="grid grid-cols-2 gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-blue-600 py-2.5 px-4 text-sm font-bold text-white hover:bg-blue-700 shadow-sm transition-colors text-center disabled:opacity-60"
            >
              {isSubmitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <div className="mt-6 flex items-center gap-4 text-slate-400 text-xs">
        <span>Security Center</span>
        <span>·</span>
        <span>Privacy Policy</span>
        <span>·</span>
        <span>Boundless Auth</span>
      </div>
    </div>
  );
}
