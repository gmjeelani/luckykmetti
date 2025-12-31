
import React from 'react';

export const SCHEME_CONFIG = {
  PRODUCT: "Honda CD 70",
  INSTALLMENT: 7000,
  CITY: "Hafizabad",
  TOTAL_MONTHS: 24, // Example duration
};

export const URDU_RULES = [
  "ہر مہینے ایک ممبر کو Honda CD 70 موٹر سائیکل دی جائے گی",
  "یہ کمیٹی صرف Honda CD 70 کے لیے ہوگی",
  "موٹر سائیکل کی قیمت مارکیٹ ریٹ کے مطابق ہوگی",
  "اگر کوئی ممبر درمیان میں کمیٹی چھوڑے تو اس کی جمع شدہ رقم کمیٹی کے قواعد کے مطابق ایڈجسٹ کی جائے گی",
  "ہر ممبر کے لیے دو ضامن (Guarantors) لازمی ہوں گے",
  "ممبر اور ضامن دونوں کی CNIC تصدیق لازمی ہوگی",
  "کمیٹی کی مدت (Duration) اور ڈیلیوری شیڈول واضح طور پر درج ہوگا",
  "شرائط و ضوابط لاگو ہوں گے"
];

export const ICONS = {
  BIKE: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  MEMBERS: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  MONEY: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
};
