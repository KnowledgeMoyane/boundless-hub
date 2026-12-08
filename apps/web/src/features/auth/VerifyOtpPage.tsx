import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiClient } from '@/shared/api-client';

export function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as any)?.email || '';
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!email) navigate('/forgot-password', { replace: true });
  }, [email, navigate]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 4) {
      setError('Please enter all 4 digits');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.post('/auth/verify-otp', { email, otp: code });
      navigate('/reset-password', { state: { resetSessionToken: data.resetSessionToken } });
    } catch (e: any) {
      setError(e.response?.data?.message || 'Invalid OTP');
    }
    setLoading(false);
  };

  const handleResend = async () => {
    try {
      await apiClient.post('/auth/forgot-password', { email });
      setOtp(['', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch {}
  };

  return (
    <div className="flex flex-col w-full min-h-screen justify-between items-center bg-white p-4 sm:p-6 lg:p-8 relative">
      {/* Header */}
      <header className="w-full max-w-6xl flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-900 flex items-center justify-center rounded">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              <path d="M2 12L12 17L22 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </div>
          <span className="font-semibold text-slate-900 tracking-tight">Boundless Tech</span>
        </div>
      </header>

      {/* Main Card */}
      <div className="w-full flex items-center justify-center my-auto py-8">
        <div className="relative w-full max-w-[460px] bg-white p-8 sm:p-10 rounded-xl shadow-xl border border-slate-200 flex flex-col items-center">
          {/* Icon */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-blue-500 to-blue-300 flex items-center justify-center shadow-md">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
          </div>

          <div className="text-center w-full flex flex-col items-center">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Enter verification code</h1>
            <p className="text-sm text-slate-500 mt-2 max-w-xs">
              We've dispatched an authentication token to{' '}
              <span className="font-semibold text-slate-900">{email}</span>
            </p>
          </div>

          {/* OTP Inputs */}
          <div className="w-full mt-8 mb-6">
            <div className="flex justify-center gap-3 sm:gap-4">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  className="w-14 h-14 sm:w-16 sm:h-16 text-center text-2xl font-bold text-slate-900 bg-slate-100 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-blue-400 transition duration-150 border border-slate-200"
                  maxLength={1}
                  type="text"
                  inputMode="numeric"
                  value={digit}
                  autoFocus={i === 0}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

          {/* Resend */}
          <div className="text-center text-sm text-slate-500 flex items-center justify-center gap-1">
            <span>Didn't receive the token?</span>
            <button
              type="button"
              onClick={handleResend}
              className="text-blue-600 hover:text-blue-700 font-medium underline cursor-pointer focus:outline-none"
            >
              Click to resend.
            </button>
          </div>

          <div className="w-full h-px bg-slate-200 my-6" />

          {/* Actions */}
          <div className="w-full flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="w-1/2 py-3 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm text-center transition cursor-pointer active:scale-95 focus:outline-none"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleVerify}
              disabled={loading}
              className="w-1/2 py-3 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm text-center shadow-md hover:shadow-lg transition cursor-pointer active:scale-95 focus:outline-none disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Verifying...' : 'Verify'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full max-w-6xl flex items-center justify-center py-4 text-slate-400 text-xs gap-4">
        <span>Privacy Protocol</span>
        <span>·</span>
        <span>Boundless Auth</span>
      </footer>
    </div>
  );
}
