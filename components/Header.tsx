
import React, { useState, useRef, useEffect } from 'react';
import { Notification, UserProfile, PortalSettings } from '../types';
import { UserRole } from '../pages/Login';

interface HeaderProps {
  onLogout: () => void;
  isSupabaseAvailable?: boolean;
  notifications: Notification[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  profile: UserProfile | null;
  portalSettings: PortalSettings;
  userRole: UserRole | null;
  onMenuToggle: () => void;
}

const Header: React.FC<HeaderProps> = ({ onLogout, isSupabaseAvailable = true, notifications, markAsRead, markAllAsRead, profile, portalSettings, userRole, onMenuToggle }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="no-print h-20 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 md:px-8 sticky top-0 z-50 shadow-sm transition-colors">
      <div className="flex items-center space-x-3 md:space-x-6">
        <button 
          onClick={onMenuToggle}
          className="p-2 lg:hidden text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" /></svg>
        </button>

        <div className="w-8 h-8 md:w-10 md:h-10 bg-slate-50 dark:bg-slate-900 rounded-lg md:rounded-xl flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-700">
           {portalSettings.home_logo_url ? (
             <img src={portalSettings.home_logo_url} className="max-h-full max-w-full object-contain" alt="Header Logo" />
           ) : (
             <div className="text-primary font-black text-sm md:text-lg">S</div>
           )}
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[8px] md:text-[10px] text-slate-400 font-black uppercase tracking-widest leading-none mb-1 truncate">{portalSettings.slogan}</span>
          <span className="text-xs md:text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight truncate">
            {portalSettings.company_name}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2 md:space-x-6">
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2.5 md:p-3 rounded-xl md:rounded-2xl bg-slate-50 dark:bg-slate-900 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all relative group"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            {unreadCount > 0 && <span className="absolute top-1 right-1 md:top-2 md:right-2 w-3.5 h-3.5 md:w-4 md:h-4 bg-red-500 text-white text-[7px] md:text-[8px] font-black flex items-center justify-center rounded-full border-2 border-white">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div className="fixed md:absolute top-20 right-4 left-4 md:top-full md:left-auto md:right-0 md:mt-4 w-auto md:w-96 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-[1.5rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp z-[200]">
               <div className="p-4 md:p-6 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
                  <h4 className="text-[10px] font-black uppercase tracking-widest">System Alerts</h4>
                  {unreadCount > 0 && <span className="text-[8px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full">{unreadCount} New</span>}
               </div>
               <div className="max-h-[70vh] md:max-h-[400px] overflow-y-auto no-scrollbar divide-y dark:divide-slate-700">
                  {notifications.map(n => (
                    <div 
                      key={n.id} 
                      onClick={() => markAsRead(n.id)}
                      className={`p-5 md:p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-all ${!n.isRead ? 'bg-emerald-50/10' : ''}`}
                    >
                       <p className="text-xs font-black text-slate-900 dark:text-white uppercase leading-tight mb-1">{n.title}</p>
                       <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2 md:mb-3 font-medium leading-relaxed">{n.message}</p>
                       {n.urdu_message && <p className="urdu-font text-sm md:text-sm text-emerald-600 mb-2 md:mb-3 leading-relaxed text-right">{n.urdu_message}</p>}
                       <p className="text-[8px] text-slate-300 uppercase font-black tracking-widest">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <div className="p-12 text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">No Alerts Transmitted</div>
                  )}
               </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="text-right hidden sm:block">
             <p className="text-xs font-black text-slate-900 dark:text-white uppercase leading-none">
               {profile?.full_name || 'System User'}
             </p>
             <p className={`text-[8px] font-black uppercase tracking-widest mt-1 ${userRole === 'ADMIN' ? 'text-emerald-500' : 'text-slate-400'}`}>
               {userRole || 'Member'}
             </p>
          </div>
          <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-slate-100 dark:bg-slate-700 border-2 border-white dark:border-slate-600 shadow-sm overflow-hidden flex items-center justify-center">
             {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Profile" /> : <div className="w-full h-full bg-primary/10 text-primary flex items-center justify-center font-black">?</div>}
          </div>
        </div>

        <button onClick={onLogout} className="px-3 md:px-5 py-2 md:py-2.5 text-[8px] md:text-[10px] font-black uppercase tracking-widest text-red-600 border border-red-100 dark:border-red-900/30 rounded-lg md:rounded-xl hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">Exit</button>
      </div>
    </header>
  );
};

export default Header;
