
import React from 'react';
import { Member, DrawRecord } from '../types';
import { URDU_RULES, SCHEME_CONFIG } from '../constants';

interface ReportsProps {
  members: Member[];
  draws: DrawRecord[];
}

const Reports: React.FC<ReportsProps> = ({ members, draws }) => {
  return (
    <div className="space-y-12">
      <div className="no-print space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Reports & Documents</h1>
        <p className="text-slate-500">Official printable agreements and member ledgers.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-2">Member Agreement (Urdu)</h3>
            <p className="text-sm text-slate-500 mb-4">Print the legal agreement for new members with company rules.</p>
            <button 
              onClick={() => window.print()}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold rounded-lg transition-colors"
            >
              Print Master Agreement
            </button>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-2">Scheme Summary Report</h3>
            <p className="text-sm text-slate-500 mb-4">Total collections, winners list, and financial health.</p>
            <button 
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold rounded-lg transition-colors"
            >
              Generate Summary
            </button>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-2">Guarantor Verification</h3>
            <p className="text-sm text-slate-500 mb-4">Print verification forms for the two required guarantors.</p>
            <button 
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold rounded-lg transition-colors"
            >
              Print Verification
            </button>
          </div>
        </div>
      </div>

      {/* Printable Master Agreement Section */}
      <div className="print-only bg-white p-12 text-slate-900 max-w-4xl mx-auto border-4 border-slate-900">
        <div className="text-center border-b-2 border-slate-900 pb-6 mb-8">
          <h1 className="text-4xl font-bold urdu-font mb-2">سیل اسٹوڈیو کارپوریشن سسٹم فیصل آباد</h1>
          <p className="text-xl font-semibold">Sale Studio Corporation System (Bike Committee - Honda CD 70)</p>
          <div className="flex justify-between mt-4 font-bold uppercase text-sm">
            <span>Branch: Faisalabad</span>
            <span>Product: Honda CD 70</span>
            <span>Installment: Rs. 7,000</span>
          </div>
        </div>

        <div className="space-y-8">
          <div className="text-right">
            <h2 className="text-2xl font-bold urdu-font mb-4 underline">اقرار نامہ / شرائط و ضوابط</h2>
            <div className="space-y-4">
              {URDU_RULES.map((rule, i) => (
                <div key={i} className="flex justify-end items-start space-x-4">
                  <p className="urdu-font text-xl leading-relaxed">{rule}</p>
                  <span className="font-bold text-lg mt-2">{i + 1}.</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-12 pt-12 border-t border-slate-200">
            <div className="space-y-12">
              <div className="border-b border-slate-400 pb-2">
                <p className="text-xs font-bold uppercase text-slate-500">Member Signature</p>
                <div className="h-20"></div>
              </div>
              <div className="border-b border-slate-400 pb-2">
                <p className="text-xs font-bold uppercase text-slate-500">Guarantor 1 Signature</p>
                <div className="h-20"></div>
              </div>
            </div>
            <div className="space-y-12">
              <div className="border-b border-slate-400 pb-2">
                <p className="text-xs font-bold uppercase text-slate-500">Manager Signature</p>
                <div className="h-20"></div>
              </div>
              <div className="border-b border-slate-400 pb-2">
                <p className="text-xs font-bold uppercase text-slate-500">Guarantor 2 Signature</p>
                <div className="h-20"></div>
              </div>
            </div>
          </div>

          <div className="mt-12 p-4 bg-slate-50 rounded text-center">
            <p className="text-sm font-medium italic">یہ دستاویز قانونی طور پر سیل اسٹوڈیو کارپوریشن سسٹم کے قواعد و ضوابط کے مطابق تیار کی گئی ہے</p>
            <p className="text-xs mt-1">System Generated Report | {new Date().toLocaleString()}</p>
          </div>
        </div>
      </div>

      {!members.length && (
        <div className="no-print bg-amber-50 border border-amber-200 p-6 rounded-2xl flex items-center space-x-4">
          <div className="text-amber-500">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h4 className="font-bold text-amber-900">No Members Data</h4>
            <p className="text-sm text-amber-700">Add members to generate individual ledgers and agreement documents.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
