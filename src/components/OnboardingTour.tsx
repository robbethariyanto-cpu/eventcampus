import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { Button } from './ui/Button';

const TOUR_STORAGE_KEY = 'eventcampus-onboarding-done';

const TOUR_STEPS = [
  {
    title: '1. Proposal 8 Langkah & Template Siap Pakai',
    body: 'Susun proposal dari Identitas hingga Evaluasi lengkap dengan drag & drop panitia, RAB otomatis, autosave, serta ekspor PDF & Word.',
  },
  {
    title: '2. Kalender & Deteksi Hari Libur Nasional',
    body: 'Pantau seluruh agenda sekolah dan cek otomatis jika tanggal acara atau tenggat tugas berbenturan dengan libur nasional 2025–2026.',
  },
  {
    title: '3. AI Asisten Perencana Kegiatan',
    body: 'Gunakan tombol robot AI di pojok kanan atau halaman AI Asisten untuk membuat draf rundown, anggaran, dan langsung mengisi proposal otomatis.',
  },
  {
    title: '4. Pengingat Otomatis Multi-Saluran',
    body: 'Aktifkan pengingat H-7, H-3, H-1, hingga Hari-H lewat Bel In-App, WhatsApp, Email, dan Google Calendar.',
  },
];

export function OnboardingTour() {
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  });
  const [step, setStep] = useState(0);

  if (dismissed) return null;

  const finish = () => {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    setDismissed(true);
  };

  const current = TOUR_STEPS[step];

  return (
    <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            Panduan Singkat EventCampus · Langkah {step + 1}/{TOUR_STEPS.length}
          </p>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
            {current.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
            {current.body}
          </p>
        </div>
        <button
          type="button"
          onClick={finish}
          aria-label="Tutup panduan"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900/40 shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-amber-200/70 dark:border-amber-800/60">
        <button
          type="button"
          onClick={finish}
          className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
        >
          Lewati panduan
        </button>
        {step < TOUR_STEPS.length - 1 ? (
          <Button type="button" size="sm" variant="primary" onClick={() => setStep((s) => s + 1)}>
            Berikutnya
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" size="sm" variant="accent" onClick={finish}>
            Mulai Gunakan
          </Button>
        )}
      </div>
    </div>
  );
}
