
import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabase';

interface SettingsProps {
  profile: UserProfile | null;
  isSupabaseAvailable: boolean;
}

const Settings: React.FC<SettingsProps> = ({ profile, isSupabaseAvailable }) => {
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setAvatarUrl(profile.avatar_url || '');
    }
  }, [profile]);

  const compressAndSetImage = (file: File) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 250; 
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.8));
      };
    };
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || isUpdating) return;
    
    setIsUpdating(true);
    setStatus(null);

    try {
      // 1. Update Authentication Identity (Metadata)
      const { error: authError } = await supabase.auth.updateUser({
        data: { 
          full_name: fullName.trim(),
          avatar_url: avatarUrl 
        }
      });
      
      if (authError) throw authError;

      // 2. Synchronize with the Member Registry
      // This will only work if the user has a record in the 'members' table
      // The SQL policies provided ensure the user can update their own record
      const { error: memberError } = await supabase
        .from('members')
        .update({ 
          avatar_url: avatarUrl,
          name: fullName.trim() // Keep name in sync
        })
        .eq('user_id', profile.id);

      // If memberError occurs, it might be because the user hasn't registered a bike committee yet
      if (memberError && memberError.code !== 'PGRST116') {
        console.warn("Registry sync skipped or failed:", memberError.message);
      }
      
      setStatus({ 
        type: 'success', 
        message: 'Identity Protocol Updated Successfully. Synchronizing portal...' 
      });

      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (err: any) {
      console.error("Profile Save Error:", err);
      setStatus({ 
        type: 'error', 
        message: err.message || 'Identity Synchronization Failure.' 
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24 animate-slideUp">
      <div className="space-y-2">
        <h1 className="text-4xl font-black uppercase text-slate-900 dark:text-white tracking-tighter">Account Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium italic">Manage your corporate identity and preferences</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-[3rem] border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
        <div className="p-8 md:p-12">
          <form onSubmit={handleUpdateProfile} className="space-y-12">
            
            <div className="flex flex-col md:flex-row items-center gap-10">
              <div className="relative group">
                <div className="w-40 h-40 rounded-[2.5rem] bg-slate-100 dark:bg-slate-900 border-4 border-slate-50 dark:border-slate-700 shadow-inner overflow-hidden flex items-center justify-center transition-all hover:scale-105">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-700 text-slate-400">
                      <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                    </div>
                  )}
                </div>
                <label className="absolute bottom-2 right-2 p-3 bg-emerald-600 text-white rounded-2xl shadow-lg cursor-pointer hover:bg-emerald-700 transition-all active:scale-90 border-4 border-white dark:border-slate-800">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && compressAndSetImage(e.target.files[0])} />
                </label>
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Profile Picture</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed uppercase font-bold tracking-widest text-[10px]">Visible in live draw and ledger records</p>
                {avatarUrl && <button type="button" onClick={() => setAvatarUrl('')} className="text-[10px] font-black text-red-500 uppercase tracking-widest mt-2 hover:underline">Revoke Picture</button>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-50 dark:border-slate-700">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Full Display Name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-700 focus:border-emerald-500 outline-none transition-all font-bold text-sm dark:text-white" />
              </div>
              <div className="space-y-2 opacity-50">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Account Email (Static)</label>
                <input type="email" value={profile?.email || ''} disabled className="w-full px-6 py-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-not-allowed font-bold text-sm text-slate-500" />
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-8 border-t border-slate-50 dark:border-slate-700">
              <div className="flex items-center gap-4">
                {status && (
                  <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest animate-pulse ${status.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                    {status.message}
                  </div>
                )}
              </div>
              <button type="submit" disabled={isUpdating || !fullName} className="w-full md:w-auto px-16 py-6 bg-emerald-600 text-white font-black rounded-3xl shadow-xl hover:bg-emerald-700 transition-all active:scale-95 uppercase tracking-widest text-xs disabled:opacity-50">
                {isUpdating ? 'Authorizing Sync...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
