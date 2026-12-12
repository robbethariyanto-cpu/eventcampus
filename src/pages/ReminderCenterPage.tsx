import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BellRing,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import {
  addDaysToDateString,
  checkHolidayConflict,
  computeReminderTriggerDate,
  formatOffsetLabel,
  getNextWorkingDay,
} from '../lib/holidayUtils';
import { cn } from '../lib/utils';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function ReminderCenterPage() {
  const {
    reminders,
    holidays,
    loadReminders,
    createReminder,
    updateReminder,
    deleteReminder,
    createInAppNotification,
  } = useEventStore();
  const { addToast } = useUIStore();

  const [tab, setTab] = useState<'upcoming' | 'history' | 'create'>('upcoming');
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState(
    addDaysToDateString(new Date().toISOString().slice(0, 10), 3)
  );
  const [offsetDays, setOffsetDays] = useState(1);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    void loadReminders();
  }, [loadReminders]);

  const upcomingList = reminders.filter(
    (r) => r.status === 'pending' || r.status === 'snoozed'
  );
  const historyList = reminders.filter((r) => r.status === 'sent' || r.status === 'done');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetDate) return;
    await createReminder({
      title: title.trim(),
      targetDate,
      offsetDays,
      status: 'pending',
      channels: ['inApp', 'whatsapp', 'email'],
    });
    setTitle('');
    setTab('upcoming');
    addToast({
      title: 'Pengingat dijadwalkan',
      description: 'Pengingat otomatis telah ditambahkan.',
      variant: 'success',
    });
  };

  const handleSimulateReminderEngine = async () => {
    setSimulating(true);
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const dueOrNext = upcomingList[0];

      if (!dueOrNext) {
        await createInAppNotification({
          title: 'Simulasi Pengingat EventCampus',
          body: 'Tidak ada pengingat tertunda. Buat pengingat baru untuk menguji pengiriman.',
          type: 'reminder',
          link: '/pengingat',
        });
        addToast({
          title: 'Simulasi selesai',
          description: 'Notifikasi uji coba dikirim ke Bel Notifikasi.',
          variant: 'info',
        });
        return;
      }

      // Idempotency guard per day
      if (dueOrNext.reminderSentFlags?.[todayKey]) {
        addToast({
          title: 'Anti-spam aktif',
          description: `Pengingat "${dueOrNext.title}" sudah dikirim hari ini (${todayKey}).`,
          variant: 'warning',
        });
        return;
      }

      const triggerDate = computeReminderTriggerDate(
        dueOrNext.targetDate,
        dueOrNext.offsetDays
      );
      const conflicts = checkHolidayConflict(triggerDate, triggerDate, holidays);

      await createInAppNotification({
        title: `Pengingat ${formatOffsetLabel(dueOrNext.offsetDays)}: ${dueOrNext.title}`,
        body:
          conflicts.length > 0
            ? `Peringatan: tanggal jatuh pada hari libur (${conflicts[0].name}). Pertimbangkan geser ke hari kerja.`
            : `Jadwal target: ${dueOrNext.targetDate}. Segera koordinasikan dengan panitia.`,
        type: conflicts.length > 0 ? 'holiday_warning' : 'reminder',
        link: '/pengingat',
      });

      await updateReminder(dueOrNext.id, {
        status: 'sent',
      });

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification(`EventCampus: ${dueOrNext.title}`, {
            body: `Jadwal target ${dueOrNext.targetDate}`,
          });
        }
      }

      addToast({
        title: 'Simulasi pengingat terkirim',
        description: `Notifikasi bel & status untuk "${dueOrNext.title}" telah diproses.`,
        variant: 'success',
      });
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Pusat Pengingat Otomatis</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cron Cloud Functions berjalan tiap 06.00 WIB · Validasi bentrok hari libur otomatis
          </p>
        </div>
        <Button
          type="button"
          variant="accent"
          size="sm"
          disabled={simulating}
          onClick={() => void handleSimulateReminderEngine()}
        >
          <Play className="h-4 w-4" />
          {simulating ? 'Menjalankan...' : 'Test & Simulate Reminder'}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'upcoming' as const, label: `Mendatang (${upcomingList.length})` },
          { id: 'history' as const, label: `Histori (${historyList.length})` },
          { id: 'create' as const, label: '+ Buat Pengingat' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors cursor-pointer',
              tab === t.id
                ? 'bg-navy-900 text-white border-navy-900 dark:bg-gold-500 dark:text-navy-950 dark:border-gold-500'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'create' && (
        <Card className="p-5 sm:p-6 max-w-xl">
          <h3 className="font-display text-base font-bold mb-4">Jadwalkan Pengingat Baru</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Judul Pengingat</label>
              <input
                type="text"
                required
                placeholder="Misal: Rapat Finalisasi Panitia Pensi"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tanggal Target Acara</label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Waktu Pengingat</label>
                <select
                  value={offsetDays}
                  onChange={(e) => setOffsetDays(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                >
                  <option value={7}>H-7 (7 hari sebelum)</option>
                  <option value={3}>H-3 (3 hari sebelum)</option>
                  <option value={1}>H-1 (1 hari sebelum)</option>
                  <option value={0}>Hari-H</option>
                  <option value={-1}>H+1 (Evaluasi pasca acara)</option>
                </select>
              </div>
            </div>
            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" />
              Simpan Pengingat
            </Button>
          </form>
        </Card>
      )}

      {(tab === 'upcoming' || tab === 'history') && (
        <div className="space-y-3">
          {(tab === 'upcoming' ? upcomingList : historyList).length === 0 ? (
            <Card className="p-8 text-center">
              <BellRing className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-semibold">
                {tab === 'upcoming'
                  ? 'Tidak ada pengingat mendatang'
                  : 'Belum ada riwayat pengingat'}
              </p>
            </Card>
          ) : (
            (tab === 'upcoming' ? upcomingList : historyList).map((rem) => {
              const triggerDate = computeReminderTriggerDate(rem.targetDate, rem.offsetDays);
              const conflicts = checkHolidayConflict(triggerDate, triggerDate, holidays);
              return (
                <Card
                  key={rem.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-navy-700 dark:text-gold-400">
                        {formatOffsetLabel(rem.offsetDays)}
                      </span>
                      <span>·</span>
                      <span>Kirim: {triggerDate}</span>
                      <span>·</span>
                      <span>Status: {rem.status}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {rem.title}
                    </p>
                    {conflicts.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-red-600 dark:text-red-400 pt-1">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Jatuh pada libur: {conflicts[0].name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            void updateReminder(rem.id, {
                              targetDate: getNextWorkingDay(rem.targetDate, holidays),
                            })
                          }
                          className="underline font-semibold inline-flex items-center gap-1"
                        >
                          <CalendarCheck2 className="h-3.5 w-3.5" />
                          Pindah ke hari kerja berikutnya
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {tab === 'upcoming' && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void updateReminder(rem.id, {
                              status: 'snoozed',
                              targetDate: addDaysToDateString(rem.targetDate, 1),
                            })
                          }
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Snooze +1H
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={() => void updateReminder(rem.id, { status: 'done' })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Selesai
                        </Button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteReminder(rem.id)}
                      aria-label={`Hapus ${rem.title}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
