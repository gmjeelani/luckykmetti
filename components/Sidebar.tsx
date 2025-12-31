
import React from 'react';
import { ICONS } from '../constants';
import { UserRole } from '../pages/Login';
import { PortalSettings } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole: UserRole | null;
  portalSettings: PortalSettings;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, userRole, portalSettings, isOpen, onClose }) => {
  const commonItems = [
    { id: 'about_us', label: 'ہمارے بارے میں', eng: 'About Us', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    )},
    { id: 'settings', label: 'ترتیبات', eng: 'Settings', icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
    )},
  ];

  const adminItems = [
    { id: 'admin_dashboard', label: 'کمانڈ سینٹر', eng: 'Command Center', icon: (
       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
    )},
    { id: 'installments', label: 'لیجر', eng: 'Ledger', icon: ICONS.MONEY },
    { id: 'draw', label: 'قرعہ اندازی', eng: 'Lucky Draw', icon: ICONS.BIKE },
    ...commonItems
  ];

  const userItems = [
    { id: 'dashboard', label: 'ہوم', eng: 'Home', icon: ICONS.BIKE },
    { id: 'draw', label: 'لائیو قرعہ اندازی', eng: 'Live Draw', icon: ICONS.BIKE },
    { id: 'members', label: 'ممبرز', eng: 'Members', icon: ICONS.MEMBERS },
    ...commonItems
  ];

  const visibleItems = userRole === 'ADMIN' ? adminItems : userItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[110] lg:hidden animate-fadeIn"
          onClick={onClose}
        />
      )}

      <aside className={`no-print fixed inset-y-0 left-0 w-72 bg-secondary text-white z-[120] flex flex-col border-r border-slate-900 transition-transform duration-500 lg:static lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 overflow-hidden">
              {portalSettings.admin_logo_url ? <img src={portalSettings.admin_logo_url} className="max-h-full" alt="Logo" /> : ICONS.BIKE}
            </div>
            <div>
               <h1 className="text-sm font-black text-white uppercase tracking-tighter leading-none">{portalSettings.company_name}</h1>
               <p className="text-[8px] text-white/40 font-black uppercase tracking-widest mt-1">Enterprise ERP</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-slate-500 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <nav className="flex-1 py-8 px-4 space-y-2 overflow-y-auto custom-scrollbar">
          {visibleItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center px-6 py-4 rounded-2xl transition-all ${
                activeTab === item.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="mr-4">{item.icon}</span>
              <div className="text-left">
                <span className="block text-xs font-black uppercase tracking-widest">{item.eng}</span>
                <span className="block text-[10px] urdu-font opacity-60 leading-tight">{item.label}</span>
              </div>
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
