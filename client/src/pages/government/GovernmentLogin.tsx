import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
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
    <section className="w-full max-w-sm bg-white border border-[#E6D8C3] rounded-2xl p-6 sm:p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <img src="/government-logo.png" alt="Andhra Pradesh government emblem" width={64} height={72} className="h-[72px] w-16 shrink-0 object-contain" />
        <h1 className="text-xl font-semibold">Government portal</h1>
      </div>
      {error && <p ref={errorRef} tabIndex={-1} role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label htmlFor="government-email" className="block text-sm font-semibold mb-2">Email</label><input id="government-email" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} disabled={submitting || isLoading} className="w-full min-h-11 rounded-lg border border-[#C2A68C] px-3 focus:outline-[#3F654C]" /></div>
        <div><label htmlFor="government-password" className="block text-sm font-semibold mb-2">Password</label><input id="government-password" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} disabled={submitting || isLoading} className="w-full min-h-11 rounded-lg border border-[#C2A68C] px-3 focus:outline-[#3F654C]" /></div>
        <button disabled={submitting || isLoading} className="w-full min-h-11 bg-[#3F654C] text-white font-semibold rounded-lg hover:bg-[#31513C] disabled:opacity-60 inline-flex items-center justify-center gap-2">{submitting && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />}{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <Link to="/login" className="mt-4 inline-flex min-h-11 items-center text-sm text-[#3F654C] underline underline-offset-4">Citizen sign-in</Link>
    </section>
  </main>;
};
