
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Member, DrawRecord, Scheme, PortalSettings, MemberStatus } from '../types';
import { supabase } from '../lib/supabase';
import html2canvas from 'html2canvas';

interface DrawProps {
  members: Member[];
  draws: DrawRecord[];
  schemes: Scheme[];
  isAdmin: boolean;
  isSupabaseAvailable: boolean;
  refreshData: () => Promise<void>;
  portalSettings: PortalSettings;
}

const Draw: React.FC<DrawProps> = ({ members, draws, schemes, isAdmin, isSupabaseAvailable, refreshData, portalSettings }) => {
  const [activeSchemeId, setActiveSchemeId] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [certificateMemberId, setCertificateMemberId] = useState<string | null>(null);
  const [isSavingCert, setIsSavingCert] = useState(false);
  
  const countdownDuration = portalSettings.draw_countdown_seconds || 15;
  const animationSpeed = portalSettings.draw_animation_speed || 70;

  const [localCountdown, setLocalCountdown] = useState(countdownDuration);
  const [animatingName, setAnimatingName] = useState('SYSTEM STANDBY');
  const [animatingToken, setAnimatingToken] = useState('----');
  const [animatingAvatar, setAnimatingAvatar] = useState<string | null>(null);
  const [viewers, setViewers] = useState<{ user: string, name: string }[]>([]);
  const [animKey, setAnimKey] = useState(0);

  const arenaRef = useRef<HTMLDivElement>(null);
  const certRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const hasFinalizedRef = useRef(false);

  const currentScheme = schemes.find(s => s.id === activeSchemeId);
  const phase = currentScheme?.draw_phase || 'IDLE';

  const parseError = (err: any): string => {
    if (!err) return "Unknown Protocol Error";
    if (typeof err === 'string') return err;
    return err.message || err.error_description || "Critical Connection Failure";
  };

  const eligiblePool = useMemo(() => {
    if (!activeSchemeId) return [];
    return members.filter(m => 
      m.schemeId === activeSchemeId && 
      !m.hasWon && 
      (m.status === MemberStatus.APPROVED || (m.status as string)?.toUpperCase() === 'APPROVED')
    );
  }, [members, activeSchemeId]);

  useEffect(() => {
    if (schemes.length > 0 && !activeSchemeId) {
      const active = schemes.find(s => s.isActiveForDraw);
      setActiveSchemeId(active?.id || schemes[0].id);
    }
  }, [schemes, activeSchemeId]);

  useEffect(() => {
    if (phase === 'IDLE' || phase === 'LAUNCHED') {
      hasFinalizedRef.current = false;
    }
  }, [phase]);

  useEffect(() => {
    if (!activeSchemeId || !isSupabaseAvailable) return;
    const channel = supabase.channel(`draw-presence-${activeSchemeId}`, { config: { presence: { key: activeSchemeId } } });
    channel.on('presence', { event: 'sync' }, () => {
      const connectedUsers = Object.values(channel.presenceState()).flat() as any;
      setViewers(connectedUsers);
    }).subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        const { data: { user } } = await supabase.auth.getUser();
        await channel.track({ user: user?.id, name: user?.user_metadata?.full_name || 'Anonymous' });
      }
    });
    return () => { channel.unsubscribe(); };
  }, [activeSchemeId, isSupabaseAvailable]);

  useEffect(() => {
    if (phase === 'LAUNCHED' || phase === 'COUNTDOWN') {
      if (eligiblePool.length === 0) {
        setAnimatingName('POOL DEPLETED');
        setAnimatingAvatar(null);
        return;
      }
      animationRef.current = window.setInterval(() => {
        const rand = eligiblePool[Math.floor(Math.random() * eligiblePool.length)];
        setAnimatingName(rand.name.toUpperCase());
        setAnimatingToken(rand.tokenNumber);
        setAnimatingAvatar(rand.avatar_url || null);
        setAnimKey(prev => prev + 1);
      }, animationSpeed);
    } else {
      if (animationRef.current) {
        clearInterval(animationRef.current);
        animationRef.current = null;
      }
    }
    return () => { if (animationRef.current) clearInterval(animationRef.current); };
  }, [phase, eligiblePool, animationSpeed]);

  useEffect(() => {
    if (phase === 'COUNTDOWN' && currentScheme?.draw_start_time) {
      const start = new Date(currentScheme.draw_start_time).getTime();
      const update = () => {
        const now = Date.now();
        const elapsed = Math.floor((now - start) / 1000);
        const remaining = Math.max(0, countdownDuration - elapsed);
        setLocalCountdown(remaining);
        if (remaining <= 0 && isAdmin && !hasFinalizedRef.current) {
          hasFinalizedRef.current = true;
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          finalizeDrawWinner();
        }
      };
      update();
      countdownTimerRef.current = window.setInterval(update, 500);
    } else {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      setLocalCountdown(countdownDuration);
    }
    return () => { if (countdownTimerRef.current) clearInterval(countdownTimerRef.current); };
  }, [phase, currentScheme?.draw_start_time, isAdmin, countdownDuration]);

  const updateGlobalPhase = async (newPhase: string, extra = {}) => {
    if (!isAdmin || !activeSchemeId) return;
    setIsProcessing(true);
    try {
      const { error } = await supabase.from('schemes').update({ draw_phase: newPhase, ...extra }).eq('id', activeSchemeId);
      if (error) throw error;
      await refreshData();
    } catch (e: any) { 
      alert(`Draw Phase Error: ${parseError(e)}`);
      hasFinalizedRef.current = false;
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLaunch = () => {
    if (!activeSchemeId) return alert("Select a scheme first.");
    if (eligiblePool.length === 0) return alert("Protocol Failure: No 'APPROVED' members found.");
    updateGlobalPhase('LAUNCHED');
  };

  const finalizeDrawWinner = async () => {
    setIsProcessing(true);
    try {
      if (eligiblePool.length === 0) {
        alert("Critical Error: Eligible pool became empty.");
        await updateGlobalPhase('IDLE', { draw_start_time: null, current_winner_id: null });
        return;
      }
      const chosen = eligiblePool[Math.floor(Math.random() * eligiblePool.length)];
      const drawIdx = draws.filter(d => d.schemeId === activeSchemeId).length + 1;
      const { error: dErr } = await supabase.from('draws').insert([{ month: drawIdx, winner_member_id: chosen.id, draw_date: new Date().toISOString(), scheme_id: activeSchemeId }]);
      if (dErr) throw dErr;
      const { error: mErr } = await supabase.from('members').update({ has_won: true, win_month: drawIdx }).eq('id', chosen.id);
      if (mErr) throw mErr;
      const schemeName = schemes.find(s => s.id === activeSchemeId)?.name || 'the bike scheme';
      await supabase.from('notifications').insert([{ title: 'New Winner! 🎉', message: `${chosen.name} won Month ${drawIdx}!`, urdu_message: `${chosen.name} نے مہینہ ${drawIdx} جیت لیا!`, type: 'SUCCESS', recipient_id: null, created_at: new Date().toISOString() }]);
      const { error: sErr } = await supabase.from('schemes').update({ draw_phase: 'WINNER', current_winner_id: chosen.id }).eq('id', activeSchemeId);
      if (sErr) throw sErr;
      await refreshData();
    } catch (err: any) { 
      alert(`Selection Failure: ${parseError(err)}`);
      hasFinalizedRef.current = false;
      await updateGlobalPhase('IDLE', { draw_start_time: null, current_winner_id: null });
    } finally {
      setIsProcessing(false);
    }
  };

  const saveCertificate = async () => {
    if (!certRef.current || isSavingCert) return;
    setIsSavingCert(true);
    try {
      const canvas = await html2canvas(certRef.current, { scale: 2, backgroundColor: '#020617', useCORS: true });
      const link = document.createElement('a');
      link.download = `winner-${certificateMemberId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      alert("Capture Failed");
    } finally {
      setIsSavingCert(false);
    }
  };

  const handleShareCert = async () => {
    if (!certRef.current) return;
    try {
      const canvas = await html2canvas(certRef.current, { scale: 2, backgroundColor: '#020617', useCORS: true });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `winner-cert.png`, { type: 'image/png' });
        if (navigator.share) {
          try {
            await navigator.share({ files: [file], title: 'Winner Certificate', text: `Official winner certificate for ${certMember?.name}!` });
          } catch (err: any) {
            if (err.name !== 'AbortError') console.error(err);
          }
        } else {
          alert("Sharing not supported.");
        }
      });
    } catch (err) {}
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      arenaRef.current?.requestFullscreen ? arenaRef.current.requestFullscreen() : setIsFullscreen(true);
    } else {
      document.exitFullscreen ? document.exitFullscreen() : setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const winner = members.find(m => m.id === currentScheme?.current_winner_id);
  const certMember = members.find(m => m.id === certificateMemberId);
  const certScheme = schemes.find(s => s.id === certMember?.schemeId);
  const paidCount = certMember?.installments?.filter(i => i.status === 'PAID').length || 0;

  return (
    <div className="space-y-6 md:space-y-12 pb-24 animate-slideUp">
      <style>{`
        @keyframes floatUpShuffle { 0% { transform: translateY(80px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
        @keyframes scaleInWinner { 0% { transform: scale(0.8); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        .float-animate { animation: floatUpShuffle ${animationSpeed / 1000}s ease-out forwards; display: inline-block; }
        .broadcast-arena { position: relative; background: radial-gradient(circle at center, #0f172a, #020617); border: 8px solid #0f172a; transition: all 0.5s ease; overflow: hidden; }
        .is-fullscreen { position: fixed !important; inset: 0 !important; z-index: 9999 !important; width: 100vw !important; height: 100vh !important; border: none !important; border-radius: 0 !important; }
      `}</style>

      <div className="text-center space-y-2">
        <h1 className="text-2xl md:text-5xl font-black uppercase tracking-tighter dark:text-white">Live Succession Draw</h1>
        <p className="text-slate-500 dark:text-slate-400 font-bold urdu-font text-lg md:text-2xl">خوش نصیب ونر کی تلاش</p>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 md:p-10 rounded-[2rem] md:rounded-[3.5rem] border dark:border-slate-700 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex-1 w-full">
            <label className="text-[8px] md:text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2 block flex justify-between">
              <span>Target Pool</span>
              <span className="text-emerald-500">{eligiblePool.length} Eligible</span>
            </label>
            <select value={activeSchemeId} disabled={(isAdmin && phase !== 'IDLE') || isProcessing} onChange={e => setActiveSchemeId(e.target.value)} className="w-full p-4 md:p-6 border-2 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-black text-sm md:text-lg dark:text-white outline-none focus:border-emerald-500">
              {schemes.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3">
            {isAdmin && phase === 'IDLE' && <button onClick={handleLaunch} className="w-full md:w-48 py-4 bg-slate-900 dark:bg-slate-700 text-white font-black rounded-xl uppercase text-[10px] tracking-widest">Launch Draw</button>}
            {isAdmin && phase === 'LAUNCHED' && <button onClick={() => updateGlobalPhase('COUNTDOWN', { draw_start_time: new Date().toISOString() })} className="w-full md:w-48 py-4 bg-emerald-600 text-white font-black rounded-xl uppercase text-[10px] tracking-widest animate-pulse">Start ({countdownDuration}s)</button>}
            {isAdmin && phase === 'WINNER' && <button onClick={() => updateGlobalPhase('IDLE', { draw_start_time: null, current_winner_id: null })} className="w-full md:w-48 py-4 bg-slate-100 dark:bg-slate-600 text-slate-900 dark:text-white font-black rounded-xl uppercase text-[10px] tracking-widest">Reset</button>}
            <button onClick={toggleFullscreen} className="px-6 py-4 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white font-black rounded-xl border dark:border-slate-700 uppercase text-[10px] tracking-widest">Full Screen</button>
          </div>
        </div>
      </div>

      <div ref={arenaRef} className={`broadcast-arena aspect-[4/3] md:aspect-video rounded-[1.5rem] md:rounded-[3rem] flex flex-col items-center justify-center p-4 ${isFullscreen ? 'is-fullscreen' : ''}`}>
         <div className="absolute top-4 left-4 md:top-8 md:left-8 flex gap-2 z-50">
            <div className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border ${phase !== 'IDLE' ? 'bg-red-500 text-white border-red-400 animate-pulse' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>LIVE</div>
            <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/60 text-[8px] font-black uppercase tracking-widest backdrop-blur-md">{viewers.length} Viewers</div>
         </div>

         {(phase === 'LAUNCHED' || (phase === 'COUNTDOWN' && localCountdown > 0)) ? (
           <div className="text-center relative z-10 w-full px-4 flex flex-col items-center justify-center space-y-6">
              <div className="text-5xl md:text-8xl font-mono font-black text-white/20 mb-4">{localCountdown < 10 ? `0${localCountdown}` : localCountdown}</div>
              <div key={`avatar-${animKey}`} className="w-24 h-24 md:w-40 md:h-40 rounded-[2rem] bg-slate-800 border-2 border-emerald-500/20 overflow-hidden float-animate shadow-2xl">
                {animatingAvatar ? <img src={animatingAvatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl text-slate-700">?</div>}
              </div>
              <div key={`name-${animKey}`} className="text-3xl md:text-6xl font-black text-emerald-500 uppercase tracking-tighter float-animate">{animatingName}</div>
              <div key={`token-${animKey}`} className="text-lg md:text-3xl font-mono text-white/30 font-black float-animate mt-2">#{animatingToken}</div>
           </div>
         ) : phase === 'WINNER' && winner ? (
           <div className="text-center space-y-6 md:space-y-10 animate-slideUp relative z-10 w-full px-4 flex flex-col items-center">
              <div className="w-32 h-32 md:w-56 md:h-56 rounded-[2rem] md:rounded-[3rem] bg-slate-800 border-4 border-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.3)] overflow-hidden animate-scaleInWinner">
                {winner.avatar_url ? <img src={winner.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-6xl text-slate-700 font-black">?</div>}
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl md:text-7xl font-black text-white tracking-tighter leading-none">{winner.name}</h2>
                <div className="text-xl md:text-3xl text-emerald-400 font-black urdu-font animate-pulse">بہت بہت مبارک ہو!</div>
              </div>
              <div className="p-6 md:p-8 bg-white/5 rounded-[2rem] border border-white/10 backdrop-blur-3xl shadow-xl">
                 <p className="text-white/40 text-[8px] font-black uppercase mb-2">Token ID</p>
                 <p className="text-3xl md:text-6xl font-mono font-black text-white leading-none">#{winner.tokenNumber}</p>
              </div>
           </div>
         ) : (
           <div className="text-center opacity-20 space-y-4">
              <div className="w-20 h-20 border-4 border-white/5 rounded-full flex items-center justify-center mx-auto mb-4"><svg className="w-8 h-8 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></div>
              <p className="text-white font-black uppercase tracking-[0.4em] text-[10px]">Registry Standby</p>
           </div>
         )}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-[2rem] border dark:border-slate-700 overflow-hidden shadow-xl">
        <div className="p-6 md:p-10 border-b dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <h3 className="text-lg md:text-xl font-black uppercase tracking-widest dark:text-white">Draw History</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Official Records</p>
          </div>
          <span className="text-[10px] font-black text-emerald-600 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl uppercase tracking-widest">{draws.length} Successions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
             <thead className="bg-slate-50/30 dark:bg-slate-900/30 text-[8px] font-black text-slate-400 uppercase tracking-widest">
               <tr><th className="p-6">Time</th><th className="p-6">Member</th><th className="p-6">Asset</th><th className="p-6">Token</th><th className="p-6 text-right">View</th></tr>
             </thead>
             <tbody className="divide-y dark:divide-slate-700">
               {draws.sort((a,b) => new Date(b.drawDate).getTime() - new Date(a.drawDate).getTime()).map(d => {
                 const m = members.find(mem => mem.id === d.winnerMemberId);
                 const s = schemes.find(sch => sch.id === d.schemeId);
                 return (
                   <tr key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/50 text-[10px] md:text-xs">
                      <td className="p-6 font-bold text-slate-500">{new Date(d.drawDate).toLocaleDateString()}</td>
                      <td className="p-6"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-900 overflow-hidden">{m?.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300">?</div>}</div><div className="font-black uppercase">{m?.name}</div></div></td>
                      <td className="p-6 font-bold">{s?.name}</td>
                      <td className="p-6 font-mono font-black text-emerald-600">#{m?.tokenNumber}</td>
                      <td className="p-6 text-right"><button onClick={() => setCertificateMemberId(m?.id || null)} className="px-3 py-1.5 bg-emerald-500 text-slate-950 text-[8px] font-black uppercase rounded-lg hover:scale-105 transition-all">Cert</button></td>
                   </tr>
                 );
               })}
             </tbody>
          </table>
        </div>
      </div>

      {certificateMemberId && certMember && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-2xl z-[600] flex items-center justify-center p-4 animate-fadeIn overflow-y-auto">
          <div className="max-w-2xl w-full flex flex-col items-center gap-6">
             <div ref={certRef} className="bg-slate-900 w-full aspect-[1/1.4] md:aspect-[1.4/1] rounded-[2rem] p-8 md:p-12 relative overflow-hidden border-[8px] border-emerald-500 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 md:space-y-10">
                <div className="space-y-2 relative z-10">
                   <h4 className="text-emerald-500 text-[8px] font-black uppercase tracking-[0.3em]">Official Succession Protocol</h4>
                   <h1 className="text-2xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none">{portalSettings.company_name}</h1>
                </div>
                <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10 relative z-10">
                   <div className="relative">
                     <div className="w-32 h-32 md:w-56 md:h-56 rounded-3xl bg-slate-800 border-2 border-emerald-500 overflow-hidden relative z-20">
                        {certMember.avatar_url ? <img src={certMember.avatar_url} className="w-full h-full object-cover" crossOrigin="anonymous" /> : <div className="w-full h-full flex items-center justify-center text-5xl text-slate-700">?</div>}
                     </div>
                     <div className="absolute -bottom-4 -right-4 w-20 h-20 md:w-32 md:h-32 bg-white rounded-2xl border-2 border-emerald-500 shadow-xl z-30 flex items-center justify-center p-1 rotate-12">
                        {certScheme?.image ? <img src={certScheme.image} className="w-full h-full object-contain" crossOrigin="anonymous" /> : <span className="text-[6px] font-black text-slate-400">CD 70</span>}
                     </div>
                   </div>
                   <div className="space-y-2 text-center md:text-left">
                      <p className="text-emerald-500 text-[8px] font-black uppercase tracking-widest">Asset Bequeathed to</p>
                      <h3 className="text-2xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none">{certMember.name}</h3>
                      <p className="text-lg md:text-2xl text-white/40 font-black urdu-font">S/O {certMember.fatherName}</p>
                   </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full relative z-10 pt-6 border-t border-white/10 text-[8px] md:text-[10px]">
                   <div><p className="text-emerald-500 uppercase font-black">Asset</p><p className="text-white uppercase font-bold">{certScheme?.name || 'Honda CD 70'}</p></div>
                   <div><p className="text-emerald-500 uppercase font-black">Token</p><p className="text-white font-bold">#{certMember.tokenNumber}</p></div>
                   <div><p className="text-emerald-500 uppercase font-black">Month</p><p className="text-white font-bold">M{certMember.winMonth}</p></div>
                   <div><p className="text-emerald-500 uppercase font-black">Paid</p><p className="text-white font-bold">{paidCount} Months</p></div>
                </div>
                <div className="absolute bottom-6 left-6 md:bottom-10 md:left-10 text-left opacity-30"><p className="text-[6px] font-black text-white uppercase mb-1">Authority</p><p className="text-[8px] font-black text-white uppercase">{portalSettings.company_name}</p></div>
                <div className="absolute bottom-6 right-6 md:bottom-10 md:right-10 w-12 h-12 md:w-20 md:h-20 border-2 border-emerald-500/20 rounded-full flex items-center justify-center"><div className="w-8 h-8 md:w-14 md:h-14 bg-emerald-500 rounded-full flex items-center justify-center text-slate-950 font-black text-[6px] leading-tight">SEAL</div></div>
             </div>
             <div className="flex flex-wrap justify-center gap-3 w-full">
                <button onClick={saveCertificate} disabled={isSavingCert} className="flex-1 min-w-[120px] py-4 bg-emerald-600 text-white font-black rounded-xl uppercase text-[8px] tracking-widest shadow-xl flex items-center justify-center gap-2">Download</button>
                <button onClick={handleShareCert} className="flex-1 min-w-[120px] py-4 bg-white/10 text-white font-black rounded-xl uppercase text-[8px] tracking-widest flex items-center justify-center gap-2 border border-white/10">Share</button>
                <button onClick={() => setCertificateMemberId(null)} className="w-full py-2 text-slate-500 font-black uppercase text-[8px] tracking-widest opacity-60">Close</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Draw;
