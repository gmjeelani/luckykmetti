
/* 
  SQL MIGRATION - ADMIN SECURITY PROTOCOL:
  -- Only Admins can delete payment gateways
  CREATE POLICY "Admins can delete payments" 
  ON public.payments 
  FOR DELETE 
  TO authenticated 
  USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'ADMIN');
*/

import React, { useState, useRef } from 'react';
import { PaymentMethod } from '../types';
import { supabase } from '../lib/supabase';

interface PaymentsManagementProps {
  paymentMethods: PaymentMethod[];
  refreshData: () => Promise<void>;
}

const PaymentsManagement: React.FC<PaymentsManagementProps> = ({ paymentMethods, refreshData }) => {
  const [showModal, setShowModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [optimisticHiddenIds, setOptimisticHiddenIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  // HELPER: Robust Error Parser
  const parseError = (err: any): string => {
    if (!err) return "Protocol Failure";
    if (typeof err === 'string') return err;
    if (err.message) return err.message;
    try { return JSON.stringify(err); } catch { return "Sync Error"; }
  };

  const initialFormState = {
    bankName: '',
    holderName: '',
    accountNumber: '',
    iban: '',
    logo: ''
  };

  const [formData, setFormData] = useState(initialFormState);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { 
        alert("File too large. Please use an icon under 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const openEdit = (p: PaymentMethod) => {
    setEditingId(p.id);
    setFormData({
      bankName: p.bankName,
      holderName: p.holderName,
      accountNumber: p.accountNumber,
      iban: p.iban || '',
      logo: p.logo
    });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditingId(null);
    setFormData(initialFormState);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    
    try {
      const payload = {
        bank_name: formData.bankName.trim(),
        holder_name: formData.holderName.trim(),
        account_number: formData.accountNumber.trim(),
        iban: formData.iban.trim() || '',
        logo: formData.logo || 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png'
      };

      if (editingId) {
        const { error } = await supabase.from('payments').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('payments').insert([payload]);
        if (error) throw error;
      }
      
      await refreshData();
      setShowModal(false);
      setFormData(initialFormState);
      setEditingId(null);
      alert(editingId ? `✅ ${payload.bank_name} Gateway Updated Successfully.` : "✅ New Payment Gateway Authorized.");
    } catch (err: any) {
      alert(`❌ Sync Error: ${parseError(err)}`);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    const targetId = deleteConfirmId;
    setDeleteConfirmId(null);
    setDeletingId(targetId);

    setOptimisticHiddenIds(prev => new Set(prev).add(targetId));

    try {
      const { error } = await supabase.from('payments').delete().eq('id', targetId);
      if (error) throw error;
      await refreshData();
    } catch (err: any) {
      setOptimisticHiddenIds(prev => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      alert(`❌ Access Denied: ${parseError(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredMethods = paymentMethods.filter(p => !optimisticHiddenIds.has(p.id));

  return (
    <div className="space-y-10 animate-slideUp">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">Finance Hub</h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Authorized Ledger Gateways</p>
        </div>
        <button onClick={openCreate} className="px-10 py-5 bg-emerald-600 text-white font-black rounded-3xl shadow-xl hover:bg-emerald-700 hover:translate-y-[-2px] transition-all uppercase tracking-widest text-xs flex items-center gap-3">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
          Add New Gateway
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredMethods.map(p => (
          <div key={p.id} className="bg-white dark:bg-slate-800 rounded-[3rem] border border-slate-100 dark:border-slate-700 p-10 shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all duration-500 animate-slideUp">
            <div className="absolute top-6 right-6 z-[60] flex gap-2">
               <button onClick={() => openEdit(p)} className="p-3 bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 hover:text-emerald-500 opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 shadow-xl backdrop-blur-md rounded-xl transition-all duration-300 border border-slate-100 dark:border-slate-700">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
               </button>
               <button onClick={() => setDeleteConfirmId(p.id)} className={`p-3 bg-white/95 dark:bg-slate-900/95 text-slate-300 hover:text-red-500 opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 shadow-xl backdrop-blur-md rounded-xl transition-all duration-300 border border-slate-100 dark:border-slate-700`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>

            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-[1.5rem] border border-slate-100 dark:border-slate-700 p-4 mb-8 flex items-center justify-center overflow-hidden">
               <img src={p.logo} className="max-h-full object-contain group-hover:scale-110 transition-transform duration-700" alt={p.bankName} />
            </div>
            
            <div className="space-y-6 relative z-10">
               <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none">{p.bankName}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">Verified Corporate Entry</p>
               </div>
               <div className="p-5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 flex justify-between items-center group-hover:bg-emerald-50/50 dark:group-hover:bg-emerald-900/10 transition-colors">
                  <span className="text-[9px] text-slate-400 uppercase font-black">Account #</span>
                  <span className="font-mono text-sm font-black tracking-wider text-slate-900 dark:text-white">{p.accountNumber}</span>
               </div>
               <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase text-center">{p.holderName}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[300] flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 w-full max-w-md shadow-2xl border border-white/10 text-center space-y-8 animate-scaleIn">
            <div className="w-24 h-24 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-none">Confirm Purge</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Protocol: Payment Hub Decommission</p>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Are you sure you want to delete <span className="text-slate-900 dark:text-white font-black uppercase">"{paymentMethods.find(p => p.id === deleteConfirmId)?.bankName}"</span>? This will remove it from all member payment dashboards.</p>
            <div className="flex flex-col gap-3 pt-4">
              <button onClick={confirmDelete} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.3em] shadow-xl shadow-red-500/20 active:scale-95 transition-all">Deauthorize Gateway</button>
              <button onClick={() => setDeleteConfirmId(null)} className="w-full py-5 bg-slate-100 dark:bg-slate-800 text-slate-400 font-black rounded-2xl uppercase text-[10px] tracking-[0.3em] hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">Cancel Request</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-6 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 rounded-[3.5rem] w-full max-w-lg shadow-2xl animate-slideUp border border-white dark:border-slate-800 relative overflow-hidden">
            <div className="p-12 space-y-8">
               <div className="text-center">
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">
                    {editingId ? 'Modify Gateway' : 'Initialize Gateway'}
                  </h2>
               </div>

               <div className="flex flex-col items-center justify-center space-y-4">
                  <div onClick={() => fileInputRef.current?.click()} className="w-24 h-24 bg-slate-50 dark:bg-slate-950 border-4 border-dashed border-slate-200 dark:border-slate-700 rounded-[2rem] flex items-center justify-center overflow-hidden cursor-pointer hover:border-emerald-500 transition-all group relative">
                    {formData.logo ? <img src={formData.logo} className="w-full h-full object-contain" alt="Preview" /> : <svg className="w-8 h-8 text-slate-300 group-hover:text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><span className="text-[8px] font-black text-white uppercase tracking-widest">Change Icon</span></div>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Gateway Branding</p>
               </div>

               <div className="space-y-4">
                  <input type="text" placeholder="Bank / Wallet Name (e.g. JazzCash)" required value={formData.bankName} onChange={e => setFormData({...formData, bankName: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all dark:text-white" />
                  <input type="text" placeholder="Account Holder Name" required value={formData.holderName} onChange={e => setFormData({...formData, holderName: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all dark:text-white" />
                  <input type="text" placeholder="Account Number" required value={formData.accountNumber} onChange={e => setFormData({...formData, accountNumber: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all dark:text-white" />
               </div>
               <div className="flex gap-4">
                  <button type="button" onClick={() => {setShowModal(false); setEditingId(null);}} className="flex-1 py-6 bg-slate-50 dark:bg-slate-800 font-black rounded-3xl uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all">Cancel</button>
                  <button disabled={isSaving} className="flex-[2] py-6 bg-emerald-600 text-white font-black rounded-3xl shadow-xl uppercase tracking-widest text-[10px] hover:bg-emerald-700 transition-all">{isSaving ? "Authorizing..." : editingId ? "Save Changes" : "Commit Gateway"}</button>
               </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PaymentsManagement;
