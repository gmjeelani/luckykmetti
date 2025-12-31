
import React, { useState, useRef } from 'react';
import { Member, PortalSettings, Scheme } from '../types';
import { supabase } from '../lib/supabase';
import html2canvas from 'html2canvas';

interface InstallmentsProps {
  members: Member[];
  schemes: Scheme[];
  isSupabaseAvailable: boolean;
  refreshData: () => Promise<void>;
  portalSettings: PortalSettings;
}

const Installments: React.FC<InstallmentsProps> = ({ members = [], schemes = [], refreshData, portalSettings }) => {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState<{month: number, date: string} | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  
  const receiptRef = useRef<HTMLDivElement>(null);
  const selectedMember = members.find(m => m.id === selectedMemberId);
  const selectedScheme = schemes.find(s => s.id === selectedMember?.schemeId);

  const toggleInstallment = async (monthIndex: number) => {
    if (!selectedMember || isProcessing) return;
    
    if (selectedMember.hasWon && monthIndex >= (selectedMember.winMonth || 0)) {
      alert("⚠️ Protocol Warning: This installment is WAIVED for the winner.");
      return;
    }

    setIsProcessing(true);
    const updatedInstallments = [...(selectedMember.installments || [])];
    const existing = updatedInstallments.find(i => i.month === monthIndex);

    if (existing) {
      if (existing.status === 'PAID') {
        existing.status = 'UNPAID';
        existing.paidDate = undefined;
      } else {
        existing.status = 'PAID';
        existing.paidDate = new Date().toISOString();
      }
    } else {
      updatedInstallments.push({
        month: monthIndex,
        status: 'PAID',
        paidDate: new Date().toISOString()
      });
    }

    try {
      const { error } = await supabase
        .from('members')
        .update({ installments: updatedInstallments })
        .eq('id', selectedMember.id);
      
      if (error) throw error;
      await refreshData();
    } catch (err: any) {
      alert(`Sync Error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveImage = async () => {
    if (!receiptRef.current) return;
    setIsCapturing(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true
      });
      const link = document.createElement('a');
      link.download = `receipt-${selectedMember?.tokenNumber}-${showReceipt?.month}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      alert("Failed to capture receipt image.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleShare = async () => {
    if (!receiptRef.current) return;
    try {
      const canvas = await html2canvas(receiptRef.current, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `receipt-${showReceipt?.month}.png`, { type: 'image/png' });
        if (navigator.share) {
          try {
            await navigator.share({
              files: [file],
              title: 'Payment Receipt',
              text: `Installment receipt for ${selectedMember?.name} - Month ${showReceipt?.month}`
            });
          } catch (err: any) {
            if (err.name !== 'AbortError') {
              console.error("Share failed:", err);
            }
          }
        } else {
          alert("Sharing not supported on this browser. Use Download instead.");
        }
      });
    } catch (err) {
      console.error(err);
    }
  };

  const paymentHistory = selectedMember?.installments
    ?.filter(i => i.status === 'PAID')
    ?.sort((a, b) => new Date(b.paidDate || '').getTime() - new Date(a.paidDate || '').getTime()) || [];

  return (
    <div className="space-y-6 md:space-y-12 animate-slideUp pb-32">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-800 p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] shadow-xl border border-slate-50 dark:border-slate-700 no-print">
        <div className="flex items-center gap-4 md:gap-6">
          <div className="w-12 h-12 md:w-16 md:h-16 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
            <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <div>
            <h1 className="text-2xl md:text-4xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-none">Registry Ledger</h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[8px] md:text-[10px] mt-1 md:mt-2">Financial History</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 md:gap-10 no-print">
        <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-[2rem] md:rounded-[3rem] border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden h-fit">
          <div className="p-5 md:p-8 border-b dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
            <h3 className="text-[10px] font-black uppercase tracking-widest dark:text-white">Registry</h3>
            <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-lg">{members.length}</span>
          </div>
          <div className="max-h-[300px] md:max-h-[600px] overflow-y-auto no-scrollbar">
            {members.map(m => (
              <button
                key={m.id}
                onClick={() => setSelectedMemberId(m.id)}
                className={`w-full p-4 md:p-6 flex items-center gap-3 md:gap-4 text-left transition-all border-b dark:border-slate-700 ${selectedMemberId === m.id ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}
              >
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-slate-100 dark:bg-slate-900 flex-shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
                  {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black text-xs">?</div>}
                </div>
                <div className="min-w-0">
                  <p className="font-black text-slate-900 dark:text-white uppercase truncate text-xs leading-none mb-1">{m.name}</p>
                  <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">#{m.tokenNumber}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6 md:space-y-10">
          {selectedMember ? (
            <div className="space-y-6 md:space-y-10">
              <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] md:rounded-[3.5rem] border border-slate-100 dark:border-slate-700 shadow-2xl p-6 md:p-16 space-y-8 md:space-y-12 relative overflow-hidden">
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 relative z-10">
                  <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2rem] bg-slate-50 dark:bg-slate-900 border-4 border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden flex items-center justify-center">
                    {selectedMember.avatar_url ? <img src={selectedMember.avatar_url} className="w-full h-full object-cover" /> : <div className="text-2xl text-slate-300 font-black">?</div>}
                  </div>
                  <div className="text-center md:text-left space-y-2">
                    <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">{selectedMember.name}</h2>
                    <p className="text-xl md:text-2xl text-emerald-600 font-black urdu-font leading-none">{selectedMember.fatherName} کا سپوت</p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-4">
                      <span className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-[8px] font-black uppercase tracking-widest">#{selectedMember.tokenNumber}</span>
                      <span className="px-4 py-1.5 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 rounded-xl text-[8px] font-black uppercase tracking-widest border border-emerald-200 dark:border-emerald-800">{selectedMember.status}</span>
                      {selectedMember.hasWon && <span className="px-4 py-1.5 bg-amber-500 text-white rounded-xl text-[8px] font-black uppercase tracking-widest shadow-lg animate-pulse">Winner (M{selectedMember.winMonth})</span>}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 md:gap-4">
                  {[...Array(selectedScheme?.totalMonths || 24)].map((_, i) => {
                    const monthNum = i + 1;
                    const installment = selectedMember.installments?.find(ins => ins.month === monthNum);
                    const isPaid = installment?.status === 'PAID';
                    const isWaived = selectedMember.hasWon && monthNum >= (selectedMember.winMonth || 0);

                    return (
                      <div key={i} className="flex flex-col gap-1">
                        <button
                          disabled={isProcessing || isWaived}
                          onClick={() => toggleInstallment(monthNum)}
                          className={`group relative p-3 md:p-6 rounded-2xl md:rounded-[2rem] border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                            isWaived 
                              ? 'bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 cursor-not-allowed opacity-60' 
                              : isPaid 
                              ? 'bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/20' 
                              : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          <span className={`text-[7px] md:text-[9px] font-black uppercase tracking-widest ${isPaid || isWaived ? 'text-current/60' : 'text-slate-400'}`}>
                            {isWaived ? 'Waived' : 'M'}
                          </span>
                          <span className="text-lg md:text-3xl font-black leading-none">{monthNum}</span>
                        </button>
                        {isPaid && !isWaived && (
                          <button 
                            onClick={() => setShowReceipt({month: monthNum, date: installment?.paidDate || ''})}
                            className="text-[6px] md:text-[8px] font-black uppercase text-emerald-600 hover:text-emerald-500 transition-all tracking-widest text-center"
                          >
                            Receipt
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] md:rounded-[3.5rem] border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
                <div className="p-6 md:p-10 border-b dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col md:flex-row justify-between items-center gap-4">
                   <div className="text-center md:text-left">
                      <h3 className="text-lg md:text-xl font-black uppercase tracking-widest dark:text-white">Payments</h3>
                      <p className="text-[8px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Registry Audit</p>
                   </div>
                   <div className="px-4 py-1.5 bg-emerald-500 text-white rounded-full text-[8px] font-black uppercase tracking-widest">
                     {paymentHistory.length} Collected
                   </div>
                </div>
                <div className="overflow-x-auto">
                   <table className="w-full text-left min-w-[500px]">
                      <thead className="bg-slate-50 dark:bg-slate-900/30 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                        <tr>
                          <th className="px-6 py-4">TXN ID</th>
                          <th className="px-6 py-4">M#</th>
                          <th className="px-6 py-4">Amt</th>
                          <th className="px-6 py-4">Time</th>
                          <th className="px-6 py-4 text-right">Doc</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-slate-700">
                        {paymentHistory.map((h) => (
                          <tr key={h.month} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 text-[10px] md:text-xs">
                            <td className="px-6 py-4 font-mono font-bold text-slate-400">TXN-{selectedMember.tokenNumber}-{h.month}</td>
                            <td className="px-6 py-4 font-black">Month {h.month}</td>
                            <td className="px-6 py-4 font-black text-emerald-600">Rs. {selectedScheme?.monthlyFee || 7000}</td>
                            <td className="px-6 py-4 text-slate-500 uppercase">{new Date(h.paidDate || '').toLocaleDateString()}</td>
                            <td className="px-6 py-4 text-right">
                               <button 
                                 onClick={() => setShowReceipt({month: h.month, date: h.paidDate || ''})}
                                 className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all"
                               >
                                 View
                               </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                   </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[400px] md:h-[700px] flex flex-col items-center justify-center bg-white dark:bg-slate-800 rounded-[2.5rem] md:rounded-[4rem] border-4 border-dashed border-slate-100 dark:border-slate-700 p-10 text-center space-y-6">
               <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-200 shadow-inner">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
               </div>
               <div>
                  <h3 className="text-xl md:text-3xl font-black text-slate-300 uppercase tracking-tighter">Identity Not Selected</h3>
                  <p className="text-slate-400 font-bold text-[8px] md:text-xs mt-2 uppercase tracking-widest">Select a member to interface with records</p>
               </div>
            </div>
          )}
        </div>
      </div>

      {showReceipt && selectedMember && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-2xl z-[500] flex items-center justify-center p-4 animate-fadeIn no-print">
          <div className="max-w-md w-full space-y-6">
            <div ref={receiptRef} className="bg-white rounded-[2.5rem] p-6 md:p-10 shadow-2xl space-y-6 relative overflow-hidden text-slate-900">
              <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
              <div className="text-center space-y-3 pt-2">
                <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center mx-auto mb-2">
                  {portalSettings.home_logo_url ? <img src={portalSettings.home_logo_url} className="max-h-full" /> : <div className="text-emerald-500 font-black italic">S</div>}
                </div>
                <h3 className="text-xl font-black uppercase tracking-tighter">{portalSettings.company_name}</h3>
                <span className="bg-emerald-500 text-white px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest inline-block">Payment Proof</span>
              </div>
              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                   <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shadow-sm flex-shrink-0">
                      {selectedMember.avatar_url ? <img src={selectedMember.avatar_url} className="w-full h-full object-cover" crossOrigin="anonymous" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black">?</div>}
                   </div>
                   <div className="min-w-0">
                      <p className="text-sm font-black uppercase truncate">{selectedMember.name}</p>
                      <p className="text-[8px] font-bold text-slate-500">Token: #{selectedMember.tokenNumber}</p>
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-y-4 text-[10px] md:text-xs">
                   <div><p className="text-slate-400 font-black uppercase tracking-widest text-[7px]">Ref No</p><p className="font-mono font-black">RCPT-{selectedMember.tokenNumber}-{showReceipt.month}</p></div>
                   <div className="text-right"><p className="text-slate-400 font-black uppercase tracking-widest text-[7px]">Status</p><p className="text-emerald-600 font-black uppercase">Paid</p></div>
                   <div><p className="text-slate-400 font-black uppercase tracking-widest text-[7px]">Installment</p><p className="font-black">Month {showReceipt.month}</p></div>
                   <div className="text-right"><p className="text-slate-400 font-black uppercase tracking-widest text-[7px]">Amount</p><p className="font-black text-lg text-emerald-600">Rs. {selectedScheme?.monthlyFee || 7000}</p></div>
                </div>
                <div className="pt-4 text-center border-t border-slate-100">
                   <p className="urdu-font text-emerald-600 text-lg font-bold">ادائیگی کی تصدیق ہو گئی ہے</p>
                   <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mt-2">{new Date(showReceipt.date).toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              <button onClick={handleSaveImage} disabled={isCapturing} className="flex-1 py-3 bg-emerald-600 text-white font-black rounded-xl uppercase text-[8px] tracking-widest shadow-xl flex items-center justify-center gap-2">Download</button>
              <button onClick={handleShare} className="flex-1 py-3 bg-white/10 text-white font-black rounded-xl uppercase text-[8px] tracking-widest flex items-center justify-center gap-2 border border-white/10">Share</button>
              <button onClick={() => setShowReceipt(null)} className="w-full py-2 text-slate-500 font-black uppercase text-[8px] tracking-widest opacity-60">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Installments;
