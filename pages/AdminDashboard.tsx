
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Member, MemberStatus, PortalSettings, Scheme, PaymentMethod, UserProfile, DrawRecord } from '../types';
import { supabase } from '../lib/supabase';
import SchemesManagement from './SchemesManagement';
import PaymentsManagement from './PaymentsManagement';

// Fixed UUID for singleton settings record as per Supabase Schema
const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

interface AdminDashboardProps {
  userRole: string | null;
  members: Member[];
  schemes: Scheme[];
  paymentMethods: PaymentMethod[];
  isSupabaseAvailable: boolean;
  portalSettings: PortalSettings;
  onUpdatePortal: (settings: PortalSettings) => void;
  onUpdateMemberStatus: (id: string, status: MemberStatus) => Promise<void>;
  refreshData: () => Promise<void>;
  draws: DrawRecord[];
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  userRole,
  members = [], 
  schemes = [],
  paymentMethods = [],
  onUpdatePortal,
  onUpdateMemberStatus,
  refreshData,
  portalSettings,
  draws = []
}) => {
  if (userRole !== 'ADMIN') {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-[3rem] border-4 border-dashed border-red-100 p-20 text-center animate-shake">
        <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter text-center">Clearance <br/> Violation</h2>
        <p className="text-red-500 font-bold mt-4 uppercase tracking-widest text-[10px]">Unauthorized access to restricted bureau</p>
      </div>
    );
  }

  const [activeTab, setActiveTab] = useState<'audit' | 'members_list' | 'schemes' | 'payments' | 'branding' | 'draw_config' | 'comms' | 'performance'>('performance');
  const [isSaving, setIsSaving] = useState(false);
  const [searchRegistry, setSearchRegistry] = useState('');
  
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [optimisticHiddenMemberIds, setOptimisticHiddenMemberIds] = useState<Set<string>>(new Set());
  
  const [brandForm, setBrandForm] = useState<PortalSettings>(portalSettings);
  const homeLogoRef = useRef<HTMLInputElement>(null);
  const adminLogoRef = useRef<HTMLInputElement>(null);
  const editMemberPhotoRef = useRef<HTMLInputElement>(null);

  // Performance Filters
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  // Broadcast State
  const [commsTargetType, setCommsTargetType] = useState<'ALL' | 'SPECIFIC' | 'WINNERS' | 'SPECIFIC_WINNER'>('ALL');
  const [commsRecipientId, setCommsRecipientId] = useState<string>('');
  const [commsEng, setCommsEng] = useState('');
  const [commsUrdu, setCommsUrdu] = useState('');
  const [commsType, setCommsType] = useState<'INFO' | 'SUCCESS' | 'WARNING'>('INFO');

  useEffect(() => { 
    setBrandForm(portalSettings); 
  }, [portalSettings]);

  // Performance Calculations
  const analytics = useMemo(() => {
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);

    let totalCollected = 0;
    members.forEach(m => {
      const scheme = schemes.find(s => s.id === m.schemeId);
      const fee = scheme?.monthlyFee || 7000;
      m.installments?.forEach(inst => {
        if (inst.status === 'PAID' && inst.paidDate) {
          const pDate = new Date(inst.paidDate);
          if (pDate >= from && pDate <= to) {
            totalCollected += fee;
          }
        }
      });
    });

    const winnersInRange = draws.filter(d => {
      const dDate = new Date(d.drawDate);
      return dDate >= from && dDate <= to;
    });

    let totalGivenValue = 0;
    winnersInRange.forEach(d => {
      const scheme = schemes.find(s => s.id === d.schemeId);
      if (scheme) {
        totalGivenValue += (scheme.monthlyFee * scheme.totalMonths);
      }
    });

    // Membership lists based on latest month status
    const currentMonth = new Date().getMonth() + 1;
    const paidList = members.filter(m => m.installments?.some(inst => inst.month === currentMonth && inst.status === 'PAID'));
    const unpaidList = members.filter(m => m.status === 'APPROVED' && !m.installments?.some(inst => inst.month === currentMonth && inst.status === 'PAID'));

    return {
      totalCollected,
      totalWinners: winnersInRange.length,
      totalGivenValue,
      paidList,
      unpaidList,
      currentMonthLabel: new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
    };
  }, [dateFrom, dateTo, members, schemes, draws]);

  const handlePrintUnpaid = () => {
    window.print();
  };

  const compressImage = (file: File, maxWidth: number, callback: (data: string) => void) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = maxWidth / img.width;
        canvas.width = maxWidth;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.7));
      };
    };
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || isSaving) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from('members').update({
        name: editingMember.name,
        father_name: editingMember.fatherName,
        phone: editingMember.phone,
        cnic: editingMember.cnic,
        token_number: editingMember.tokenNumber,
        avatar_url: editingMember.avatar_url
      }).eq('id', editingMember.id);
      
      if (error) throw error;
      await refreshData();
      setEditingMember(null);
      alert("✅ Member Registry Updated Successfully.");
    } catch (err: any) {
      alert(`Update Failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBrandingSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    
    try {
      const payload: any = {
        id: SETTINGS_ID, 
        company_name: brandForm.company_name,
        slogan: brandForm.slogan,
        primary_color: brandForm.primary_color || '#10b981',
        secondary_color: brandForm.secondary_color || '#0f172a',
        admin_logo_url: brandForm.admin_logo_url,
        home_logo_url: brandForm.home_logo_url,
        about_us_en: brandForm.about_us_en,
        about_us_ur: brandForm.about_us_ur,
        contact_email: brandForm.contact_email,
        contact_phone: brandForm.contact_phone,
        contact_address: brandForm.contact_address,
        whatsapp_enabled: brandForm.whatsapp_enabled,
        whatsapp_number: brandForm.whatsapp_number,
        show_whatsapp: brandForm.whatsapp_enabled,
        draw_countdown_seconds: brandForm.draw_countdown_seconds || 15,
        draw_animation_speed: brandForm.draw_animation_speed || 70,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('portal_settings')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single();

      if (error) throw error;
      
      onUpdatePortal(data as PortalSettings);
      await refreshData();
      alert("✅ Corporate Branding Synchronized Successfully.");
    } catch (err: any) {
      console.error("Sync Failure:", err);
      alert(`Sync Failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!commsEng && !commsUrdu) || isSaving) return;
    setIsSaving(true);

    try {
      const basePayload = {
        title: commsType === 'WARNING' ? 'Critical Alert' : commsType === 'SUCCESS' ? 'Protocol Update' : 'System Information',
        message: commsEng,
        urdu_message: commsUrdu,
        type: commsType,
        is_read: false,
        created_at: new Date().toISOString()
      };

      if (commsTargetType === 'ALL') {
        const { error } = await supabase.from('notifications').insert([{ ...basePayload, recipient_id: null }]);
        if (error) throw error;
      } else if (commsTargetType === 'SPECIFIC') {
        if (!commsRecipientId) throw new Error("Please select a recipient.");
        const { error } = await supabase.from('notifications').insert([{ ...basePayload, recipient_id: commsRecipientId }]);
        if (error) throw error;
      } else if (commsTargetType === 'WINNERS') {
        const winnerUserIds = members.filter(m => m.hasWon && m.user_id).map(m => m.user_id!);
        if (winnerUserIds.length === 0) throw new Error("No winners with linked accounts found.");
        const rows = winnerUserIds.map(uid => ({ ...basePayload, recipient_id: uid }));
        const { error } = await supabase.from('notifications').insert(rows);
        if (error) throw error;
      } else if (commsTargetType === 'SPECIFIC_WINNER') {
        if (!commsRecipientId) throw new Error("Please select a winner.");
        const { error } = await supabase.from('notifications').insert([{ ...basePayload, recipient_id: commsRecipientId }]);
        if (error) throw error;
      }

      setCommsEng(''); setCommsUrdu('');
      alert("✅ Notification Dispatched Successfully.");
      await refreshData();
    } catch (err: any) { 
      alert(`Broadcast Error: ${err.message}`); 
    } finally { 
      setIsSaving(false); 
    }
  };

  const confirmDeleteMember = async (targetId: string) => {
    if (!window.confirm("CRITICAL: Permanently purge this member from registry? This action cannot be undone.")) return;
    
    setOptimisticHiddenMemberIds(prev => new Set(prev).add(targetId));
    
    try {
      const { error } = await supabase
        .from('members')
        .delete()
        .eq('id', targetId);

      if (error) throw error;
      
      await refreshData();
      alert("✅ Member Successfully Removed from Registry.");
    } catch (err: any) {
      setOptimisticHiddenMemberIds(prev => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      console.error("Deletion Protocol Error:", err);
      alert(`❌ Deletion Failed: ${err.message}`);
    }
  };

  const filteredMembers = members.filter(m => !optimisticHiddenMemberIds.has(m.id) && (m.name?.toLowerCase().includes(searchRegistry.toLowerCase()) || m.tokenNumber?.includes(searchRegistry)));
  const pendingMembers = members.filter(m => m.status === MemberStatus.PENDING && !optimisticHiddenMemberIds.has(m.id));
  const winnersWithAccounts = members.filter(m => m.hasWon && m.user_id);
  const membersWithAccounts = members.filter(m => m.user_id);

  return (
    <div className="space-y-10 max-w-7xl mx-auto animate-slideUp pb-20 px-2 md:px-0">
      {/* Tab Navigation */}
      <div className="no-print flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-[2rem] w-full lg:w-fit overflow-x-auto no-scrollbar shadow-inner gap-1">
        {[
          { id: 'performance', label: 'Analytics' },
          { id: 'audit', label: 'Queue' },
          { id: 'members_list', label: 'Registry' },
          { id: 'schemes', label: 'Schemes' },
          { id: 'payments', label: 'Payments' },
          { id: 'branding', label: 'Branding' },
          { id: 'draw_config', label: 'Settings' },
          { id: 'comms', label: 'Broadcast' }
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-5 lg:px-8 py-3.5 rounded-[1.5rem] text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-white dark:bg-slate-700 shadow-lg text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-900'}`}>{tab.label}</button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] md:rounded-[4rem] border border-slate-100 dark:border-slate-700 shadow-2xl transition-all relative min-h-[500px]">
        
        {/* Analytics Tab */}
        {activeTab === 'performance' && (
          <div className="p-6 md:p-16 space-y-12 animate-slideUp">
            <div className="no-print flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
               <div>
                  <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Executive Analytics</h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Financial Performance & Audit Bureau</p>
               </div>
               <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 p-2 rounded-2xl border dark:border-slate-700">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black uppercase text-slate-400 ml-1">From</span>
                    <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-transparent border-none text-[10px] font-black dark:text-white outline-none p-1" />
                  </div>
                  <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 mx-2"></div>
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black uppercase text-slate-400 ml-1">To</span>
                    <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-transparent border-none text-[10px] font-black dark:text-white outline-none p-1" />
                  </div>
               </div>
            </div>

            <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="bg-slate-900 dark:bg-slate-950 p-8 rounded-[2.5rem] border-2 border-slate-800 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-[40px] group-hover:bg-emerald-500/20 transition-all"></div>
                  <p className="text-[9px] font-black uppercase text-emerald-500 tracking-[0.3em] mb-4">Total Collection</p>
                  <h3 className="text-4xl font-black text-white tracking-tighter">Rs. {analytics.totalCollected.toLocaleString()}</h3>
                  <div className="mt-6 flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                     <span className="text-[8px] font-bold text-slate-500 uppercase">Verified Cashflow</span>
                  </div>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border dark:border-slate-700 shadow-xl relative overflow-hidden group">
                  <p className="text-[9px] font-black uppercase text-blue-500 tracking-[0.3em] mb-4">Successful Draws</p>
                  <h3 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">{analytics.totalWinners} Winners</h3>
                  <div className="mt-6 flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                     <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Protocol Successions</span>
                  </div>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border dark:border-slate-700 shadow-xl relative overflow-hidden group">
                  <p className="text-[9px] font-black uppercase text-amber-500 tracking-[0.3em] mb-4">Disbursed Value</p>
                  <h3 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">Rs. {analytics.totalGivenValue.toLocaleString()}</h3>
                  <div className="mt-6 flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                     <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Asset Valuation</span>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
               {/* Unpaid List Section */}
               <div className="space-y-6">
                  <div className="flex justify-between items-end px-2">
                     <div className="space-y-1">
                        <h4 className="text-lg font-black uppercase tracking-tighter dark:text-white">Pending Dues <span className="text-amber-500 text-sm ml-2">{analytics.unpaidList.length}</span></h4>
                        <p className="urdu-font text-amber-500 text-xl font-bold leading-none">بقایاجات والے ممبران</p>
                     </div>
                     <button onClick={handlePrintUnpaid} className="no-print p-3 bg-slate-50 dark:bg-slate-900 text-slate-400 hover:text-emerald-500 rounded-xl transition-all flex items-center gap-2 group border border-transparent hover:border-emerald-500/20">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                        <span className="text-[9px] font-black uppercase tracking-widest">Print Report</span>
                     </button>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-[2.5rem] border dark:border-slate-800 overflow-hidden divide-y dark:divide-slate-800 shadow-inner">
                     {analytics.unpaidList.length > 0 ? analytics.unpaidList.map(m => (
                       <div key={m.id} className="p-6 flex items-center justify-between hover:bg-white dark:hover:bg-slate-800 transition-all group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 overflow-hidden flex-shrink-0 border dark:border-slate-700">
                                {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-black text-slate-400">?</div>}
                             </div>
                             <div>
                                <p className="text-xs font-black uppercase text-slate-900 dark:text-white group-hover:text-amber-500 transition-colors">{m.name}</p>
                                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Token #{m.tokenNumber} • {m.phone}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-2">
                             <a 
                               href={`https://wa.me/${m.phone?.replace(/[^0-9]/g, '')}?text=Assalam-o-Alaikum ${m.name}, This is a friendly reminder from ${portalSettings.company_name} regarding your pending installment for ${analytics.currentMonthLabel}. Please clear your dues at your earliest convenience.`} 
                               target="_blank" 
                               title="Direct WhatsApp"
                               className="p-3 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20 active:scale-90 transition-all"
                             >
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.407 3.481 2.241 2.242 3.477 5.23 3.476 8.411-.003 6.557-5.338 11.892-11.893 11.892-1.987-.001-3.939-.499-5.672-1.447l-6.211 1.663zm11.39-20.922c-5.182 0-9.4 4.218-9.403 9.402 0 1.962.614 3.78 1.664 5.28l-.16.58-.585 2.139 2.19-.586.58-.155c1.428.872 3.076 1.334 4.755 1.335h.004c5.181 0 9.4-4.218 9.402-9.402.001-2.511-.976-4.871-2.753-6.649-1.776-1.777-4.137-2.754-6.649-2.754zm5.111 13.047c-.28-.14-1.657-.818-1.913-.912-.256-.092-.442-.14-.629.14-.186.28-.722.912-.885 1.1-.162.186-.325.21-.605.07-.28-.14-1.183-.437-2.254-1.392-.833-.744-1.396-1.662-1.559-1.943-.163-.28-.018-.432.122-.571.127-.124.28-.326.42-.489.14-.163.186-.28.28-.466.094-.186.046-.35-.024-.49-.07-.14-.629-1.516-.862-2.074-.226-.546-.456-.472-.628-.48l-.534-.008c-.186 0-.489.07-.745.35-.256.28-.978.956-.978 2.33 0 1.375 1.001 2.703 1.14 2.89.14.186 1.97 3.008 4.773 4.217.666.287 1.187.459 1.592.587.669.213 1.278.183 1.758.11.536-.08 1.657-.676 1.89-.328.232.647.232 1.201.232 1.296.001.094-.07.28-.35.42z"/></svg>
                             </a>
                          </div>
                       </div>
                     )) : (
                       <div className="p-12 text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">No Overdue Members Identified</div>
                     )}
                  </div>
               </div>

               {/* Paid List Section */}
               <div className="space-y-6">
                  <div className="flex justify-between items-end px-2">
                     <div className="space-y-1">
                        <h4 className="text-lg font-black uppercase tracking-tighter dark:text-white">Cleared Members <span className="text-emerald-500 text-sm ml-2">{analytics.paidList.length}</span></h4>
                        <p className="urdu-font text-emerald-500 text-xl font-bold leading-none">کمیٹی جمع کروانے والے ممبران</p>
                     </div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-[2.5rem] border dark:border-slate-800 overflow-hidden divide-y dark:divide-slate-800 shadow-inner">
                     {analytics.paidList.length > 0 ? analytics.paidList.map(m => (
                       <div key={m.id} className="p-6 flex items-center justify-between group">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-xl bg-emerald-500/10 overflow-hidden flex-shrink-0 border border-emerald-500/20">
                                {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-black text-emerald-500">✓</div>}
                             </div>
                             <div>
                                <p className="text-xs font-black uppercase text-slate-900 dark:text-white">{m.name}</p>
                                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Token #{m.tokenNumber} • Clearance Verified</p>
                             </div>
                          </div>
                          <span className="text-[8px] font-black uppercase tracking-[0.2em] text-emerald-500 bg-emerald-500/10 px-3 py-1.5 rounded-full">Fulfilled</span>
                       </div>
                     )) : (
                       <div className="p-12 text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">No Clearances Logged for Current Period</div>
                     )}
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* Audit Tab */}
        {activeTab === 'audit' && (
          <div className="p-6 md:p-16 space-y-10 animate-slideUp">
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Verification Queue</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead className="text-[9px] uppercase font-black text-slate-400 border-b dark:border-slate-700">
                  <tr><th className="pb-6">Member Identity</th><th className="pb-6 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y dark:divide-slate-700">
                  {pendingMembers.map(m => (
                    <tr key={m.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="py-8">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-hidden border dark:border-slate-700 flex-shrink-0">
                             {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black">?</div>}
                           </div>
                           <div>
                              <div className="font-black uppercase text-base dark:text-white leading-none">{m.name}</div>
                              <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">S/O {m.fatherName}</div>
                           </div>
                        </div>
                      </td>
                      <td className="py-8 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => onUpdateMemberStatus(m.id, MemberStatus.APPROVED)} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-[9px] font-black uppercase shadow-lg shadow-emerald-500/10">Approve</button>
                          <button onClick={() => onUpdateMemberStatus(m.id, MemberStatus.BLOCKED)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-[9px] font-black uppercase shadow-lg shadow-red-500/10">Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pendingMembers.length === 0 && <tr><td colSpan={2} className="py-20 text-center text-slate-300 uppercase font-black text-[10px] tracking-widest">No Pending Applications</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Registry Tab */}
        {activeTab === 'members_list' && (
          <div className="p-6 md:p-16 space-y-10 animate-slideUp">
             <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Registry</h2>
                <input type="text" placeholder="Search..." value={searchRegistry} onChange={e => setSearchRegistry(e.target.value)} className="w-full md:w-64 p-3 bg-slate-50 dark:bg-slate-900 border dark:border-slate-700 rounded-xl outline-none font-bold text-[10px] dark:text-white focus:border-emerald-500 transition-all" />
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[700px]">
                  <thead className="text-[9px] uppercase font-black text-slate-400 border-b dark:border-slate-700">
                    <tr><th className="pb-6">Token</th><th className="pb-6">Identity</th><th className="pb-6 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y dark:divide-slate-700">
                    {filteredMembers.map(m => (
                      <tr key={m.id} className="hover:bg-slate-50/50 transition-all text-xs">
                        <td className="py-6 font-mono font-black text-emerald-600">#{m.tokenNumber}</td>
                        <td className="py-6">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-hidden border dark:border-slate-700 flex-shrink-0">
                                {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black">?</div>}
                              </div>
                              <div>
                                <div className="font-black uppercase dark:text-white leading-none">{m.name}</div>
                                <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">S/O {m.fatherName}</div>
                              </div>
                           </div>
                        </td>
                        <td className="py-6 text-right">
                           <div className="flex items-center justify-end gap-2">
                              <button onClick={() => setEditingMember(m)} className="p-2 text-slate-400 hover:text-emerald-500 bg-slate-50 dark:bg-slate-900 rounded-lg transition-all"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                              <button onClick={() => confirmDeleteMember(m.id)} className="p-2 text-slate-300 hover:text-red-500 bg-slate-50 dark:bg-slate-900 rounded-lg transition-all"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                           </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
             </div>
          </div>
        )}

        {editingMember && (
          <div className="no-print fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[400] flex items-center justify-center p-4 animate-fadeIn overflow-y-auto">
             <form onSubmit={handleUpdateMember} className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 md:p-12 w-full max-w-xl shadow-2xl border dark:border-slate-800 space-y-8 animate-scaleIn">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-black uppercase tracking-tighter dark:text-white">Modify Member Registry</h2>
                  <button type="button" onClick={() => setEditingMember(null)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>

                <div className="flex flex-col items-center space-y-4">
                  <div 
                    onClick={() => editMemberPhotoRef.current?.click()}
                    className="w-32 h-32 rounded-[2rem] bg-slate-50 dark:bg-slate-800 border-4 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden cursor-pointer hover:border-emerald-500 transition-all group relative"
                  >
                    {editingMember.avatar_url ? (
                      <img src={editingMember.avatar_url} className="w-full h-full object-cover" alt="Member Photo" />
                    ) : (
                      <div className="text-center opacity-30">
                        <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-[10px] font-black text-white uppercase tracking-widest">Update Photo</span>
                    </div>
                  </div>
                  <input 
                    ref={editMemberPhotoRef} 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => e.target.files?.[0] && compressImage(e.target.files[0], 300, (data) => setEditingMember({...editingMember, avatar_url: data}))} 
                    className="hidden" 
                  />
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Registry Identity Visual</p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 tracking-widest ml-1">Legal Name</label><input type="text" value={editingMember.name} onChange={e => setEditingMember({...editingMember, name: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold dark:text-white text-xs outline-none focus:border-emerald-500" /></div>
                     <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 tracking-widest ml-1">Guardian Name</label><input type="text" value={editingMember.fatherName} onChange={e => setEditingMember({...editingMember, fatherName: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold dark:text-white text-xs outline-none focus:border-emerald-500" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 tracking-widest ml-1">Phone Line</label><input type="text" value={editingMember.phone} onChange={e => setEditingMember({...editingMember, phone: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-bold dark:text-white text-xs outline-none focus:border-emerald-500" /></div>
                     <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 tracking-widest ml-1">Registry Token</label><input type="text" value={editingMember.tokenNumber} onChange={e => setEditingMember({...editingMember, tokenNumber: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl font-mono font-black dark:text-white text-xs outline-none focus:border-emerald-500" /></div>
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="submit" disabled={isSaving} className="flex-[2] py-5 bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-2xl active:scale-95 transition-all">
                    {isSaving ? "Authorizing Sync..." : "Commit Registry Updates"}
                  </button>
                  <button type="button" onClick={() => setEditingMember(null)} className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl font-black uppercase tracking-widest text-[10px]">Abort</button>
                </div>
             </form>
          </div>
        )}

        {activeTab === 'schemes' && <div className="p-6 md:p-16 animate-slideUp"><SchemesManagement schemes={schemes} refreshData={refreshData} /></div>}
        {activeTab === 'payments' && <div className="p-6 md:p-16 animate-slideUp"><PaymentsManagement paymentMethods={paymentMethods} refreshData={refreshData} /></div>}
        
        {/* Branding Tab */}
        {activeTab === 'branding' && (
          <form onSubmit={handleBrandingSave} className="p-6 md:p-16 space-y-12 animate-slideUp">
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Branding Hub</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
               <div className="space-y-8">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500 border-b pb-2 border-emerald-500/10">Visual Identity</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <div className="flex justify-between items-center px-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Home Dashboard Logo</label>
                          {brandForm.home_logo_url && <button type="button" onClick={() => setBrandForm({...brandForm, home_logo_url: ''})} className="text-red-500 hover:text-red-600 p-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>}
                       </div>
                       <div onClick={() => homeLogoRef.current?.click()} className="w-full h-32 bg-slate-50 dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer overflow-hidden group relative">
                          {brandForm.home_logo_url ? <img src={brandForm.home_logo_url} className="h-full object-contain" /> : <div className="text-center opacity-30"><svg className="w-6 h-6 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg><p className="text-[8px] font-black uppercase">Upload</p></div>}
                       </div>
                       <input ref={homeLogoRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && compressImage(e.target.files[0], 400, (data) => setBrandForm({...brandForm, home_logo_url: data}))} className="hidden" />
                    </div>
                    <div className="space-y-3">
                       <div className="flex justify-between items-center px-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Login Screen Logo</label>
                          {brandForm.admin_logo_url && <button type="button" onClick={() => setBrandForm({...brandForm, admin_logo_url: ''})} className="text-red-500 hover:text-red-600 p-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>}
                       </div>
                       <div onClick={() => adminLogoRef.current?.click()} className="w-full h-32 bg-slate-50 dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer overflow-hidden group relative">
                          {brandForm.admin_logo_url ? <img src={brandForm.admin_logo_url} className="h-full object-contain" /> : <div className="text-center opacity-30"><svg className="w-6 h-6 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg><p className="text-[8px] font-black uppercase">Upload</p></div>}
                       </div>
                       <input ref={adminLogoRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && compressImage(e.target.files[0], 400, (data) => setBrandForm({...brandForm, admin_logo_url: data}))} className="hidden" />
                    </div>
                  </div>
               </div>

               <div className="space-y-8">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500 border-b pb-2 border-emerald-500/10">About & Mission Content</h3>
                  <div className="space-y-6">
                    <div className="space-y-1">
                       <div className="flex justify-between items-center px-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">About Us (English)</label>
                          {brandForm.about_us_en && <button type="button" onClick={() => setBrandForm({...brandForm, about_us_en: ''})} className="text-red-500 p-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>}
                       </div>
                       <textarea rows={3} value={brandForm.about_us_en} onChange={e => setBrandForm({...brandForm, about_us_en: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-xl font-medium dark:text-white border-2 border-transparent focus:border-emerald-500 outline-none text-[10px] leading-relaxed" placeholder="Corporate history and profile..." />
                    </div>
                    <div className="space-y-1">
                       <div className="flex justify-between items-center px-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Our Mission (Urdu)</label>
                          {brandForm.about_us_ur && <button type="button" onClick={() => setBrandForm({...brandForm, about_us_ur: ''})} className="text-red-500 p-1"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>}
                       </div>
                       <textarea rows={3} dir="rtl" value={brandForm.about_us_ur} onChange={e => setBrandForm({...brandForm, about_us_ur: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-xl font-bold dark:text-white border-2 border-transparent focus:border-emerald-500 outline-none text-base urdu-font leading-relaxed" placeholder="ہمارا مقصد اور مشن..." />
                    </div>
                  </div>
               </div>
            </div>

            <div className="pt-10 flex justify-center md:justify-end">
              <button type="submit" disabled={isSaving} className="w-full md:w-auto px-12 py-5 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-2xl tracking-[0.4em] active:scale-95 transition-all">
                {isSaving ? "Syncing..." : "Commit Branding Sync"}
              </button>
            </div>
          </form>
        )}

        {/* Draw Config Tab */}
        {activeTab === 'draw_config' && (
          <form onSubmit={handleBrandingSave} className="p-6 md:p-16 space-y-12 animate-slideUp">
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Draw Protocol</h2>
            <div className="p-8 bg-slate-50 dark:bg-slate-900 rounded-[2rem] border dark:border-slate-800 space-y-8">
               <div className="space-y-6">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 flex justify-between">Countdown Duration <span className="text-emerald-500">{brandForm.draw_countdown_seconds || 15}s</span></label>
                     <input type="range" min="5" max="60" value={brandForm.draw_countdown_seconds || 15} onChange={e => setBrandForm({...brandForm, draw_countdown_seconds: Number(e.target.value)})} className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 flex justify-between">Animation Velocity <span className="text-emerald-500">{brandForm.draw_animation_speed || 70}ms</span></label>
                     <input type="range" min="30" max="200" value={brandForm.draw_animation_speed || 70} onChange={e => setBrandForm({...brandForm, draw_animation_speed: Number(e.target.value)})} className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                  </div>
               </div>
            </div>
            <button type="submit" disabled={isSaving} className="px-10 py-5 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-xl tracking-[0.4em]">Commit Configuration</button>
          </form>
        )}

        {/* Broadcast Tab */}
        {activeTab === 'comms' && (
           <div className="p-6 md:p-16 space-y-10 animate-slideUp">
             <div className="flex justify-between items-center">
                <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter dark:text-white">Broadcast Center</h2>
                <span className="text-[10px] font-black bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 px-4 py-2 rounded-full uppercase tracking-widest">Global Comms</span>
             </div>
             
             <form onSubmit={sendNotification} className="bg-slate-50 dark:bg-slate-900 p-8 md:p-12 rounded-[2.5rem] border dark:border-slate-800 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Target Audience</label>
                      <select 
                        value={commsTargetType} 
                        onChange={e => {
                          setCommsTargetType(e.target.value as any);
                          setCommsRecipientId(''); 
                        }} 
                        className="w-full p-4 bg-white dark:bg-slate-800 rounded-xl border dark:border-slate-700 font-bold text-[10px] dark:text-white outline-none focus:border-emerald-500"
                      >
                        <option value="ALL">Global (All Members)</option>
                        <option value="SPECIFIC">Specific Member</option>
                        <option value="WINNERS">All Winners</option>
                        <option value="SPECIFIC_WINNER">Specific Winner</option>
                      </select>
                   </div>
                   
                   {(commsTargetType === 'SPECIFIC' || commsTargetType === 'SPECIFIC_WINNER') && (
                     <div className="space-y-2 animate-slideUp">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Select Identity</label>
                        <select 
                          required
                          value={commsRecipientId} 
                          onChange={e => setCommsRecipientId(e.target.value)} 
                          className="w-full p-4 bg-white dark:bg-slate-800 rounded-xl border dark:border-slate-700 font-bold text-[10px] dark:text-white outline-none focus:border-emerald-500"
                        >
                          <option value="">-- Choose Account --</option>
                          {(commsTargetType === 'SPECIFIC' ? membersWithAccounts : winnersWithAccounts).map(m => (
                            <option key={m.id} value={m.user_id}>{m.name} (#{m.tokenNumber})</option>
                          ))}
                        </select>
                     </div>
                   )}

                   <div className="space-y-2">
                      <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Priority Layer</label>
                      <select 
                        value={commsType} 
                        onChange={e => setCommsType(e.target.value as any)} 
                        className="w-full p-4 bg-white dark:bg-slate-800 rounded-xl border dark:border-slate-700 font-bold text-[10px] dark:text-white outline-none focus:border-emerald-500"
                      >
                        <option value="INFO">Information (Blue)</option>
                        <option value="SUCCESS">Success (Emerald)</option>
                        <option value="WARNING">Critical (Red)</option>
                      </select>
                   </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Message Content (English)</label>
                    <textarea 
                      rows={3} 
                      placeholder="Type important announcement here..." 
                      value={commsEng} 
                      onChange={e => setCommsEng(e.target.value)} 
                      className="w-full p-6 bg-white dark:bg-slate-800 rounded-2xl font-bold text-[11px] dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 border dark:border-slate-700 leading-relaxed" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">پیغام (اردو)</label>
                    <textarea 
                      rows={3} 
                      dir="rtl" 
                      placeholder="اردو میں پیغام ٹائپ کریں..." 
                      value={commsUrdu} 
                      onChange={e => setCommsUrdu(e.target.value)} 
                      className="w-full p-6 bg-white dark:bg-slate-800 rounded-2xl urdu-font text-lg font-bold dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 border dark:border-slate-700 leading-loose" 
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit" 
                    disabled={isSaving || (!commsEng && !commsUrdu)} 
                    className="w-full py-6 bg-slate-900 dark:bg-emerald-600 text-white rounded-2xl font-black uppercase text-[11px] tracking-[0.4em] active:scale-95 transition-all shadow-2xl disabled:opacity-50 flex items-center justify-center gap-4"
                  >
                    {isSaving ? (
                      <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                        Dispatch Broadcast Protocol
                      </>
                    )}
                  </button>
                </div>
             </form>
           </div>
        )}
      </div>

      {/* Printable Report Template */}
      <div className="print-only fixed inset-0 bg-white p-12 text-slate-900 z-[9999]">
         <div className="text-center border-b-4 border-slate-900 pb-8 mb-10">
            <h1 className="text-4xl font-black uppercase tracking-tighter mb-2">{portalSettings.company_name}</h1>
            <p className="text-lg font-bold text-slate-500 uppercase tracking-[0.2em]">{portalSettings.slogan}</p>
            <div className="mt-6 flex justify-between items-end border-t border-slate-100 pt-4">
               <div className="text-left">
                  <p className="text-[10px] font-black uppercase text-slate-400">Report Classification</p>
                  <p className="text-xl font-black uppercase">Pending Dues Register</p>
               </div>
               <div className="text-right">
                  <p className="text-[10px] font-black uppercase text-slate-400">Cycle Period</p>
                  <p className="text-xl font-black uppercase">{analytics.currentMonthLabel}</p>
               </div>
            </div>
         </div>

         <div className="space-y-4">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="bg-slate-100 border-y-2 border-slate-900">
                     <th className="p-4 text-[10px] font-black uppercase tracking-widest">Member Name</th>
                     <th className="p-4 text-[10px] font-black uppercase tracking-widest">S/O</th>
                     <th className="p-4 text-[10px] font-black uppercase tracking-widest">Token ID</th>
                     <th className="p-4 text-[10px] font-black uppercase tracking-widest">Phone Number</th>
                     <th className="p-4 text-[10px] font-black uppercase tracking-widest text-right">Status</th>
                  </tr>
               </thead>
               <tbody>
                  {analytics.unpaidList.map(m => (
                    <tr key={m.id} className="border-b border-slate-200">
                       <td className="p-4 font-black uppercase text-xs">{m.name}</td>
                       <td className="p-4 font-bold text-slate-600 text-xs">S/O {m.fatherName}</td>
                       <td className="p-4 font-mono font-black text-xs">#{m.tokenNumber}</td>
                       <td className="p-4 font-bold text-xs">{m.phone}</td>
                       <td className="p-4 text-right text-[10px] font-black uppercase text-amber-600">UNPAID</td>
                    </tr>
                  ))}
               </tbody>
            </table>

            {analytics.unpaidList.length === 0 && (
              <div className="py-20 text-center text-slate-400 uppercase font-black tracking-widest italic">
                All records verified. No pending dues detected.
              </div>
            )}
         </div>

         <div className="mt-20 grid grid-cols-2 gap-20">
            <div className="border-t-2 border-slate-900 pt-4 text-center">
               <p className="text-[10px] font-black uppercase tracking-widest">System Auditor Signature</p>
            </div>
            <div className="border-t-2 border-slate-900 pt-4 text-center">
               <p className="text-[10px] font-black uppercase tracking-widest">Administrative Approval</p>
            </div>
         </div>

         <div className="fixed bottom-12 left-12 right-12 text-center text-[8px] font-black text-slate-400 uppercase tracking-widest">
            Generated via {portalSettings.company_name} ERP • Faisalabad Division • {new Date().toLocaleString()}
         </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
