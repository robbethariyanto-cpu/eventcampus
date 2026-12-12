import { useState } from 'react';
import {
  CalendarPlus,
  Mail,
  MessageCircle,
  Send,
  X,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import type { Kegiatan } from '../types';
import {
  addEventToGoogleCalendarApi,
  buildGoogleCalendarTemplateUrl,
  buildWhatsAppMessageTemplate,
  buildWhatsAppUrl,
  checkOutboundRateLimit,
  recordOutboundDispatch,
  sendEmailViaGmailApi,
} from '../lib/integrations';
import { useAuthStore } from '../stores/useAuthStore';
import { useUIStore } from '../stores/useUIStore';
import { Button } from './ui/Button';
import { cn } from '../lib/utils';

interface ShareModalProps {
  kegiatan: Kegiatan;
  onClose: () => void;
}

export function ShareModal({ kegiatan, onClose }: ShareModalProps) {
  const { firebaseUser } = useAuthStore();
  const { addToast } = useUIStore();
  const uid = firebaseUser?.uid || 'anon';

  const [tab, setTab] = useState<'wa' | 'email' | 'gcal'>('wa');
  const [waType, setWaType] = useState<'undangan' | 'broadcast' | 'reminder' | 'share_proposal'>('share_proposal');
  const [waPhone, setWaPhone] = useState('');
  const [waNote, setWaNote] = useState('');

  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState(
    `[EventCampus] ${kegiatan.judul} — Info & Koordinasi`
  );
  const [emailBody, setEmailBody] = useState(
    buildWhatsAppMessageTemplate('share_proposal', kegiatan)
  );
  const [confirmEmailOpen, setConfirmEmailOpen] = useState(false);
  const [confirmGCalOpen, setConfirmGCalOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const waMessage = buildWhatsAppMessageTemplate(waType, kegiatan, waNote);
  const rateInfo = checkOutboundRateLimit(uid);

  const handleOpenWhatsApp = () => {
    const rate = checkOutboundRateLimit(uid);
    if (!rate.allowed) {
      addToast({
        title: 'Batas pengiriman tercapai',
        description: `Anti-spam aktif: maksimal 5 pesan/menit. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        variant: 'warning',
      });
      return;
    }
    recordOutboundDispatch(uid);
    const url = buildWhatsAppUrl(waPhone, waMessage);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    addToast({
      title: 'WhatsApp dibuka',
      description: `Sisa kuota kirim menit ini: ${rate.remaining - 1}/5.`,
      variant: 'success',
    });
  };

  const handleSendGmail = async () => {
    if (!emailTo.trim()) {
      addToast({
        title: 'Alamat email kosong',
        description: 'Masukkan alamat email tujuan terlebih dahulu.',
        variant: 'warning',
      });
      return;
    }
    const rate = checkOutboundRateLimit(uid);
    if (!rate.allowed) {
      addToast({
        title: 'Batas pengiriman tercapai',
        description: `Tunggu ${rate.retryAfterSec} detik sebelum mengirim email lagi.`,
        variant: 'warning',
      });
      return;
    }

    setBusy(true);
    try {
      await sendEmailViaGmailApi({
        to: emailTo.trim(),
        subject: emailSubject.trim(),
        bodyText: emailBody,
      });
      recordOutboundDispatch(uid);
      setConfirmEmailOpen(false);
      addToast({
        title: 'Email terkirim via Gmail',
        description: `Pesan berhasil dikirim ke ${emailTo.trim()}.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Gagal mengirim via Gmail API',
        description:
          err instanceof Error
            ? err.message
            : 'Pastikan Anda memberi izin akses Gmail pada popup Google.',
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddGoogleCalendar = async () => {
    setBusy(true);
    try {
      await addEventToGoogleCalendarApi(kegiatan);
      setConfirmGCalOpen(false);
      addToast({
        title: 'Ditambahkan ke Google Calendar',
        description: 'Jadwal kegiatan beserta pengingat H-1 & H-3 telah tersinkron.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Sinkronisasi Calendar gagal',
        description:
          err instanceof Error
            ? err.message
            : 'Anda juga dapat menggunakan tautan buka Google Calendar di bawah.',
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-h-[90vh] overflow-y-auto shadow-xl"
        role="dialog"
        aria-label="Bagikan dan Integrasi Kegiatan"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              Bagikan & Integrasi Jadwal
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {kegiatan.judul} · Kuota kirim: {rateInfo.remaining}/5 per menit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Channel Selector */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-5">
          {[
            { id: 'wa' as const, label: 'WhatsApp', icon: MessageCircle },
            { id: 'email' as const, label: 'Gmail', icon: Mail },
            { id: 'gcal' as const, label: 'Calendar', icon: CalendarPlus },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-gold-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'wa' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'share_proposal' as const, label: 'Proposal' },
                { id: 'undangan' as const, label: 'Undangan' },
                { id: 'reminder' as const, label: 'Reminder' },
                { id: 'broadcast' as const, label: 'Broadcast' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWaType(t.id)}
                  className={cn(
                    'min-h-[38px] rounded-xl text-xs font-medium border transition-colors cursor-pointer',
                    waType === t.id
                      ? 'border-navy-900 bg-navy-900 text-white dark:border-gold-500 dark:bg-gold-500 dark:text-navy-950'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nomor WhatsApp Tujuan (opsional, kosongkan untuk pilih kontak di WA)
              </label>
              <input
                type="tel"
                placeholder="628123456789"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Tambahan
              </label>
              <input
                type="text"
                placeholder="Misal: Rapat di Ruang OSIS pukul 15.00 WIB"
                value={waNote}
                onChange={(e) => setWaNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {waMessage}
            </div>

            <Button type="button" variant="primary" className="w-full" onClick={handleOpenWhatsApp}>
              <MessageCircle className="h-4 w-4" />
              Kirim lewat WhatsApp (wa.me)
            </Button>
          </div>
        )}

        {tab === 'email' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Tujuan
              </label>
              <input
                type="email"
                placeholder="pembina@smaswasta.sch.id"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subjek Email
              </label>
              <input
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Isi Pesan
              </label>
              <textarea
                rows={5}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </div>

            {!confirmEmailOpen ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="primary"
                  className="flex-1"
                  onClick={() => setConfirmEmailOpen(true)}
                >
                  <Send className="h-4 w-4" />
                  Kirim via Gmail API
                </Button>
                <a
                  href={`mailto:${encodeURIComponent(emailTo)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-4 w-4" />
                  Aplikasi Email
                </a>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    Konfirmasi pengiriman: Email berjudul <strong>{emailSubject}</strong> akan
                    dikirim langsung dari akun Gmail Anda ke{' '}
                    <strong>{emailTo || '(belum diisi)'}</strong>.
                  </p>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmEmailOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleSendGmail()}
                  >
                    {busy ? 'Mengirim...' : 'Konfirmasi & Kirim'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'gcal' && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5 text-sm">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                [EventCampus] {kegiatan.judul}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Tanggal: {kegiatan.tanggalMulai} s/d {kegiatan.tanggalSelesai}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Lokasi: {kegiatan.lokasi || 'SMA Swasta'}
              </p>
              <p className="text-xs text-navy-700 dark:text-gold-400 font-medium pt-1">
                Pengingat otomatis disertakan: H-3 (72 jam) dan H-1 (24 jam)
              </p>
            </div>

            {!confirmGCalOpen ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="primary"
                  className="flex-1"
                  onClick={() => setConfirmGCalOpen(true)}
                >
                  <CalendarPlus className="h-4 w-4" />
                  Tambahkan ke Google Calendar
                </Button>
                <a
                  href={buildGoogleCalendarTemplateUrl(kegiatan)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-4 w-4" />
                  Tautan Manual
                </a>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                  Konfirmasi penambahan agenda: Acara <strong>{kegiatan.judul}</strong> pada{' '}
                  <strong>{kegiatan.tanggalMulai}</strong> beserta pengingat H-1 dan H-3 akan
                  ditambahkan ke Google Calendar utama Anda.
                </p>
                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmGCalOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleAddGoogleCalendar()}
                  >
                    {busy ? 'Menambahkan...' : 'Konfirmasi Tambahkan'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
