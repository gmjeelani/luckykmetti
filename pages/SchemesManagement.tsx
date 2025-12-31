
/* 
  SQL MIGRATION - ADMIN SECURITY PROTOCOL:
  -- Only Admins can delete schemes
  CREATE POLICY "Admins can delete schemes" 
  ON public.members 
  FOR DELETE 
  TO authenticated 
  USING (auth.jwt() -> 'user_metadata' ->> 'role' = 'ADMIN');
*/

import React, { useState, useRef } from 'react';
import { Scheme } from '../types';
import { supabase } from '../lib/supabase';

interface SchemesManagementProps {
  schemes: Scheme[];
  refreshData: () => Promise<void>;
}

const SchemesManagement: React.FC<SchemesManagementProps> = ({ schemes, refreshData }) => {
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
    name: '',
    monthlyFee: 7000,
    totalMonths: 24,
    image: 'https://images.unsplash.com/photo-1558981403-c5f91dbbe9ad?auto=format&fit=crop&q=80&w=800'
  };

  const [formData, setFormData] = useState(initialFormState);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image too large. Please keep it under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const openEdit = (scheme: Scheme) => {
    setEditingId(scheme.id);
    setFormData({
      name: scheme.name,
      monthlyFee: scheme.monthlyFee,
      totalMonths: scheme.totalMonths,
      image: scheme.image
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
        name: formData.name.trim(),
        monthly_fee: Number(formData.monthlyFee),
        total_months: Number(formData.totalMonths),
        image: formData.image,
        description: `Official ${formData.name.trim()} Ledger Entry`
      };

      if (editingId) {
        const { error } = await supabase.from('schemes').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const createPayload = { ...payload, is_active_for_draw: true, draw_date_time: new Date().toISOString() };
        const { error } = await supabase.from('schemes').insert([createPayload]);
        if (error) throw error;
      }

      await refreshData();
      setShowModal(false);
      setFormData(initialFormState);
      setEditingId(null);
      alert(editingId ? "Honda bike scheme updated successfully" : "✅ New Asset Scheme Deployed.");
    } catch (err: any) {
      alert(`Sync Error: ${parseError(err)}`);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (id: string, current: boolean) => {
    try {
      const { error } = await supabase.from('schemes').update({ is_active_for_draw: !current }).eq('id', id);
      if (error) throw error;
      await refreshData();
    } catch (err: any) {
      alert(`Toggle failed: ${parseError(err)}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    const targetId = deleteConfirmId;
    setDeleteConfirmId(null);
    setDeletingId(targetId);
    
    setOptimisticHiddenIds(prev => new Set(prev).add(targetId));

    try {
      const { error } = await supabase.from('schemes').delete().eq('id', targetId);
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

  const filteredSchemes = schemes.filter(s => !optimisticHiddenIds.has(s.id));

  return (
    <div className="space-y-10 animate-slideUp">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">Scheme Bureau</h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Asset Lifecycle Management</p>
        </div>
        <button onClick={openCreate} className="px-10 py-5 bg-slate-900 dark:bg-emerald-600 text-white font-black rounded-3xl shadow-xl hover:bg-black dark:hover:bg-emerald-700 hover:translate-y-[-2px] transition-all uppercase tracking-widest text-xs flex items-center gap-3">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
          Deploy Asset Scheme
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {filteredSchemes.map(s => (
          <div key={s.id} className="bg-white dark:bg-slate-800 rounded-[3rem] border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden flex flex-col group hover:shadow-2xl transition-all duration-500 relative animate-slideUp">
            <div className="absolute top-4 right-4 z-[60] flex gap-2">
               <button onClick={() => openEdit(s)} className="p-3 bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 hover:text-emerald-500 opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 shadow-xl backdrop-blur-md rounded-xl transition-all duration-300 border border-slate-100 dark:border-slate-700">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
               </button>
               <button onClick={() => setDeleteConfirmId(s.id)} className="p-3 bg-white/95 dark:bg-slate-900/95 text-slate-300 hover:text-red-500 opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 shadow-xl backdrop-blur-md rounded-xl transition-all duration-300 border border-slate-100 dark:border-slate-700">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
               </button>
            </div>

            <div className="h-48 bg-slate-100 dark:bg-slate-900 relative overflow-hidden">
               <img src={s.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt={s.name} />
               <div className="absolute top-6 left-6">
                  <span className={`px-5 py-2 rounded-full text-[8px] font-black uppercase tracking-widest border-2 shadow-lg backdrop-blur-md ${s.isActiveForDraw ? 'bg-emerald-500/90 text-white border-emerald-400' : 'bg-slate-900/90 text-white/50 border-slate-700'}`}>
                    {s.isActiveForDraw ? 'Operational' : 'Paused'}
                  </span>
               </div>
            </div>
            
            <div className="p-10 space-y-6 flex-1 bg-white dark:bg-slate-800 relative z-10">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none mb-2">{s.name}</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{s.totalMonths} Month Protocol</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-emerald-600 tracking-tighter leading-none">Rs. {s.monthlyFee.toLocaleString()}</p>
                  </div>
               </div>
               
               <div className="pt-8 border-t border-slate-50 dark:border-slate-700">
                  <button onClick={() => toggleStatus(s.id, s.isActiveForDraw)} className={`w-full py-4 text-[10px] font-black rounded-2xl uppercase tracking-widest transition-all ${s.isActiveForDraw ? 'bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700' : 'bg-emerald-50 dark:bg-emerald-900/10 text-emerald-600 hover:bg-emerald-600 hover:text-white'}`}>
                    {s.isActiveForDraw ? 'Suspend Draw Mode' : 'Resume Draw Mode'}
                  </button>
               </div>
            </div>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[300] flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 w-full max-w-md shadow-2xl border border-white/10 text-center space-y-8 animate-scaleIn">
            <div className="w-24 h-24 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-none">Confirm Purge</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Protocol: Permanent Decommission</p>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Are you sure you want to delete <span className="text-slate-900 dark:text-white font-black uppercase">"{schemes.find(s => s.id === deleteConfirmId)?.name}"</span>? This action is non-reversible and will affect all draw histories.</p>
            <div className="flex flex-col gap-3 pt-4">
              <button onClick={confirmDelete} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.3em] shadow-xl shadow-red-500/20 active:scale-95 transition-all">Confirm Deletion</button>
              <button onClick={() => setDeleteConfirmId(null)} className="w-full py-5 bg-slate-100 dark:bg-slate-800 text-slate-400 font-black rounded-2xl uppercase text-[10px] tracking-[0.3em] hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">Abort Request</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-6 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-lg shadow-2xl animate-slideUp overflow-hidden border border-white dark:border-slate-800 relative">
            <div className="p-10 space-y-6">
               <div className="text-center">
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">
                    {editingId ? 'Modify Scheme' : 'Asset Registry'}
                  </h2>
               </div>

               <div onClick={() => fileInputRef.current?.click()} className="w-full h-40 bg-slate-50 dark:bg-slate-950 rounded-2xl border-4 border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:border-emerald-500 transition-all relative group">
                  {formData.image ? <img src={formData.image} className="w-full h-full object-cover" alt="Asset Preview" /> : <div className="text-center"><svg className="w-10 h-10 text-slate-200 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg><p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-2">Upload Asset Picture</p></div>}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"><span className="text-xs font-black text-white uppercase tracking-widest">Update Asset Photo</span></div>
               </div>
               <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

               <div className="space-y-4">
                  <input type="text" required placeholder="Asset Model Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold outline-none text-sm focus:ring-4 focus:ring-emerald-500/10 dark:text-white" />
                  <div className="grid grid-cols-2 gap-4">
                    <input type="number" required placeholder="Monthly Dues" value={formData.monthlyFee} onChange={e => setFormData({...formData, monthlyFee: Number(e.target.value)})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold outline-none text-sm focus:ring-4 focus:ring-emerald-500/10 dark:text-white" />
                    <input type="number" required placeholder="Duration" value={formData.totalMonths} onChange={e => setFormData({...formData, totalMonths: Number(e.target.value)})} className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold outline-none text-sm focus:ring-4 focus:ring-emerald-500/10 dark:text-white" />
                  </div>
               </div>
               <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => {setShowModal(false); setEditingId(null);}} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 font-black rounded-xl uppercase text-[9px]">Cancel</button>
                  <button disabled={isSaving} className="flex-[1.5] py-4 bg-emerald-600 text-white font-black rounded-xl uppercase text-[9px] hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20">{isSaving ? "Synchronizing..." : editingId ? "Save Changes" : "Commit Registry"}</button>
               </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SchemesManagement;
