
import React, { useState } from 'react';
import { Member, Scheme, MemberStatus } from '../types';
import { supabase } from '../lib/supabase';

interface MembersProps {
  members: Member[];
  schemes: Scheme[];
  isSupabaseAvailable: boolean;
  refreshData: () => Promise<void>;
}

const Members: React.FC<MembersProps> = ({ members, schemes, isSupabaseAvailable, refreshData }) => {
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ 
    name: '', 
    fatherName: '', 
    phone: '', 
    cnic: '',
    schemeId: '' 
  });

  const getErrorMessage = (err: any): string => {
    if (!err) return "Unknown Error";
    if (typeof err === 'string') return err;
    return err.message || err.error_description || JSON.stringify(err);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.schemeId) return alert('🚨 Protocol Error: Please select an active Asset Scheme.');
    if (isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Authentication Required: You must be logged in to register.");

      const token = Math.floor(1000 + Math.random() * 9000).toString();
      
      const newMemberData = {
        name: formData.name.trim(),
        father_name: formData.fatherName.trim(),
        phone: formData.phone.trim(),
        cnic: formData.cnic.trim(),
        registration_date: new Date().toISOString(),
        has_won: false,
        installments: [],
        scheme_id: formData.schemeId,
        token_number: token,
        status: MemberStatus.PENDING,
        user_id: user.id,
        avatar_url: user.user_metadata?.avatar_url || null
      };

      if (isSupabaseAvailable) {
        const { error: mError } = await supabase.from('members').insert([newMemberData]);
        if (mError) throw mError;

        // Automated Welcome Notification
        const schemeName = schemes.find(s => s.id === formData.schemeId)?.name || 'the scheme';
        await supabase.from('notifications').insert([{
          title: 'Welcome to Registry',
          message: `Your application to join ${schemeName} has been received. Token ID: #${token}. Our team will verify your details shortly.`,
          urdu_message: `آپ کی ${schemeName} میں شمولیت کی درخواست موصول ہوگئی ہے۔ ٹوکن آئی ڈی: #${token}۔ ہماری ٹیم جلد ہی آپ کی تفصیلات کی تصدیق کرے گی۔`,
          type: 'SUCCESS',
          recipient_id: user.id,
          created_at: new Date().toISOString()
        }]);

        await refreshData();
        alert(`🎉 Registration successful. Token: ${token}`);
      }
      
      setShowForm(false);
      setFormData({ name: '', fatherName: '', phone: '', cnic: '', schemeId: '' });
    } catch (err: any) {
      alert(`❌ Registration Failed: ${getErrorMessage(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayMembers = [...members].sort((a, b) => 
    new Date(b.registrationDate).getTime() - new Date(a.registrationDate).getTime()
  );

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20 animate-slideUp">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 bg-white dark:bg-slate-800 p-10 rounded-[3rem] shadow-xl border border-slate-50 dark:border-slate-700">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-none">Registered Members</h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Live Registry of Participants</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-12 py-6 bg-emerald-600 text-white font-black rounded-3xl shadow-2xl hover:bg-emerald-700 transition-all uppercase tracking-widest text-xs flex items-center gap-3">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
          JOIN KAMETTI
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <form onSubmit={handleJoin} className="bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 w-full max-w-lg space-y-8 shadow-2xl border border-white dark:border-slate-800 animate-slideUp">
            <div className="text-center space-y-2">
               <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Join a Scheme</h2>
               <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Enrollment Application Form</p>
            </div>
            <div className="space-y-4">
              <select required value={formData.schemeId} onChange={e => setFormData({...formData, schemeId: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm dark:text-white">
                <option value="">-- Choose Your Asset Scheme --</option>
                {schemes.map(s => <option key={s.id} value={s.id}>{s.name} (Rs. {s.monthlyFee})</option>)}
              </select>
              <input type="text" placeholder="Full Legal Name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm dark:text-white" />
              <input type="text" placeholder="Father Name" required value={formData.fatherName} onChange={e => setFormData({...formData, fatherName: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm dark:text-white" />
              <input type="text" placeholder="CNIC (xxxxx-xxxxxxx-x)" required value={formData.cnic} onChange={e => setFormData({...formData, cnic: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm dark:text-white" />
              <input type="tel" placeholder="Mobile Number" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none font-bold text-sm dark:text-white" />
            </div>
            <button type="submit" disabled={isSubmitting} className="w-full py-6 bg-emerald-600 text-white font-black rounded-3xl uppercase shadow-2xl hover:bg-emerald-700 disabled:opacity-50 transition-all tracking-[0.2em] text-xs">
              {isSubmitting ? "Processing..." : "Register Now"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="w-full py-2 text-slate-400 font-bold uppercase text-[9px] tracking-[0.3em]">Cancel</button>
          </form>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-[3rem] border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[700px]">
             <thead className="bg-slate-50 dark:bg-slate-900/50 border-b dark:border-slate-700">
               <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">
                  <th className="p-10">Asset Scheme</th>
                  <th className="p-10">Member Identity</th>
                  <th className="p-10">Digital Token</th>
                  <th className="p-10 text-right">Registry Status</th>
               </tr>
             </thead>
             <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                {displayMembers.map(m => {
                  const s = schemes.find(sch => sch.id === m.schemeId);
                  const isBlocked = m.status === MemberStatus.BLOCKED;
                  const isPending = m.status === MemberStatus.PENDING;
                  
                  return (
                    <tr key={m.id} className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group ${isBlocked ? 'opacity-40 grayscale' : isPending ? 'opacity-70' : ''}`}>
                      <td className="p-10 font-black text-slate-900 dark:text-white uppercase tracking-tighter">{s?.name || 'Asset Unlinked'}</td>
                      <td className="p-10">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden border border-slate-200 dark:border-slate-700">
                            {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black">?</div>}
                          </div>
                          <div>
                            <div className={`font-black text-slate-900 dark:text-white uppercase tracking-tight text-lg leading-none ${isBlocked ? 'line-through' : ''}`}>{m.name}</div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">S/O {m.fatherName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-10">
                        <span className={`font-mono font-black text-xl px-5 py-2 rounded-2xl shadow-inner ${isBlocked ? 'bg-red-50 text-red-300 dark:bg-red-900/10' : isPending ? 'text-slate-400 bg-slate-100 dark:bg-slate-900' : 'text-blue-600 bg-blue-50 dark:bg-blue-900/10'}`}>
                          #{m.tokenNumber}
                        </span>
                      </td>
                      <td className="p-10 text-right">
                         {m.hasWon ? (
                           <span className="px-5 py-2 bg-emerald-500 text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg">Winner</span>
                         ) : isBlocked ? (
                           <span className="px-5 py-2 bg-red-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest">Request Rejected</span>
                         ) : isPending ? (
                           <span className="px-5 py-2 bg-orange-50 dark:bg-orange-900/10 text-orange-500 border border-orange-100 dark:border-orange-900/30 rounded-full text-[9px] font-black uppercase tracking-widest">Awaiting Verification</span>
                         ) : (
                           <span className="px-5 py-2 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-100 dark:border-emerald-900/30">Verified Operational</span>
                         )}
                      </td>
                    </tr>
                  )
                })}
             </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Members;
