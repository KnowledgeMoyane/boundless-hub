import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@boundless-hub/shared';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/shared/api-client';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (data: ForgotPasswordInput) => {
    try {
      setError('');
      await apiClient.post('/auth/forgot-password', data);
      setSent(true);
      // Navigate to OTP page with email in state
      setTimeout(() => navigate('/verify-otp', { state: { email: data.email } }), 1500);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen items-center justify-center p-4 sm:p-6 lg:p-8 bg-white">
      {/* Logo */}
      <div className="absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-2.5 select-none">
        <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white">
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        <span className="font-semibold tracking-tight text-slate-900">Boundless Tech</span>
      </div>

      {/* Card */}
      <div
        className="w-full max-w-[460px] bg-white rounded-xl p-8 sm:p-10 shadow-xl relative z-10"
        style={{ border: '1px solid rgba(37, 99, 235, 0.2)', boxShadow: 'rgba(37, 99, 235, 0.08) 0px 10px 25px -5px, rgba(37, 99, 235, 0.04) 0px 8px 10px -6px' }}
      >
        <div className="flex flex-col items-center text-center">
          {/* Icon */}
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full bg-blue-500/10 scale-150 blur-sm pointer-events-none" />
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center text-white shadow-sm">
              <svg className="w-6 h-6 stroke-current stroke-2 fill-none" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M21 2l-2 2m-1.5 1.5L16 7M14 9l-4 4a5 5 0 1 1-2.828-2.828l4-4a5 5 0 0 1 7.07 7.07M10 14l2 2" />
              </svg>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Forgot password?</h1>
          <p className="text-sm text-slate-500 max-w-xs">
            No worries, we'll send you reset instructions.
          </p>
        </div>

        <form className="mt-8" onSubmit={handleSubmit(onSubmit)}>
          <div className="flex flex-col text-left">
            <label className="text-sm font-medium text-slate-800 mb-2" htmlFor="email">Email</label>
            <input
              {...register('email')}
              className="w-full h-11 px-4 bg-white text-slate-900 text-sm rounded-lg border border-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              id="email"
              placeholder="Enter your email"
              type="email"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
            {error && <p className="text-red-500 text-xs mt-1.5">{error}</p>}
          </div>

          <div className="h-px bg-slate-200 my-7 sm:my-8 w-full" />

          <div className="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full h-11 flex items-center justify-center text-sm rounded-lg bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || sent}
              className="w-full h-11 flex items-center justify-center text-sm font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors duration-150 disabled:opacity-60"
            >
              {sent ? 'Code Sent!' : isSubmitting ? 'Sending...' : 'Send Code'}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-8 text-center text-slate-400 text-xs">
        Secured with high-assurance 256-bit encryption
      </div>
    </div>
  );
}
