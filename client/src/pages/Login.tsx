import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getAuthDestination } from '../utils/authNavigation';
import { useAuth } from '../context/AuthContext';

type Mode = 'signin' | 'signup';

export const Login: React.FC = () => {
  const { loginWithGoogleToken, loginWithEmailPassword, register, isLoading } = useAuth();

  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get('mode') === 'signup' ? 'signup' : 'signin';
  const destination = getAuthDestination('?' + params.toString());
  const setMode = (next: Mode) => {
    setParams((current) => { current.set('mode', next); return current; }, { replace: true });
    setError('');
  };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (credentialResponse.credential) {
      setError('');
      try {
        await loginWithGoogleToken(credentialResponse.credential);
      } catch {
        setError('Google sign-in could not be completed. Try again or use email.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        await register(name.trim(), email.trim(), password);
      } else {
        await loginWithEmailPassword(email.trim(), password);
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (mode === 'signin' ? 'Invalid email or password.' : 'Registration failed. Please try again.');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === 'signin' ? 'signup' : 'signin');
  };

  return (
    <div style={styles.page}>
      <div style={styles.card} className="auth-card">
        <Link to="/" className="self-start text-sm text-[#3F654C] underline mb-5">Back to Civic Sense</Link>
        {/* Logo + Brand */}
        <div style={styles.brand}>
          <div style={styles.logoRing}>
            <ShieldCheck size={22} color="#5D866C" strokeWidth={2.2} />
          </div>
          <h1 style={styles.appName}>Civic Sense</h1>
        </div>

        {/* Heading */}
        <h2 style={styles.heading}>
          {mode === 'signin' ? 'Welcome back' : 'Create your account'}
        </h2>
        <p style={styles.subheading}>
          {mode === 'signin'
            ? (destination.includes('action=report') ? 'Sign in to start your report. You will return to the reporting form.' : destination.startsWith('/issue/') ? 'Sign in to return to this report.' : 'Sign in to browse community reports')
            : (destination.includes('action=report') ? 'Create an account, then continue your report.' : 'Create an account to participate in your community')}
        </p>

        {/* Tab Toggle */}
        <div style={styles.tabs}>
          <button
            id="tab-signin"
            aria-pressed={mode === 'signin'}
            style={{ ...styles.tab, ...(mode === 'signin' ? styles.tabActive : {}) }}
            onClick={() => { setMode('signin'); setError(''); }}
            type="button"
          >
            Sign In
          </button>
          <button
            id="tab-signup"
            aria-pressed={mode === 'signup'}
            style={{ ...styles.tab, ...(mode === 'signup' ? styles.tabActive : {}) }}
            onClick={() => { setMode('signup'); setError(''); }}
            type="button"
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === 'signup' && (
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="field-name">Full Name</label>
              <input
                id="field-name"
                type="text"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={styles.input}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="field-email">Email</label>
            <input
              id="field-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              autoComplete="email"
              required
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="field-password">Password</label>
            <div style={styles.passwordWrapper}>
              <input
                id="field-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ ...styles.input, paddingRight: '44px' }}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                minLength={mode === 'signup' ? 6 : undefined}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword
                  ? <EyeOff size={16} color="#9CA3AF" />
                  : <Eye size={16} color="#9CA3AF" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div role="alert" style={styles.errorBanner}>
              <AlertCircle size={14} color="#DC2626" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <button
            id="btn-submit"
            type="submit"
            disabled={submitting || isLoading}
            style={{
              ...styles.submitBtn,
              opacity: submitting || isLoading ? 0.7 : 1,
              cursor: submitting || isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting
              ? 'Please wait…'
              : mode === 'signin'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        {/* Divider */}
        <div style={styles.divider}>
          <div style={styles.dividerLine} />
          <span style={styles.dividerText}>or continue with</span>
          <div style={styles.dividerLine} />
        </div>

        {/* Google Sign-In */}
        <div style={styles.googleWrapper}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google Sign-In failed. Please try again.')}
            useOneTap={false}
            theme="outline"
            shape="rectangular"
            size="large"
            width="320"
            text={mode === 'signup' ? 'signup_with' : 'signin_with'}
          />
        </div>

        <p className="text-xs text-gray-600 mb-4">Reports and photos are visible to other signed-in residents. <Link to="/#data-visibility" className="underline text-[#3F654C]">Read data guidance</Link></p>

        {/* Footer toggle */}
        <p style={styles.footerText}>
          {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
          <button
            id="btn-toggle-mode"
            type="button"
            onClick={toggleMode}
            style={styles.linkBtn}
          >
            {mode === 'signin' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};

/* ─── Inline styles – clean white aesthetic ─── */
const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F9FAFB',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 8px 32px rgba(0,0,0,0.08)',
    padding: '40px 36px 32px',
    width: '100%',
    maxWidth: '400px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0px',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '20px',
  },
  logoRing: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    border: '1.5px solid #D1FAE5',
    backgroundColor: '#F0FDF4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: '17px',
    fontWeight: 700,
    color: '#111827',
    margin: 0,
    letterSpacing: '-0.3px',
  },
  heading: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#111827',
    margin: '0 0 6px',
    textAlign: 'center',
    letterSpacing: '-0.4px',
  },
  subheading: {
    fontSize: '13.5px',
    color: '#6B7280',
    margin: '0 0 24px',
    textAlign: 'center',
  },
  tabs: {
    display: 'flex',
    backgroundColor: '#F3F4F6',
    borderRadius: '8px',
    padding: '3px',
    width: '100%',
    marginBottom: '24px',
  },
  tab: {
    flex: 1,
    padding: '10px 0',
    minHeight: '44px',
    fontSize: '13.5px',
    fontWeight: 500,
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    background: 'transparent',
    color: '#6B7280',
    transition: 'all 0.18s ease',
    fontFamily: 'inherit',
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    color: '#111827',
    fontWeight: 600,
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  form: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#374151',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    fontSize: '14px',
    border: '1.5px solid #E5E7EB',
    borderRadius: '8px',
    color: '#111827',
    backgroundColor: '#FAFAFA',
    transition: 'border-color 0.15s ease',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  passwordWrapper: {
    position: 'relative',
    width: '100%',
  },
  eyeBtn: {
    position: 'absolute',
    right: '2px',
    width: '44px',
    height: '44px',
    justifyContent: 'center',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0',
    display: 'flex',
    alignItems: 'center',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '7px',
    padding: '9px 12px',
    fontSize: '13px',
    color: '#DC2626',
    lineHeight: 1.4,
  },
  submitBtn: {
    width: '100%',
    padding: '11px',
    fontSize: '14.5px',
    fontWeight: 600,
    backgroundColor: '#4A6E57',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background-color 0.18s ease',
    fontFamily: 'inherit',
    marginTop: '4px',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    margin: '20px 0',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: '12.5px',
    color: '#6B7280',
    whiteSpace: 'nowrap',
    fontWeight: 400,
  },
  googleWrapper: {
    display: 'flex',
    justifyContent: 'center',
    width: '100%',
    marginBottom: '20px',
  },
  footerText: {
    fontSize: '13px',
    color: '#6B7280',
    margin: 0,
    textAlign: 'center',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#3F654C',
    fontWeight: 600,
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
    fontFamily: 'inherit',
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  },
};
