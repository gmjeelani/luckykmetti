
import React, { useState, useEffect } from 'react';
import { Member, DrawRecord, Scheme, PaymentMethod, Notification, UserProfile, PortalSettings, MemberStatus } from './types';
import { supabase } from './lib/supabase';

import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Draw from './pages/Draw';
import Installments from './pages/Installments';
import AdminDashboard from './pages/AdminDashboard';
import Settings from './pages/Settings';
import AboutUs from './pages/AboutUs';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login, { UserRole } from './pages/Login';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [portalSettings, setPortalSettings] = useState<PortalSettings>({
    company_name: 'KK Corporation Faisalabad',
    slogan: 'Infrastructure • Faisalabad',
    primary_color: '#10b981',
    secondary_color: '#0f172a',
    whatsapp_enabled: true,
    whatsapp_number: '923001234567'
  });

  const [members, setMembers] = useState<Member[]>([]);
  const [draws, setDraws] = useState<DrawRecord[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSupabaseAvailable, setIsSupabaseAvailable] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary', portalSettings.primary_color);
    root.style.setProperty('--secondary', portalSettings.secondary_color);
    
    document.title = `${portalSettings.company_name} - Enterprise Portal`;
  }, [portalSettings]);

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const sRes = await supabase.from('schemes').select('*');
      if (!sRes.error) setSchemes(sRes.data.map((s: any) => ({
        id: s.id, 
        name: s.name, 
        image: s.image, 
        monthlyFee: Number(s.monthly_fee), 
        totalMonths: Number(s.total_months),
        description: s.description, 
        drawDateTime: s.draw_date_time, 
        isActiveForDraw: s.is_active_for_draw,
        draw_phase: s.draw_phase || 'IDLE', 
        draw_start_time: s.draw_start_time, 
        current_winner_id: s.current_winner_id
      })));

      const mRes = await supabase.from('members').select('*');
      if (!mRes.error) setMembers(mRes.data.map((m: any) => ({
        id: m.id, 
        name: m.name, 
        fatherName: m.father_name, 
        phone: m.phone, 
        cnic: m.cnic, 
        registrationDate: m.registration_date,
        hasWon: m.has_won, 
        winMonth: m.win_month, 
        installments: m.installments || [], 
        schemeId: m.scheme_id, 
        tokenNumber: m.token_number, 
        status: m.status,
        user_id: m.user_id,
        avatar_url: m.avatar_url
      })));

      const dRes = await supabase.from('draws').select('*');
      if (!dRes.error) setDraws(dRes.data.map((d: any) => ({
        id: d.id,
        month: d.month,
        winnerMemberId: d.winner_member_id || d.winnerMemberId,
        drawDate: d.draw_date || d.drawDate,
        schemeId: d.scheme_id || d.schemeId
      })));

      const pRes = await supabase.from('payments').select('*');
      if (!pRes.error) setPaymentMethods(pRes.data.map((p: any) => ({
        id: p.id, bankName: p.bank_name, holderName: p.holder_name, accountNumber: p.account_number, iban: p.iban, logo: p.logo
      })));

      const bRes = await supabase.from('portal_settings').select('*').maybeSingle();
      if (bRes.data) setPortalSettings(bRes.data as PortalSettings);

      let nQuery = supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(20);
      if (session?.user) {
        nQuery = nQuery.or(`recipient_id.is.null,recipient_id.eq.${session.user.id}`);
      } else {
        nQuery = nQuery.is('recipient_id', null);
      }

      const nRes = await nQuery;
      if (!nRes.error) setNotifications(nRes.data.map((n: any) => ({
        id: n.id, title: n.title, message: n.message, type: n.type, createdAt: n.created_at, isRead: n.is_read, urdu_message: n.urdu_message, recipient_id: n.recipient_id
      })));
      setIsSupabaseAvailable(true);
    } catch (err: any) { console.warn("Sync Interrupted"); }
  };

  useEffect(() => {
    const initSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const role = (session.user.user_metadata?.role as UserRole) || (session.user.email === 'admin@gmail.com' ? 'ADMIN' : 'USER');
          setUserRole(role);
          setUserProfile({ id: session.user.id, email: session.user.email || '', full_name: session.user.user_metadata?.full_name || 'System User', role: role, avatar_url: session.user.user_metadata?.avatar_url });
          setIsAuthenticated(true);
          setActiveTab(role === 'ADMIN' ? 'admin_dashboard' : 'dashboard');
        }
      } catch (e: any) { } finally { await fetchData(); setLoading(false); }
    };
    initSession();
    
    const settingsSub = supabase.channel('live-branding').on('postgres_changes', { event: '*', schema: 'public', table: 'portal_settings' }, fetchData).subscribe();
    const membersSub = supabase.channel('live-members').on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, fetchData).subscribe();
    const schemesSub = supabase.channel('live-schemes').on('postgres_changes', { event: '*', schema: 'public', table: 'schemes' }, fetchData).subscribe();
    const drawsSub = supabase.channel('live-draws').on('postgres_changes', { event: '*', schema: 'public', table: 'draws' }, fetchData).subscribe();
    const notifsSub = supabase.channel('live-notifs').on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, fetchData).subscribe();
    return () => {
      settingsSub.unsubscribe(); membersSub.unsubscribe(); schemesSub.unsubscribe(); drawsSub.unsubscribe(); notifsSub.unsubscribe();
    };
  }, []);

  const handleUpdateMemberStatus = async (memberId: string, status: MemberStatus) => {
    try {
      const { error } = await supabase.from('members').update({ status }).eq('id', memberId);
      if (error) throw error;
      await fetchData();
    } catch (err: any) { alert(`Update failed`); }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      fetchData();
    } catch (err) {}
  };

  const handleLogin = (role: UserRole) => {
    setUserRole(role); setIsAuthenticated(true);
    setActiveTab(role === 'ADMIN' ? 'admin_dashboard' : 'dashboard'); fetchData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut(); setIsAuthenticated(false); setUserRole(null); setUserProfile(null); setActiveTab('dashboard');
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="text-center space-y-6">
        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-[10px] font-black text-white uppercase tracking-[0.4em]">Clearance Required...</p>
      </div>
    </div>
  );

  if (!isAuthenticated) return <Login onLogin={handleLogin} portalSettings={portalSettings} />;

  const renderContent = () => {
    const commonProps = { isSupabaseAvailable, portalSettings, refreshData: fetchData }; 
    if (userRole === 'ADMIN') {
      switch (activeTab) {
        case 'admin_dashboard': return <AdminDashboard userRole={userRole} members={members} schemes={schemes} paymentMethods={paymentMethods} {...commonProps} onUpdatePortal={setPortalSettings} onUpdateMemberStatus={handleUpdateMemberStatus} draws={draws} />;
        case 'installments': return <Installments members={members} schemes={schemes} {...commonProps} portalSettings={portalSettings} />;
        case 'draw': return <Draw members={members} draws={draws} schemes={schemes} isAdmin={true} {...commonProps} portalSettings={portalSettings} />;
        case 'settings': return <Settings profile={userProfile} isSupabaseAvailable={isSupabaseAvailable} />;
        case 'about_us': return <AboutUs portalSettings={portalSettings} />;
        default: return <AdminDashboard userRole={userRole} members={members} schemes={schemes} paymentMethods={paymentMethods} {...commonProps} onUpdatePortal={setPortalSettings} onUpdateMemberStatus={handleUpdateMemberStatus} draws={draws} />;
      }
    }
    switch (activeTab) {
      case 'dashboard': return <Dashboard members={members} draws={draws} schemes={schemes} paymentMethods={paymentMethods} portalSettings={portalSettings} />;
      case 'members': return <Members members={members} schemes={schemes} {...commonProps} />;
      case 'draw': return <Draw members={members} draws={draws} schemes={schemes} isAdmin={false} {...commonProps} portalSettings={portalSettings} />;
      case 'settings': return <Settings profile={userProfile} isSupabaseAvailable={isSupabaseAvailable} />;
      case 'about_us': return <AboutUs portalSettings={portalSettings} />;
      default: return <Dashboard members={members} draws={draws} schemes={schemes} paymentMethods={paymentMethods} portalSettings={portalSettings} />;
    }
  };

  return (
    <div className="flex min-h-screen transition-all font-inter bg-slate-50 text-slate-900 overflow-x-hidden">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => { setActiveTab(tab); setIsSidebarOpen(false); }} 
        userRole={userRole} 
        portalSettings={portalSettings} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
        <Header onLogout={handleLogout} isSupabaseAvailable={isSupabaseAvailable} notifications={notifications} markAsRead={handleMarkAsRead} markAllAsRead={() => {}} profile={userProfile} portalSettings={portalSettings} userRole={userRole} onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)} />
        <main className="flex-1 p-3 md:p-10 overflow-y-auto overflow-x-hidden no-scrollbar md:custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      {(portalSettings.whatsapp_enabled || portalSettings.show_whatsapp) && portalSettings.whatsapp_number && (
        <a href={`https://wa.me/${portalSettings.whatsapp_number}`} target="_blank" rel="noopener noreferrer" className="fixed bottom-4 right-4 md:bottom-10 md:right-10 w-12 h-12 md:w-16 md:h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all z-[100]">
          <svg className="w-6 h-6 md:w-8 md:h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.407 3.481 2.241 2.242 3.477 5.23 3.476 8.411-.003 6.557-5.338 11.892-11.893 11.892-1.987-.001-3.939-.499-5.672-1.447l-6.211 1.663zm11.39-20.922c-5.182 0-9.4 4.218-9.403 9.402 0 1.962.614 3.78 1.664 5.28l-.16.58-.585 2.139 2.19-.586.58-.155c1.428.872 3.076 1.334 4.755 1.335h.004c5.181 0 9.4-4.218 9.402-9.402.001-2.511-.976-4.871-2.753-6.649-1.776-1.777-4.137-2.754-6.649-2.754zm5.111 13.047c-.28-.14-1.657-.818-1.913-.912-.256-.092-.442-.14-.629.14-.186.28-.722.912-.885 1.1-.162.186-.325.21-.605.07-.28-.14-1.183-.437-2.254-1.392-.833-.744-1.396-1.662-1.559-1.943-.163-.28-.018-.432.122-.571.127-.124.28-.326.42-.489.14-.163.186-.28.28-.466.094-.186.046-.35-.024-.49-.07-.14-.629-1.516-.862-2.074-.226-.546-.456-.472-.628-.48l-.534-.008c-.186 0-.489.07-.745.35-.256.28-.978.956-.978 2.33 0 1.375 1.001 2.703 1.14 2.89.14.186 1.97 3.008 4.773 4.217.666.287 1.187.459 1.592.587.669.213 1.278.183 1.758.11.536-.08 1.657-.676 1.89-.328.232.647.232 1.201.232 1.296.001.094-.07.28-.35.42z"/></svg>
        </a>
      )}
    </div>
  );
};

export default App;
