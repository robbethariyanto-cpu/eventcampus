import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Bot,
  CalendarDays,
  CheckCircle2,
  Database,
  FileText,
  Plus,
  Share2,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import { checkHolidayConflict } from '../lib/holidayUtils';
import { formatRupiah, formatTanggalIndonesia } from '../lib/utils';
import { ROLE_DEFINITIONS, type Kegiatan } from '../types';
import { Card, Skeleton } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { OnboardingTour } from '../components/OnboardingTour';
import { ShareModal } from '../components/ShareModal';

export function HomePage() {
  const navigate = useNavigate();
  const { profile, previewRole } = useAuthStore();
  const {
    kegiatanList,
    loadingKegiatan,
    holidays,
    reminders,
    loadKegiatan,
    loadReminders,
    refreshHolidays,
    updateKegiatan,
    seedSampleData,
  } = useEventStore();
  const { addToast } = useUIStore();

  const [seeding, setSeeding] = useState(false);
  const [shareTarget, setShareTarget] = useState<Kegiatan | null>(null);

  const activeRole = previewRole || profile?.role || 'siswa_osis';
  const roleMeta = ROLE_DEFINITIONS[activeRole];
  const isLeader = activeRole === 'kepala_sekolah' || activeRole === 'wakasek';

  useEffect(() => {
    void loadKegiatan(activeRole);
    void loadReminders();
    void refreshHolidays();
  }, [activeRole, loadKegiatan, loadReminders, refreshHolidays]);

  const holidayConflicts = kegiatanList.flatMap((k) => {
    const hits = checkHolidayConflict(k.tanggalMulai, k.tanggalSelesai, holidays);
    return hits.map((h) => ({ kegiatan: k, holiday: h }));
  });

  const pendingReviewCount = kegiatanList.filter((k) => k.status === 'Review').length;
  const totalBudget = kegiatanList.reduce((acc, k) => acc + (k.totalAnggaran || 0), 0);
  const activeRemindersCount = reminders.filter(
    (r) => r.status === 'pending' || r.status === 'snoozed'
  ).length;

  const handleSeed = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      await seedSampleData(activeRole);
    } finally {
      setSeeding(false);
    }
  };

  const handleApprove = async (k: Kegiatan) => {
    await updateKegiatan(k.id, { status: 'Approved', visibility: 'sekolah' });
    addToast({
      title: 'Proposal disetujui',
      description: `${k.judul} berstatus Approved.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <OnboardingTour />

      {/* Holiday Warning Banner */}
      {holidayConflicts.length > 0 && (
        <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-900 dark:text-red-200">
                Peringatan Bentrok Hari Libur Nasional ({holidayConflicts.length})
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                {holidayConflicts[0].kegiatan.judul} bertepatan dengan{' '}
                <strong>{holidayConflicts[0].holiday.name}</strong> (
                {holidayConflicts[0].holiday.date}).
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => navigate(`/proposal?id=${holidayConflicts[0].kegiatan.id}`)}
          >
            Sesuaikan Jadwal
          </Button>
        </div>
      )}

      {/* Welcome Hero Card */}
      <Card className="p-5 sm:p-7 bg-navy-900 dark:bg-navy-950 text-white border-navy-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-gold-400 mb-2">
              {roleMeta.label}
              {profile?.kelasAtauJabatan ? ` · ${profile.kelasAtauJabatan}` : ''}
              {previewRole ? ' · Mode Pratinjau' : ''}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
              Dasbor Perencanaan, {profile?.displayName || 'Rekan EventCampus'}
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {roleMeta.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button type="button" variant="accent" onClick={() => navigate('/proposal')}>
              <Plus className="h-4 w-4" />
              Buat Proposal
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/ai-asisten')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 dark:bg-white/10 dark:text-white"
            >
              <Bot className="h-4 w-4" />
              Tanya AI
            </Button>
          </div>
        </div>
      </Card>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Kegiatan</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {kegiatanList.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Terdaftar di sekolah</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Menunggu Review</p>
          <p className="font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-gold-400 mt-1">
            {pendingReviewCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Butuh persetujuan</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Estimasi RAB</p>
          <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1 truncate">
            {formatRupiah(totalBudget)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Akumulasi proposal</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pengingat Aktif</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {activeRemindersCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Terjadwal otomatis</p>
        </Card>
      </div>

      {/* Active Events List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Daftar Kegiatan & Proposal
          </h3>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={seeding}
              onClick={() => void handleSeed()}
            >
              <Database className="h-4 w-4" />
              {seeding ? 'Memuat...' : 'Muat Data Contoh SMA'}
            </Button>
          </div>
        </div>

        {loadingKegiatan ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        ) : kegiatanList.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <FileText className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
            <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Belum ada kegiatan tercatat
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Buat proposal baru dari template siap pakai atau muat 3 contoh kegiatan SMA beserta
              pengingat untuk langsung mencoba seluruh fitur.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button type="button" variant="primary" onClick={() => navigate('/proposal')}>
                <Plus className="h-4 w-4" />
                Buat Proposal Baru
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={seeding}
                onClick={() => void handleSeed()}
              >
                <Database className="h-4 w-4" />
                {seeding ? 'Memuat...' : 'Muat Data Contoh SMA'}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {kegiatanList.map((k) => {
              const conflicts = checkHolidayConflict(k.tanggalMulai, k.tanggalSelesai, holidays);
              return (
                <Card key={k.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span>
                        {k.kategori || 'Kegiatan'} · {k.status}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(k.totalAnggaran || 0)}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {k.judul}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {formatTanggalIndonesia(k.tanggalMulai)} · {k.lokasi || 'Sekolah'}
                    </p>
                    {conflicts.length > 0 && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400 mt-2 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Bentrok libur: {conflicts[0].name}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/proposal?id=${k.id}`)}
                    >
                      Buka Proposal
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShareTarget(k)}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Bagikan
                    </Button>
                    {isLeader && k.status === 'Review' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        onClick={() => void handleApprove(k)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Setujui
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Shortcut Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('/kalender')}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-navy-600 dark:hover:border-gold-500 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-navy-900 dark:text-gold-400 flex items-center justify-center shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Kalender & Libur Nasional
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {holidays.length} hari libur termuat
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/pengingat')}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-navy-600 dark:hover:border-gold-500 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-navy-900 dark:text-gold-400 flex items-center justify-center shrink-0">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Pusat Pengingat
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeRemindersCount} pengingat aktif
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/evaluasi')}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-navy-600 dark:hover:border-gold-500 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-navy-900 dark:text-gold-400 flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Realisasi & Laporan PDF
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bandingkan RAB & evaluasi
            </p>
          </div>
        </button>
      </div>

      {shareTarget && (
        <ShareModal kegiatan={shareTarget} onClose={() => setShareTarget(null)} />
      )}
    </div>
  );
}
