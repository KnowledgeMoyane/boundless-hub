import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { submitAttendanceSchema, type SubmitAttendanceInput } from '@boundless-hub/shared';
import { attendanceApi, type AttendanceSession } from './api';

const GENDER_OPTIONS = [
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export function PublicRegisterPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<AttendanceSession | null>(null);
  const [error, setError] = useState('');
  const [thanks, setThanks] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SubmitAttendanceInput>({
    resolver: zodResolver(submitAttendanceSchema),
  });

  const idNumberValue = watch('idNumber');

  // Poll session status
  useEffect(() => {
    if (!id) return;
    let alive = true;
    const pull = () =>
      attendanceApi
        .getPublicSession(id)
        .then((s) => alive && setSession(s))
        .catch((e) => alive && setError(e.response?.data?.message || 'Could not load register'));
    pull();
    const t = setInterval(pull, 8000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [id]);

  // Auto-dismiss thanks
  useEffect(() => {
    if (!thanks) return;
    const t = setTimeout(() => setThanks(null), 3000);
    return () => clearTimeout(t);
  }, [thanks]);

  const onSubmit = async (data: SubmitAttendanceInput) => {
    setError('');
    try {
      await attendanceApi.submitPublic(id!, data);
      setThanks(data.name);
      reset();
      window.scrollTo(0, 0);
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Something went wrong';
      setError(msg);
      if (/closed/i.test(msg)) setSession((s) => s ? { ...s, status: 'CLOSED' } : s);
    }
  };

  // Loading
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4">
        {error ? (
          <div className="text-center">
            <span className="material-symbols-outlined text-red-400 text-[48px] mb-3 block">error</span>
            <p className="text-red-500 text-lg font-medium">{error}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-[3px] border-blue-200 border-t-blue-600" />
            <p className="text-slate-400 text-sm">Loading register...</p>
          </div>
        )}
      </div>
    );
  }

  // Closed
  if (session.status === 'CLOSED') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-slate-400 text-[40px]">lock</span>
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">This register is closed</h1>
        <p className="text-slate-500 text-lg">Please give the tablet back to the facilitator.</p>
      </div>
    );
  }

  // Thank you
  if (thanks) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6 text-center">
        <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center mb-6 animate-bounce">
          <span className="material-symbols-outlined text-emerald-500 text-[48px]">check_circle</span>
        </div>
        <h1 className="text-3xl font-bold text-emerald-600 mb-2">Thank you, {thanks}!</h1>
        <p className="text-slate-500 text-lg">You're signed in. Please pass the tablet to the next person.</p>
      </div>
    );
  }

  // Form
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Top accent bar */}
      <div className="h-2 bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-700" />

      <div className="max-w-2xl mx-auto p-5 sm:p-8">
        {/* Session Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-white text-[24px]">how_to_reg</span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{session.centerName}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full">
                  <span className="material-symbols-outlined text-[14px]">school</span>
                  {session.grade}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full">
                  <span className="material-symbols-outlined text-[14px]">location_on</span>
                  {session.province}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                  <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                  {session.sessionDate}
                </span>
              </div>
              {session.description && (
                <p className="text-sm text-slate-500 mt-2">{session.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-blue-600 text-[20px]">edit_note</span>
            <h2 className="text-lg font-bold text-slate-900">Sign In</h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Name <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('name')}
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                  placeholder="Your first name"
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              {/* Surname */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Surname <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('surname')}
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                  placeholder="Your surname"
                />
                {errors.surname && <p className="text-red-500 text-xs mt-1">{errors.surname.message}</p>}
              </div>
              {/* High School */}
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Name of High School <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('highSchool')}
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                  placeholder="e.g. Orlando High School"
                />
                {errors.highSchool && <p className="text-red-500 text-xs mt-1">{errors.highSchool.message}</p>}
              </div>
              {/* Contact */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Contact Number <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('contactNo')}
                  type="tel"
                  inputMode="tel"
                  placeholder="0821234567"
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                />
                {errors.contactNo && <p className="text-red-500 text-xs mt-1">{errors.contactNo.message}</p>}
              </div>
              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('email')}
                  type="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>
              {/* Gender */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Gender <span className="text-red-400">*</span>
                </label>
                <select
                  {...register('gender')}
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors"
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
                {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender.message}</p>}
              </div>
              {/* ID Number */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  ID Number <span className="text-red-400">*</span>
                </label>
                <input
                  {...register('idNumber')}
                  inputMode="numeric"
                  maxLength={13}
                  pattern="[0-9]{13}"
                  title="13 digits"
                  placeholder="13-digit SA ID number"
                  className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-colors font-mono tracking-wider"
                  onChange={(e) => setValue('idNumber', e.target.value.replace(/\D/g, ''), { shouldValidate: true })}
                  value={idNumberValue || ''}
                />
                {errors.idNumber && <p className="text-red-500 text-xs mt-1">{errors.idNumber.message}</p>}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                <span className="material-symbols-outlined text-red-500 text-[18px]">error</span>
                <p className="text-red-600 text-sm font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 text-base font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-60 disabled:shadow-none active:scale-[0.99]"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white" />
                  Submitting...
                </span>
              ) : (
                'Submit Attendance'
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Boundless Tech Attendance Register
        </p>
      </div>
    </div>
  );
}
