
import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { PortalSettings } from '../types';

export type UserRole = 'ADMIN' | 'USER';

interface LoginProps {
  onLogin: (role: UserRole) => void;
  portalSettings?: PortalSettings;
}

const Login: React.FC<LoginProps> = ({ onLogin, portalSettings }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isLoginMode) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (authError) {
          if (authError.message === 'Invalid login credentials') {
            throw new Error("Ghalat Credentials! If you haven't registered yet, please use the Register tab first.");
          }
          throw authError;
        }

        if (authData.user) {
          let userRole = authData.user.user_metadata?.role as UserRole;
          
          // Force check for hardcoded admin
          if (authData.user.email === 'admin@gmail.com' && userRole !== 'ADMIN') {
            await supabase.auth.updateUser({
              data: { role: 'ADMIN', full_name: 'Master Admin' }
            });
            userRole = 'ADMIN';
          }

          onLogin(userRole || 'USER');
        }
      } else {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { 
            data: { 
              full_name: fullName,
              role: email === 'admin@gmail.com' ? 'ADMIN' : 'USER' 
            } 
          },
        });

        if (signUpError) throw signUpError;

        if (signUpData.user) {
          if (signUpData.session) {
            onLogin(email === 'admin@gmail.com' ? 'ADMIN' : 'USER');
          } else {
            alert("Registration Successful! Please check your email for a verification link if required.");
            setIsLoginMode(true);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Access Denied: Connection failure.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminRecovery = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please login first to recover access.");
      
      const { error } = await supabase.auth.updateUser({
        data: { role: 'ADMIN' }
      });
      
      if (error) throw error;
      alert("Admin Role Restored! Please Logout and Login again to refresh your session.");
      window.location.reload();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const companyName = portalSettings?.company_name || 'KK Corporation Faisalabad';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 selection:bg-emerald-100 selection:text-emerald-900">
      <div className="w-full max-w-[1100px] bg-white rounded-[3.5rem] shadow-2xl flex flex-col lg:flex-row overflow-hidden border border-white relative">
        {/* Left Side: Brand Identity (Corporate Visuals) */}
        <div className="hidden lg:flex w-[45%] bg-slate-900 p-16 flex-col justify-between text-white relative">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px]"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-14">
              <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/40 overflow-hidden">
                {portalSettings?.admin_logo_url ? (
                  <img src={portalSettings.admin_logo_url} className="w-full h-full object-cover" alt="Logo" />
                ) : (
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                )}
              </div>
              <div>
                <h1 className="text-xl font-black uppercase tracking-widest">{companyName}</h1>
                <p className="text-[9px] text-emerald-400 font-black uppercase tracking-[0.3em] mt-1">Official Registry</p>
              </div>
            </div>
            <h2 className="text-6xl font-black leading-[0.9] mb-8 tracking-tighter">
              Enterprise <br />
              <span className="text-emerald-500 italic">Financial</span> <br />
              Control.
            </h2>
            <p className="text-slate-400 text-lg max-w-sm font-medium leading-relaxed">
              Managing Pakistani Bike Committees with precision. Real-time draw verification, member ledgers, and secure financial infrastructure.
            </p>
          </div>
          
          <div className="relative z-10 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[8px] font-black uppercase text-emerald-500 mb-1">Status</p>
                <p className="text-xs font-bold">Encrypted Link</p>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[8px] font-black uppercase text-emerald-500 mb-1">Region</p>
                <p className="text-xs font-bold">Faisalabad, PK</p>
              </div>
            </div>
            <button 
              onClick={() => setShowRecovery(!showRecovery)}
              className="text-[10px] font-black uppercase text-slate-500 hover:text-white transition-colors tracking-widest flex items-center gap-2 group"
            >
              <span className="w-1 h-1 bg-slate-700 rounded-full group-hover:bg-emerald-500 transition-colors"></span>
              Admin Authorization Issues?
            </button>
          </div>
        </div>

        {/* Right Side: Authentication form */}
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center bg-white relative">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-12">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center overflow-hidden">
               {portalSettings?.admin_logo_url ? <img src={portalSettings.admin_logo_url} className="w-full h-full object-cover" /> : <div className="text-white font-black">K</div>}
            </div>
            <h1 className="text-sm font-black uppercase tracking-widest text-slate-900">{companyName}</h1>
          </div>

          <div className="max-w-md mx-auto w-full space-y-12">
            <div>
              <h3 className="text-5xl font-black text-slate-900 tracking-tighter leading-none mb-4">
                {isLoginMode ? 'Welcome Back' : 'Join Registry'}
              </h3>
              <p className="text-slate-500 font-medium text-lg italic">
                {isLoginMode ? 'Please enter your credentials to access the ERP.' : 'Create your digital identity to participate in schemes.'}
              </p>
            </div>

            <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] shadow-inner">
              <button 
                onClick={() => setIsLoginMode(true)}
                className={`flex-1 py-4 text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all duration-300 ${isLoginMode ? 'bg-white shadow-xl text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
              >
                System Sign In
              </button>
              <button 
                onClick={() => setIsLoginMode(false)}
                className={`flex-1 py-4 text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all duration-300 ${!isLoginMode ? 'bg-white shadow-xl text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Register Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-red-100 animate-shake flex items-center gap-3">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                  {error}
                </div>
              )}

              {showRecovery && (
                <div className="p-8 bg-emerald-50 border border-emerald-100 rounded-[2.5rem] space-y-4 animate-slideUp">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase leading-relaxed tracking-wider">
                    Administrative Recovery Protocol: If your role is incorrectly identified as standard User, execute the restore trigger below.
                  </p>
                  <button 
                    type="button"
                    onClick={handleAdminRecovery}
                    className="w-full py-4 bg-emerald-600 text-white text-[9px] font-black uppercase rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                  >
                    Force Restore Admin Role
                  </button>
                </div>
              )}

              {!isLoginMode && (
                <div className="space-y-2 group">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 transition-colors group-focus-within:text-emerald-500">Full Legal Name</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="e.g. Ali Ahmed" 
                      value={fullName} 
                      onChange={e => setFullName(e.target.value)} 
                      className="w-full px-7 py-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-900" 
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 group">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 transition-colors group-focus-within:text-emerald-500">Email Identifier</label>
                <div className="relative">
                  <input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full px-7 py-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-900" 
                    required 
                  />
                </div>
              </div>

              <div className="space-y-2 group">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 transition-colors group-focus-within:text-emerald-500">Security Password</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••••••" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    className="w-full px-7 py-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-900 pr-16" 
                    required 
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-emerald-500 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                    ) : (
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full py-6 bg-slate-900 text-white font-black rounded-3xl shadow-2xl hover:bg-emerald-600 transition-all duration-500 uppercase tracking-[0.3em] text-[11px] flex items-center justify-center gap-4 disabled:opacity-50 group"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      {isLoginMode ? 'Authorize Access' : 'Register Identity'}
                      <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </>
                  )}
                </button>
              </div>
            </form>
            
            <div className="text-center">
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-1">KK ERP • Faisalabad Division</p>
              <p className="text-[8px] font-bold text-slate-300 uppercase">Licensed to KK Corporation Faisalabad</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
