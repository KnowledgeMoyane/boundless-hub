import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@boundless-hub/shared';
import { useAuth } from './AuthProvider';
import { Link, Navigate } from 'react-router-dom';

export function LoginPage() {
  const { login, user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (data: LoginInput) => {
    try {
      setError('');
      await login(data.email, data.password);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Invalid email or password');
    }
  };

  return (
    <main className="w-full h-full min-h-screen max-w-[1600px] mx-auto flex flex-col lg:flex-row bg-white rounded-3xl overflow-hidden">
      {/* Left Brand Panel */}
      <section className="w-full lg:w-1/2 p-3 sm:p-4 lg:p-4 flex flex-col">
        <div className="relative w-full h-[450px] lg:h-full rounded-2xl lg:rounded-3xl overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-16 border border-slate-800/60 shadow-inner bg-slate-900">
          {/* Background image */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <img
              src="/images/boundless-team.jpg"
              alt=""
              className="w-full h-full object-cover blur-[2px] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/70 to-slate-950/50" />
          </div>

          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3">
            <span className="text-white font-extrabold tracking-wider text-base sm:text-lg uppercase">
              Boundless Tech
            </span>
          </div>

          {/* Tagline */}
          <div className="relative z-10 max-w-lg mt-auto pt-16">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.15] mb-4">
              Centralize Your Workflow.
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-normal opacity-90 max-w-md">
              A unified operations hub engineered for seamless facilitation, digital tracking, and automated publishing.
            </p>
          </div>
        </div>
      </section>

      {/* Right Login Form Panel */}
      <section className="w-full lg:w-1/2 flex items-center justify-center bg-white p-6 sm:p-12 lg:p-20">
        <div className="w-full max-w-[420px] flex flex-col justify-center">
          <div className="mb-8">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Welcome Back!
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-500">
              Welcome back! Please enter your details!
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2" htmlFor="email">
                Email
              </label>
              <input
                {...register('email')}
                className="w-full px-4 py-3 bg-white text-slate-900 placeholder:text-slate-400 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition duration-150 ease-in-out shadow-sm"
                id="email"
                placeholder="Enter your email"
                type="email"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  className="w-full pl-4 pr-11 py-3 bg-white text-slate-900 placeholder:text-slate-400 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition duration-150 ease-in-out shadow-sm"
                  id="password"
                  placeholder="Input password"
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  type="button"
                  className={`absolute inset-y-0 right-0 flex items-center pr-3.5 transition-colors ${showPassword ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {/* Remember me + Forgot */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center cursor-pointer select-none">
                <input className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded cursor-pointer transition duration-150 ease-in-out" type="checkbox" />
                <span className="ml-2 text-sm text-slate-700 font-medium">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors duration-150">
                Forgot password?
              </Link>
            </div>

            {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center py-3.5 px-4 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 rounded-lg shadow-md shadow-blue-500/20 active:transform active:scale-[0.99] transition duration-150 ease-in-out disabled:opacity-60"
              >
                {isSubmitting ? 'Signing in...' : 'Log In'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
