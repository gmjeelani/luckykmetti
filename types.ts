
export enum MemberStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  BLOCKED = 'BLOCKED'
}

export interface PortalSettings {
  id?: string;
  company_name: string;
  slogan: string;
  primary_color: string;
  secondary_color: string;
  admin_logo_url?: string;
  home_logo_url?: string;
  terms_conditions_en?: string;
  terms_conditions_ur?: string;
  privacy_policy_en?: string;
  privacy_policy_ur?: string;
  contact_email?: string;
  contact_phone?: string;
  contact_address?: string;
  about_us_en?: string;
  about_us_ur?: string;
  whatsapp_number?: string;
  whatsapp_enabled?: boolean;
  show_whatsapp?: boolean;
  // Draw Settings
  draw_countdown_seconds?: number;
  draw_animation_speed?: number;
  updated_at?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'ADMIN' | 'USER';
  avatar_url?: string;
  created_at?: string;
}

export interface Installment {
  month: number;
  status: 'PAID' | 'UNPAID';
  paidDate?: string;
}

export interface PaymentMethod {
  id: string;
  bankName: string;
  holderName: string;
  accountNumber: string;
  iban: string;
  logo: string;
}

export interface Scheme {
  id: string;
  name: string;
  image: string;
  monthlyFee: number;
  description: string;
  drawDateTime: string;
  isActiveForDraw: boolean;
  totalMonths: number;
  // Live Sync Fields
  draw_phase?: 'IDLE' | 'LAUNCHED' | 'COUNTDOWN' | 'WINNER';
  draw_start_time?: string;
  current_winner_id?: string;
}

export interface Member {
  id: string;
  name: string;
  fatherName: string;
  phone: string;
  cnic?: string;
  registrationDate: string;
  hasWon: boolean;
  winMonth?: number;
  installments: Installment[];
  schemeId: string;
  tokenNumber: string;
  status: MemberStatus;
  user_id?: string;
  avatar_url?: string;
}

export interface DrawRecord {
  id: string;
  month: number;
  winnerMemberId: string;
  drawDate: string;
  schemeId: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING';
  createdAt: string;
  isRead: boolean;
  urdu_message?: string; // Standardized to snake_case
  recipient_id?: string; // Target specific user
}
