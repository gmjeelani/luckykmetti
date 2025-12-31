
import React from 'react';
import { Member, DrawRecord, Scheme, PaymentMethod, PortalSettings } from '../types';

interface DashboardProps {
  members: Member[];
  draws: DrawRecord[];
  schemes: Scheme[];
  paymentMethods: PaymentMethod[];
  portalSettings: PortalSettings;
}

const Dashboard: React.FC<DashboardProps> = ({ members, draws, schemes, paymentMethods, portalSettings }) => {
  return (
    <div className="space-y-8 md:space-y-12 pb-16">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10 bg-white dark:bg-slate-800 p-6 md:p-10 rounded-[2rem] md:rounded-[3.5rem] shadow-xl border border-slate-50 dark:border-slate-700 overflow-hidden relative group">
         <div className="absolute top-0 right-0 w-64 h-64 bg-primary opacity-[0.03] rounded-full blur-[100px]"></div>
         <div className="flex-1 space-y-4 text-center md:text-left z-10">
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-[0.95]">
              {portalSettings.company_name} <br />
              <span className="text-primary italic">Live Dashboard</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium max-w-md mx-auto md:mx-0 text-sm md:text-base">{portalSettings.slogan}</p>
         </div>
         <div className="w-32 h-32 md:w-48 md:h-48 bg-slate-50 dark:bg-slate-900 rounded-[2rem] md:rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden z-10">
            {portalSettings.home_logo_url ? <img src={portalSettings.home_logo_url} className="max-w-[80%] max-h-[80%] object-contain" alt="Logo" /> : <div className="text-slate-300 font-black text-[8px] uppercase tracking-widest">Portal Logo</div>}
         </div>
      </div>

      <section className="space-y-4 md:space-y-6">
        <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Active Bike Schemes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {schemes.map(s => (
            <div key={s.id} className="bg-white dark:bg-slate-800 rounded-[1.5rem] md:rounded-[2.5rem] shadow-lg border border-slate-100 dark:border-slate-700 overflow-hidden hover:shadow-2xl transition-all duration-500">
               <div className="h-48 md:h-56 bg-slate-100 dark:bg-slate-900">
                  {s.image && <img src={s.image} className="w-full h-full object-cover" alt={s.name} />}
               </div>
               <div className="p-6 md:p-8 space-y-4">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg md:text-xl font-black dark:text-white">{s.name}</h3>
                    <span className="bg-emerald-50 dark:bg-emerald-900/20 text-primary px-3 py-1 rounded-full text-[8px] font-black uppercase">Official</span>
                  </div>
                  <div className="pt-4 border-t dark:border-slate-700 flex justify-between items-center">
                    <div>
                      <p className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase">Monthly Dues</p>
                      <p className="text-lg md:text-xl font-black text-primary">Rs. {s.monthlyFee}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase">Plan</p>
                      <p className="text-xs font-bold uppercase tracking-widest dark:text-slate-300">{s.totalMonths} Months</p>
                    </div>
                  </div>
               </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 dark:bg-slate-950 rounded-[2rem] md:rounded-[3.5rem] p-6 md:p-10 text-white shadow-2xl relative overflow-hidden">
         <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary opacity-5 rounded-full blur-[120px]"></div>
         <div className="flex flex-col md:flex-row justify-between items-center mb-8 md:mb-10 gap-4">
            <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-center md:text-left">Verified Payment Gateways</h2>
            <div className="urdu-font text-lg md:text-xl text-primary font-bold">رقم جمع کروانے کے طریقے</div>
         </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {paymentMethods.map(p => (
              <div key={p.id} className="bg-white/5 border border-white/10 p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] backdrop-blur-md">
                 <div className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-xl mb-4 md:mb-6 flex items-center justify-center p-2">
                   {p.logo && <img src={p.logo} className="max-h-full object-contain" alt={p.bankName} />}
                 </div>
                 <h4 className="text-base md:text-lg font-bold mb-1">{p.bankName}</h4>
                 <p className="text-[8px] md:text-[9px] text-white/40 uppercase font-black tracking-widest mb-4">{p.holderName}</p>
                 <div className="bg-white/5 p-3 md:p-4 rounded-xl md:rounded-2xl flex justify-between items-center border border-white/5">
                    <span className="text-[8px] md:text-[9px] text-white/30 uppercase font-black">Account #</span>
                    <span className="font-mono text-xs md:text-sm tracking-wider">{p.accountNumber}</span>
                 </div>
              </div>
            ))}
         </div>
      </section>
    </div>
  );
};

export default Dashboard;
