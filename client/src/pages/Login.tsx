import React, { useRef, useState } from 'react';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Login: React.FC = () => {
  const { loginWithGoogleToken } = useAuth();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);

  const handleGoogleSuccess = async ({ credential }: CredentialResponse) => {
    if (pending.current) return;
    if (!credential) {
      setError('Google sign-in failed. Try again.');
      return;
    }
    pending.current = true;
    setSubmitting(true);
    setError('');
    try {
      await loginWithGoogleToken(credential);
    } catch {
      setError('Google sign-in failed. Try again.');
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F5F0] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#5F6B60] hover:text-[#2C4935]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
        </Link>
        <section aria-labelledby="login-title" className="auth-card overflow-hidden rounded-2xl border border-[#DCE2D7] bg-white shadow-[0_12px_40px_-24px_rgba(44,62,53,0.3)]">
          <div className="flex items-center gap-3 bg-[#4A6E57] px-6 py-5 sm:px-8">
            <img src="/app-logo.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
            <span className="text-xl font-semibold tracking-tight text-white">AP-Needs</span>
          </div>
          <div className="px-5 py-7 sm:px-8 sm:py-8">
            <h1 id="login-title" className="text-2xl font-semibold tracking-tight text-[#2C3E35]">Sign in</h1>
            <div className="mt-6 flex min-h-11 justify-center" aria-busy={submitting}>
              {submitting ? <p role="status" className="py-2.5 text-sm text-[#6B6B65]">Signing in…</p> : <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google sign-in failed. Try again.')}
                useOneTap={false}
                theme="outline"
                shape="rectangular"
                size="large"
                width="240"
                text="continue_with"
              />}
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          </div>
          <Link to="/government/login" className="flex min-h-14 items-center justify-between gap-3 border-t border-[#E5E8DF] bg-[#F8F9F5] px-6 py-3 text-sm font-medium text-[#4A6E57] transition-colors hover:bg-[#EFF3EB] sm:px-8">
            Government portal <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
};
