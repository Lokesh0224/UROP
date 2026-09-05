import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { ShieldAlert, Sparkles, CheckCircle, ArrowRight, UserCheck, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Login: React.FC = () => {
  const { loginWithGoogleToken, loginDemoUser, isLoading } = useAuth();
  const [demoName, setDemoName] = useState('Alex Morgan');
  const [demoEmail, setDemoEmail] = useState('citizen@civicsense.org');
  const [showDemoCustomizer, setShowDemoCustomizer] = useState(false);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (credentialResponse.credential) {
      await loginWithGoogleToken(credentialResponse.credential);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative background shapes */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-[#5D866C]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#E6D8C3] rounded-full blur-3xl pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center space-y-4">
        {/* Brand Icon */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#5D866C] text-white shadow-xl mb-2 border-2 border-white/40">
          <ShieldAlert className="w-10 h-10" />
        </div>

        <h2 className="text-3xl font-extrabold text-[#2B2B28] tracking-tight">
          Welcome to Civic Sense
        </h2>
        <p className="text-sm text-[#6B6B65] max-w-sm mx-auto">
          Empowering citizens to geotag civic issues, track community severity, and upvote transparently.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-[#E6D8C3] py-8 px-6 shadow-2xl rounded-3xl border border-[#C2A68C] space-y-6">
          {/* Feature Highlights */}
          <div className="bg-[#F5F5F0] p-4 rounded-2xl border border-[#C2A68C] space-y-2 text-xs text-[#2B2B28]">
            <div className="flex items-center space-x-2 font-bold text-[#5D866C]">
              <Sparkles className="w-4 h-4" />
              <span>Annual Community Quota Rules</span>
            </div>
            <ul className="space-y-1.5 text-[#6B6B65] pl-1">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
                <span>10 Geotagged Issue Posts per user per year</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
                <span>10 Upvotes per user per year</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
                <span>Cascading Country $\rightarrow$ Locality location filters</span>
              </li>
            </ul>
          </div>

          {/* Authentication Options */}
          <div className="space-y-4">
            {/* Real Google OAuth Button */}
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => console.log('Google Sign-In Failed')}
                useOneTap
                theme="filled_blue"
                shape="pill"
                text="signin_with"
              />
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#C2A68C]"></div>
              <span className="flex-shrink mx-4 text-xs font-semibold text-[#6B6B65]">
                OR QUICK DEMO LOGIN
              </span>
              <div className="flex-grow border-t border-[#C2A68C]"></div>
            </div>

            {/* Instant Demo Login Button */}
            <button
              onClick={() => loginDemoUser(demoName, demoEmail)}
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-[#5D866C] hover:bg-[#4A6E57] text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 border border-[#4A6E57] transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <UserCheck className="w-5 h-5" />
              <span>Continue as Demo Google User</span>
            </button>

            {/* Demo User Customizer Toggle */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowDemoCustomizer(!showDemoCustomizer)}
                className="text-xs text-[#5D866C] font-semibold underline hover:text-[#4A6E57]"
              >
                {showDemoCustomizer ? 'Hide Demo Customizer' : 'Customize Demo Account Identity'}
              </button>

              {showDemoCustomizer && (
                <div className="mt-3 p-3 bg-[#F5F5F0] rounded-xl border border-[#C2A68C] space-y-2 text-left">
                  <div>
                    <label className="block text-[10px] font-bold text-[#6B6B65]">Demo Display Name</label>
                    <input
                      type="text"
                      value={demoName}
                      onChange={(e) => setDemoName(e.target.value)}
                      className="w-full bg-white border border-[#C2A68C] rounded-lg px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#6B6B65]">Demo Email</label>
                    <input
                      type="text"
                      value={demoEmail}
                      onChange={(e) => setDemoEmail(e.target.value)}
                      className="w-full bg-white border border-[#C2A68C] rounded-lg px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
