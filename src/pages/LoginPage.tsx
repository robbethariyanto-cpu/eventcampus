import { CalendarCheck2, ShieldCheck, BellRing, Sparkles, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useUIStore } from '../stores/useUIStore';
import { Button } from '../components/ui/Button';
import { Moon, Sun } from 'lucide-react';

export function LoginPage() {
  const { loginWithGoogle, loadingAuth, authError } = useAuthStore();
  const { theme, toggleTheme } = useUIStore();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Brand Panel (Desktop) / Top Compact Header (Mobile) */}
      <div className="lg:w-1/2 bg-navy-900 text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center font-display font-extrabold text-lg">
              EC
            </div>
            <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
              EventCampus
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Ubah tema tampilan"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>

        <div className="my-10 lg:my-0 max-w-lg">
          <p className="text-xs font-medium text-gold-400 tracking-wide mb-3">
            Platform Manajemen Kegiatan SMA Swasta
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance mb-5">
            Rencanakan kegiatan sekolah lebih rapi, cepat, dan bebas bentrok libur.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-8">
            Satu ruang kerja terpadu untuk Kepala Sekolah, Pembina OSIS, Guru, dan Panitia
            OSIS—mulai dari penyusunan proposal hingga evaluasi akhir.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15">
            <div className="flex items-start gap-3">
              <CalendarCheck2 className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Deteksi Hari Libur</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Peringatan otomatis jadwal libur nasional dan cuti bersama.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BellRing className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Pengingat Bertingkat</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Notifikasi otomatis H-7, H-3, H-1, hingga hari pelaksanaan.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Asisten AI Sekolah</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Bantu susun rundown, estimasi RAB, dan timeline panitia.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Akses Berbasis Peran</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Hak akses terpisah untuk Kepsek, Wakasek, Guru, dan OSIS.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 hidden lg:block">
          EventCampus · Sistem Perencanaan Kegiatan SMA Swasta
        </p>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Masuk ke Akun Sekolah
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              Gunakan akun Google sekolah atau akun Google pribadi Anda untuk mengakses
              dasbor EventCampus.
            </p>
          </div>

          {authError && (
            <div className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 p-3.5 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={loginWithGoogle}
            disabled={loadingAuth}
            className="w-full justify-between"
          >
            <span className="flex items-center gap-3">
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{loadingAuth ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>

          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Peran yang Didukung
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Kepala Sekolah · Wakasek / Pembina OSIS · Ketua & Panitia · Guru · Siswa OSIS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
