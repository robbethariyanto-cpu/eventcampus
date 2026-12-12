import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  CalendarDays,
  BarChart3,
  Bot,
  BellRing,
  Settings,
  Bell,
  Moon,
  Sun,
  Menu,
  LogOut,
  Plus,
  X,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useUIStore } from '../stores/useUIStore';
import { ROLE_DEFINITIONS } from '../types';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
import { NotificationDrawer } from './NotificationDrawer';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: LayoutDashboard },
  { to: '/proposal', label: 'Proposal', icon: FileText },
  { to: '/kalender', label: 'Kalender', icon: CalendarDays },
  { to: '/evaluasi', label: 'Evaluasi', icon: BarChart3 },
  { to: '/ai-asisten', label: 'AI Asisten', icon: Bot },
  { to: '/pengingat', label: 'Pengingat', icon: BellRing },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
] as const;

const MOBILE_TABS = [
  { to: '/', label: 'Beranda', icon: LayoutDashboard },
  { to: '/proposal', label: 'Proposal', icon: FileText },
  { to: '/kalender', label: 'Kalender', icon: CalendarDays },
  { to: '/pengingat', label: 'Pengingat', icon: BellRing },
] as const;

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Beranda',
  '/proposal': 'Proposal Kegiatan',
  '/kalender': 'Kalender & Hari Libur',
  '/evaluasi': 'Realisasi & Evaluasi',
  '/ai-asisten': 'AI Asisten Sekolah',
  '/pengingat': 'Pusat Pengingat',
  '/pengaturan': 'Pengaturan & Akses',
};

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, previewRole, logout } = useAuthStore();
  const {
    theme,
    toggleTheme,
    notifications,
    setNotificationsOpen,
    mobileMoreOpen,
    setMobileMoreOpen,
  } = useUIStore();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeRole = previewRole || profile?.role || 'siswa_osis';
  const roleMeta = ROLE_DEFINITIONS[activeRole];
  const currentTitle = ROUTE_TITLES[location.pathname] || 'EventCampus';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:fixed lg:inset-y-0 bg-navy-900 text-white border-r border-navy-800 z-30">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-white/10 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center font-display font-extrabold text-base shrink-0">
            EC
          </div>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            EventCampus
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-white/12 text-white'
                      : 'text-slate-300 hover:bg-white/6 hover:text-white'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0 text-gold-400" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-full object-cover bg-navy-800 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gold-500 text-navy-950 font-bold flex items-center justify-center shrink-0">
                {(profile?.displayName || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {profile?.displayName || 'Pengguna'}
              </p>
              <p className="text-xs text-slate-300 truncate">
                {roleMeta.shortLabel}
                {previewRole ? ' (Pratinjau)' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-medium text-slate-200 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[260px]">
        {/* Top Header: Compact on mobile (48px) to respect 15% sticky cap, 64px on desktop */}
        <header className="sticky top-0 z-30 h-12 lg:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden h-7 w-7 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 flex items-center justify-center font-display font-bold text-xs shrink-0">
              EC
            </div>
            <h1 className="font-display text-base lg:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ubah mode gelap atau terang"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Buka notifikasi"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-navy-950 text-[10px] font-mono font-bold tabular-nums flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="hidden lg:block ml-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => navigate('/proposal')}
              >
                <Plus className="h-4 w-4" />
                Buat Proposal
              </Button>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (60px + safe area) */}
      <nav
        aria-label="Navigasi Bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center min-h-[44px] gap-1 text-[10px] font-medium transition-colors',
                    isActive
                      ? 'text-navy-900 dark:text-gold-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[64px]">{tab.label}</span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center min-h-[44px] gap-1 text-[10px] font-medium transition-colors',
              mobileMoreOpen
                ? 'text-navy-900 dark:text-gold-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            )}
          >
            <Menu className="h-5 w-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet ("Menu Lainnya") */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs">
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-8 max-h-[85vh] overflow-y-auto"
            role="dialog"
            aria-label="Menu Tambahan"
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />

            <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {profile?.displayName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {roleMeta.label}
                  {previewRole ? ' · Mode Pratinjau' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Tutup menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1.5 mb-5">
              {[
                { to: '/evaluasi', label: 'Realisasi & Evaluasi', icon: BarChart3 },
                { to: '/ai-asisten', label: 'AI Asisten Sekolah', icon: Bot },
                { to: '/pengaturan', label: 'Pengaturan & Hak Akses', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      navigate(item.to);
                    }}
                    className="w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Icon className="h-5 w-5 text-navy-700 dark:text-gold-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                setMobileMoreOpen(false);
                void logout();
              }}
              className="w-full text-red-600 dark:text-red-400 border-red-200 dark:border-red-900"
            >
              <LogOut className="h-4 w-4" />
              Keluar dari Akun
            </Button>
          </div>
        </div>
      )}

      <NotificationDrawer />
    </div>
  );
}
