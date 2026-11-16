import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Building2, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const GovernmentLogin: React.FC = () => {
  const { loginWithGovernment, isLoading } = useAuth();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [error, setError] = useState(''), [submitting, setSubmitting] = useState(false);
  const lock = useRef(false), errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (lock.current) return;
    lock.current = true; setSubmitting(true); setError('');
    try { await loginWithGovernment(email.trim(), password); }
    catch (err) { setError(axios.isAxiosError(err) && err.response?.status === 429 ? 'Too many sign-in attempts. Please wait before trying again.' : 'Unable to sign in. Check your email and password and try again.'); }
    finally { lock.current = false; setSubmitting(false); }
  };
  return <main className="min-h-screen bg-[#F5F5F0] px-4 py-12 flex items-center justify-center text-[#2D2D2D]">
    <section className="w-full max-w-md bg-white border border-[#E6D8C3] rounded-2xl p-6 sm:p-8">
      <Building2 aria-hidden="true" className="w-8 h-8 text-[#3F654C] mb-5" />
      <h1 className="text-2xl font-semibold">Government portal</h1>
      <p className="mt-2 text-sm text-[#6B6B65]">Sign in to review reports and publish official updates.</p>
      {error && <p ref={errorRef} tabIndex={-1} role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={submit} className="mt-6 space-y-5">
        <div><label htmlFor="government-email" className="block text-sm font-semibold mb-2">Email</label><input id="government-email" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} disabled={submitting || isLoading} className="w-full min-h-11 rounded-lg border border-[#C2A68C] px-3 focus:outline-[#3F654C]" /></div>
        <div><label htmlFor="government-password" className="block text-sm font-semibold mb-2">Password</label><input id="government-password" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} disabled={submitting || isLoading} className="w-full min-h-11 rounded-lg border border-[#C2A68C] px-3 focus:outline-[#3F654C]" /></div>
        <button disabled={submitting || isLoading} className="w-full min-h-11 bg-[#3F654C] text-white font-semibold rounded-lg hover:bg-[#31513C] disabled:opacity-60 inline-flex items-center justify-center gap-2">{submitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />}{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-sm text-[#6B6B65]">For authorized government accounts. <Link to="/login" className="text-[#3F654C] underline underline-offset-4">Citizen sign-in</Link></p>
    </section>
  </main>;
};
