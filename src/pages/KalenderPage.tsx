import { useEffect, useRef, useState } from 'react';
import FullCalendar, { type CalendarRef, type EventClickInfo } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import idLocale from '@fullcalendar/react/locales/id';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck2,
  CalendarPlus,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import { checkHolidayConflict, getNextWorkingDay } from '../lib/holidayUtils';
import type { Kegiatan } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShareModal } from '../components/ShareModal';

export function KalenderPage() {
  const navigate = useNavigate();
  const calendarRef = useRef<CalendarRef | null>(null);
  const touchStartX = useRef<number | null>(null);

  const { profile, previewRole } = useAuthStore();
  const {
    kegiatanList,
    holidays,
    holidaySource,
    loadingHolidays,
    loadKegiatan,
    refreshHolidays,
    updateKegiatan,
  } = useEventStore();
  const { addToast } = useUIStore();

  const [selectedKegiatan, setSelectedKegiatan] = useState<Kegiatan | null>(null);
  const [selectedHolidayInfo, setSelectedHolidayInfo] = useState<{
    date: string;
    name: string;
    isNational: boolean;
  } | null>(null);
  const [shareTarget, setShareTarget] = useState<Kegiatan | null>(null);

  const activeRole = previewRole || profile?.role || 'siswa_osis';

  useEffect(() => {
    void loadKegiatan(activeRole);
    void refreshHolidays();
  }, [activeRole, loadKegiatan, refreshHolidays]);

  const calendarEvents = [
    ...holidays.map((h) => ({
      id: `holiday_${h.date}`,
      title: h.name,
      start: h.date,
      allDay: true,
      backgroundColor: '#DC2626',
      borderColor: '#B91C1C',
      textColor: '#FFFFFF',
      extendedProps: { kind: 'holiday', holiday: h },
    })),
    ...kegiatanList.map((k) => {
      const endExclusive = new Date(k.tanggalSelesai || k.tanggalMulai);
      endExclusive.setDate(endExclusive.getDate() + 1);
      return {
        id: `kegiatan_${k.id}`,
        title: `${k.judul} (${k.status})`,
        start: k.tanggalMulai,
        end: endExclusive.toISOString().slice(0, 10),
        allDay: true,
        backgroundColor: '#0F294A',
        borderColor: '#173B66',
        textColor: '#FFFFFF',
        extendedProps: { kind: 'kegiatan', kegiatan: k },
      };
    }),
  ];

  const conflictingEvents = kegiatanList.filter(
    (k) => checkHolidayConflict(k.tanggalMulai, k.tanggalSelesai, holidays).length > 0
  );

  const handleEventClick = (arg: EventClickInfo) => {
    const props = arg.event.extendedProps as {
      kind?: string;
      kegiatan?: Kegiatan;
      holiday?: { date: string; name: string; isNationalHoliday: boolean };
    };
    if (props.kind === 'kegiatan' && props.kegiatan) {
      setSelectedHolidayInfo(null);
      setSelectedKegiatan(props.kegiatan);
    } else if (props.kind === 'holiday' && props.holiday) {
      setSelectedKegiatan(null);
      setSelectedHolidayInfo({
        date: props.holiday.date,
        name: props.holiday.name,
        isNational: props.holiday.isNationalHoliday,
      });
    }
  };

  const handleAvoidHolidayForSelected = async (kegiatan: Kegiatan) => {
    const safeDate = getNextWorkingDay(kegiatan.tanggalMulai, holidays);
    await updateKegiatan(kegiatan.id, {
      tanggalMulai: safeDate,
      tanggalSelesai: safeDate,
    });
    setSelectedKegiatan({ ...kegiatan, tanggalMulai: safeDate, tanggalSelesai: safeDate });
    addToast({
      title: 'Jadwal diperbarui',
      description: `${kegiatan.judul} dipindahkan ke ${safeDate}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Kalender Kegiatan & Hari Libur Nasional
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sumber libur: {holidaySource} · {holidays.length} tanggal libur 2025–2026
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loadingHolidays}
            onClick={async () => {
              await refreshHolidays();
              addToast({
                title: 'Data libur diperbarui',
                description: 'Kalender libur nasional telah disinkronkan.',
                variant: 'success',
              });
            }}
          >
            <RefreshCw className={`h-4 w-4 ${loadingHolidays ? 'animate-spin' : ''}`} />
            Refresh Libur Nasional
          </Button>
        </div>
      </div>

      {/* Conflict Alert */}
      {conflictingEvents.length > 0 && (
        <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-red-800 dark:text-red-200">
              Ada <strong>{conflictingEvents.length} kegiatan</strong> bertepatan dengan hari
              libur nasional: {conflictingEvents.map((e) => e.judul).join(', ')}.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="accent"
            onClick={() => void handleAvoidHolidayForSelected(conflictingEvents[0])}
          >
            <CalendarCheck2 className="h-4 w-4" />
            Hindari tanggal libur
          </Button>
        </div>
      )}

      {/* FullCalendar Container with Swipe Gestures on Mobile */}
      <Card
        className="p-3 sm:p-5 overflow-hidden"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const diff = endX - touchStartX.current;
          const api = calendarRef.current?.getApi();
          if (api && Math.abs(diff) > 60) {
            if (diff > 0) api.prev();
            else api.next();
          }
          touchStartX.current = null;
        }}
      >
        <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 flex flex-wrap items-center justify-between gap-2">
          <span>Biru Tua: Kegiatan SMA · Merah: Libur Nasional & Cuti Bersama</span>
          <span className="lg:hidden">Geser kiri/kanan untuk ganti bulan</span>
        </div>

        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale={idLocale}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          height="auto"
          events={calendarEvents}
          eventClick={handleEventClick}
          eventDidMount={(info) => {
            info.el.setAttribute('title', info.event.title);
          }}
        />
      </Card>

      {/* Selected Event or Holiday Detail Card */}
      {selectedHolidayInfo && (
        <Card className="p-5 flex items-start justify-between gap-4 border-red-200 dark:border-red-900">
          <div>
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {selectedHolidayInfo.isNational ? 'Hari Libur Nasional' : 'Cuti Bersama'} ·{' '}
              {selectedHolidayInfo.date}
            </p>
            <h3 className="font-display text-base font-bold mt-1">
              {selectedHolidayInfo.name}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Disarankan tidak menjadwalkan kegiatan belajar-mengajar atau rapat pada tanggal ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedHolidayInfo(null)}
            aria-label="Tutup detail libur"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </Card>
      )}

      {selectedKegiatan && (
        <Card className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {selectedKegiatan.kategori || 'Kegiatan'} · {selectedKegiatan.status}
              </p>
              <h3 className="font-display text-lg font-bold">{selectedKegiatan.judul}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {selectedKegiatan.tanggalMulai} s/d {selectedKegiatan.tanggalSelesai} ·{' '}
                {selectedKegiatan.lokasi || 'Sekolah'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKegiatan(null)}
              aria-label="Tutup detail kegiatan"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => navigate(`/proposal?id=${selectedKegiatan.id}`)}
            >
              Buka Proposal
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShareTarget(selectedKegiatan)}
            >
              <CalendarPlus className="h-4 w-4" />
              Sinkron Google Calendar / Share
            </Button>
            {checkHolidayConflict(
              selectedKegiatan.tanggalMulai,
              selectedKegiatan.tanggalSelesai,
              holidays
            ).length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="accent"
                onClick={() => void handleAvoidHolidayForSelected(selectedKegiatan)}
              >
                <CalendarCheck2 className="h-4 w-4" />
                Hindari tanggal libur
              </Button>
            )}
          </div>
        </Card>
      )}

      {shareTarget && (
        <ShareModal kegiatan={shareTarget} onClose={() => setShareTarget(null)} />
      )}
    </div>
  );
}
