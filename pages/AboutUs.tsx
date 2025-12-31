
import React from 'react';
import { PortalSettings } from '../types';

interface AboutUsProps {
  portalSettings: PortalSettings;
}

const AboutUs: React.FC<AboutUsProps> = ({ portalSettings }) => {
  return (
    <div className="max-w-5xl mx-auto space-y-6 md:space-y-12 pb-24 animate-slideUp px-2">
      <div className="text-center space-y-2">
        <h1 className="text-3xl md:text-5xl font-black uppercase text-secondary dark:text-white tracking-tighter">Corporate Profile</h1>
        <p className="text-slate-500 dark:text-slate-400 font-bold urdu-font text-xl md:text-2xl">{portalSettings.company_name}</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-[2rem] md:rounded-[3.5rem] border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="p-6 md:p-16 space-y-10 md:space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div className="space-y-4 md:space-y-6">
              <div className="inline-flex px-4 py-1.5 bg-primary/10 text-primary rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest">
                Our Mandate
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-secondary dark:text-white uppercase leading-tight">{portalSettings.slogan}</h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium text-sm md:text-base">
                {portalSettings.about_us_en || "Experience the future of Pakistani bike committees through our computerized management system."}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/50 p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] border border-slate-100 dark:border-slate-700 text-right">
              <div className="inline-flex px-4 py-1.5 bg-primary/10 text-primary rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest mb-4 md:mb-6">
                ہمارا مشن
              </div>
              <p className="text-secondary dark:text-white urdu-font text-lg md:text-xl leading-relaxed md:leading-loose font-bold">
                {portalSettings.about_us_ur || "ہمارا مقصد فیصل آباد کی برادری کے لیے شفافیت اور بھروسے کے ساتھ موٹر سائیکل کمیٹیوں کا انعقاد کرنا ہے۔"}
              </p>
            </div>
          </div>

          <div className="pt-10 md:pt-16 border-t border-slate-100 dark:border-slate-700">
             <div className="bg-secondary dark:bg-slate-900 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 overflow-hidden">
                <div className="space-y-6 w-full lg:w-auto">
                   <h3 className="text-xl md:text-2xl font-black uppercase tracking-tighter">Verified Contact</h3>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-4">
                      <div>
                         <p className="text-[8px] text-white/30 uppercase font-black tracking-widest mb-1">Email Support</p>
                         <p className="text-xs md:text-sm font-bold truncate">{portalSettings.contact_email || "support@kkcorp.com"}</p>
                      </div>
                      <div>
                         <p className="text-[8px] text-white/30 uppercase font-black tracking-widest mb-1">Phone Line</p>
                         <p className="text-xs md:text-sm font-bold">{portalSettings.contact_phone || "0300-1234567"}</p>
                      </div>
                   </div>
                </div>
                <div className="w-full lg:w-auto p-6 md:p-8 bg-white/5 rounded-[1.5rem] md:rounded-[2rem] border border-white/5 urdu-font text-primary text-lg md:text-xl font-bold text-center leading-loose">
                   رابطہ کرنے کے لیے ہماری ٹیم ہمیشہ دستیاب ہے
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutUs;
