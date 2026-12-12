import { jsPDF } from 'jspdf';
import {
  authorizeGoogleWorkspace,
  getWorkspaceAccessToken,
} from './firebase';
import type {
  BudgetItem,
  EvaluasiItem,
  Kegiatan,
  PanitiaMember,
  RealisasiItem,
  RundownItem,
  TimelineTask,
} from '../types';
import { formatRupiah, formatTanggalIndonesia } from './utils';

// Anti-spam rate limiter: max 5 outbound WA/Email dispatches per minute per user
const dispatchTimestamps = new Map<string, number[]>();
const MAX_MESSAGES_PER_MINUTE = 5;

export function checkOutboundRateLimit(userId: string): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (dispatchTimestamps.get(userId) || []).filter((t) => t > windowStart);
  dispatchTimestamps.set(userId, recent);

  if (recent.length >= MAX_MESSAGES_PER_MINUTE) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  return {
    allowed: true,
    remaining: MAX_MESSAGES_PER_MINUTE - recent.length,
    retryAfterSec: 0,
  };
}

export function recordOutboundDispatch(userId: string): void {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (dispatchTimestamps.get(userId) || []).filter((t) => t > windowStart);
  recent.push(now);
  dispatchTimestamps.set(userId, recent);
}

export function normalizeIndonesianPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const normalized = normalizeIndonesianPhone(phone);
  const encoded = encodeURIComponent(text);
  if (normalized) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildWhatsAppMessageTemplate(
  type: 'undangan' | 'broadcast' | 'reminder' | 'share_proposal',
  kegiatan: Kegiatan,
  customNote?: string
): string {
  const tanggal = formatTanggalIndonesia(kegiatan.tanggalMulai);
  if (type === 'undangan') {
    return [
      `*UNDANGAN RAPAT PANITIA — ${kegiatan.judul.toUpperCase()}*`,
      '',
      `Yth. Rekan Panitia/Guru,`,
      `Mohon kehadirannya untuk koordinasi persiapan kegiatan:`,
      `- Kegiatan: ${kegiatan.judul}`,
      `- Jadwal Acara: ${tanggal}`,
      `- Lokasi: ${kegiatan.lokasi || 'Lingkungan Sekolah'}`,
      customNote ? `- Catatan: ${customNote}` : '',
      '',
      `Terima kasih. — EventCampus SMA`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (type === 'reminder') {
    return [
      `*PENGINGAT KEGIATAN — ${kegiatan.judul}*`,
      `Pelaksanaan: ${tanggal}`,
      `Lokasi: ${kegiatan.lokasi || 'Sekolah'}`,
      customNote ? `Detail: ${customNote}` : 'Mohon pastikan seluruh persiapan divisi berjalan sesuai timeline.',
      '',
      `— EventCampus SMA`,
    ].join('\n');
  }
  if (type === 'share_proposal') {
    return [
      `*RINGKASAN PROPOSAL KEGIATAN*`,
      `Judul: ${kegiatan.judul}`,
      `Tema: ${kegiatan.tema || '-'}`,
      `Tanggal: ${tanggal}`,
      `Lokasi: ${kegiatan.lokasi || '-'}`,
      `Estimasi Anggaran: ${formatRupiah(kegiatan.totalAnggaran || 0)}`,
      `Status: ${kegiatan.status}`,
      '',
      `Dikirim melalui EventCampus SMA`,
    ].join('\n');
  }
  return [
    `*INFO PANITIA — ${kegiatan.judul}*`,
    customNote || `Update terbaru mengenai pelaksanaan kegiatan pada ${tanggal}.`,
    `— EventCampus SMA`,
  ].join('\n');
}

export async function ensureWorkspaceToken(): Promise<string> {
  const cached = getWorkspaceAccessToken();
  if (cached) return cached;
  const { accessToken } = await authorizeGoogleWorkspace();
  return accessToken;
}

export async function sendEmailViaGmailApi(params: {
  to: string;
  subject: string;
  bodyText: string;
}): Promise<void> {
  const accessToken = await ensureWorkspaceToken();
  const mimeLines = [
    `To: ${params.to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(params.subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    btoa(unescape(encodeURIComponent(params.bodyText))),
  ].join('\r\n');

  const rawEncoded = btoa(mimeLines)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: rawEncoded }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gmail API gagal (${res.status}): ${errBody}`);
  }
}

export async function addEventToGoogleCalendarApi(kegiatan: Kegiatan): Promise<{
  htmlLink?: string;
}> {
  const accessToken = await ensureWorkspaceToken();
  const start = kegiatan.tanggalMulai;
  // End date in Google Calendar all-day events is exclusive, so add 1 day
  const endObj = new Date(kegiatan.tanggalSelesai || kegiatan.tanggalMulai);
  endObj.setDate(endObj.getDate() + 1);
  const exclusiveEnd = endObj.toISOString().slice(0, 10);

  const payload = {
    summary: `[EventCampus] ${kegiatan.judul}`,
    location: kegiatan.lokasi || 'SMA Swasta',
    description: `${kegiatan.tema ? `Tema: ${kegiatan.tema}\n` : ''}${kegiatan.deskripsi || ''}\nStatus: ${kegiatan.status}`,
    start: { date: start },
    end: { date: exclusiveEnd },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 1440 }, // H-1 (24 jam)
        { method: 'popup', minutes: 4320 }, // H-3 (72 jam)
      ],
    },
  };

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Google Calendar API gagal (${res.status}): ${errBody}`);
  }

  return (await res.json()) as { htmlLink?: string };
}

export function buildGoogleCalendarTemplateUrl(kegiatan: Kegiatan): string {
  const startCompact = kegiatan.tanggalMulai.replace(/-/g, '');
  const endObj = new Date(kegiatan.tanggalSelesai || kegiatan.tanggalMulai);
  endObj.setDate(endObj.getDate() + 1);
  const endCompact = endObj.toISOString().slice(0, 10).replace(/-/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[EventCampus] ${kegiatan.judul}`,
    dates: `${startCompact}/${endCompact}`,
    details: kegiatan.deskripsi || kegiatan.tema || 'Kegiatan SMA EventCampus',
    location: kegiatan.lokasi || 'SMA Swasta',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function exportProposalPdf(params: {
  kegiatan: Kegiatan;
  panitia: PanitiaMember[];
  budgetItems: BudgetItem[];
  rundown: RundownItem[];
  timeline: TimelineTask[];
}) {
  const { kegiatan, panitia, budgetItems, rundown, timeline } = params;
  const doc = new jsPDF();
  let y = 18;

  const ensureSpace = (needed = 16) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 18;
    }
  };

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('PROPOSAL KEGIATAN SMA — EVENTCAMPUS', 14, y);
  y += 8;

  doc.setFontSize(12);
  doc.text(kegiatan.judul, 14, y);
  y += 6;

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Kategori: ${kegiatan.kategori || '-'} | Status: ${kegiatan.status} | Lokasi: ${kegiatan.lokasi || '-'}`,
    14,
    y
  );
  y += 5;
  doc.text(
    `Tanggal: ${kegiatan.tanggalMulai} s/d ${kegiatan.tanggalSelesai}`,
    14,
    y
  );
  y += 8;

  if (kegiatan.tema || kegiatan.deskripsi) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.text('1. Konsep & Deskripsi', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(
      `${kegiatan.tema ? `Tema: ${kegiatan.tema}\n` : ''}${kegiatan.deskripsi || ''}`,
      180
    );
    doc.text(lines, 14, y);
    y += lines.length * 4.8 + 4;
  }

  if (kegiatan.tujuan || kegiatan.targetPeserta) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.text('2. Tujuan & Target Peserta', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(
      `Tujuan: ${kegiatan.tujuan || '-'}\nTarget Peserta: ${kegiatan.targetPeserta || '-'}`,
      180
    );
    doc.text(lines, 14, y);
    y += lines.length * 4.8 + 4;
  }

  if (panitia.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.text('3. Susunan Panitia', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    panitia.forEach((p, idx) => {
      ensureSpace(7);
      doc.text(`${idx + 1}. ${p.nama} — ${p.jabatan} (Divisi ${p.divisi})`, 16, y);
      y += 5;
    });
    y += 3;
  }

  if (budgetItems.length > 0) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.text('4. Rencana Anggaran Biaya (RAB)', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    let total = 0;
    budgetItems.forEach((b, idx) => {
      ensureSpace(7);
      const subtotal = b.qty * b.hargaSatuan;
      total += subtotal;
      doc.text(
        `${idx + 1}. ${b.namaItem} (${b.qty} ${b.satuan || 'unit'} x ${formatRupiah(b.hargaSatuan)}) = ${formatRupiah(subtotal)}`,
        16,
        y
      );
      y += 5;
    });
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Estimasi Anggaran: ${formatRupiah(total)}`, 16, y);
    y += 7;
  }

  if (rundown.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.text('5. Susunan Acara (Rundown)', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    rundown.forEach((r) => {
      ensureSpace(7);
      doc.text(
        `• ${r.waktuMulai}-${r.waktuSelesai}: ${r.sesi} (PJ: ${r.penanggungJawab || '-'})`,
        16,
        y
      );
      y += 5;
    });
    y += 3;
  }

  if (timeline.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.text('6. Timeline Persiapan', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    timeline.forEach((t) => {
      ensureSpace(7);
      doc.text(`• ${t.deadline} — ${t.judul} (${t.picName || 'Panitia'}) [${t.status}]`, 16, y);
      y += 5;
    });
  }

  doc.save(`Proposal_${kegiatan.judul.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}

export function exportProposalWord(params: {
  kegiatan: Kegiatan;
  panitia: PanitiaMember[];
  budgetItems: BudgetItem[];
  rundown: RundownItem[];
  timeline: TimelineTask[];
}) {
  const { kegiatan, panitia, budgetItems, rundown, timeline } = params;
  const totalBudget = budgetItems.reduce((acc, b) => acc + b.qty * b.hargaSatuan, 0);

  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
    <head><meta charset='utf-8'><title>${kegiatan.judul}</title></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.5;">
      <h2>PROPOSAL KEGIATAN SMA: ${kegiatan.judul}</h2>
      <p><strong>Kategori:</strong> ${kegiatan.kategori || '-'} | <strong>Status:</strong> ${kegiatan.status}</p>
      <p><strong>Tanggal:</strong> ${kegiatan.tanggalMulai} s/d ${kegiatan.tanggalSelesai} | <strong>Lokasi:</strong> ${kegiatan.lokasi || '-'}</p>
      <h3>1. Konsep & Tema</h3>
      <p><strong>Tema:</strong> ${kegiatan.tema || '-'}</p>
      <p>${kegiatan.deskripsi || '-'}</p>
      <h3>2. Tujuan & Target Peserta</h3>
      <p>${kegiatan.tujuan || '-'}</p>
      <p><strong>Target Peserta:</strong> ${kegiatan.targetPeserta || '-'}</p>
      <h3>3. Susunan Panitia</h3>
      <ul>${panitia.map((p) => `<li>${p.nama} — ${p.jabatan} (${p.divisi})</li>`).join('')}</ul>
      <h3>4. Rencana Anggaran Biaya</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%;">
        <tr><th>Item</th><th>Kategori</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr>
        ${budgetItems
          .map(
            (b) =>
              `<tr><td>${b.namaItem}</td><td>${b.kategori}</td><td>${b.qty} ${b.satuan || ''}</td><td>${formatRupiah(b.hargaSatuan)}</td><td>${formatRupiah(b.qty * b.hargaSatuan)}</td></tr>`
          )
          .join('')}
      </table>
      <p><strong>Total RAB: ${formatRupiah(totalBudget)}</strong></p>
      <h3>5. Rundown Acara</h3>
      <ul>${rundown.map((r) => `<li>${r.waktuMulai} - ${r.waktuSelesai}: ${r.sesi} (${r.penanggungJawab || '-'})</li>`).join('')}</ul>
      <h3>6. Timeline Persiapan</h3>
      <ul>${timeline.map((t) => `<li>${t.deadline}: ${t.judul} — ${t.picName || '-'} (${t.status})</li>`).join('')}</ul>
    </body></html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Proposal_${kegiatan.judul.replace(/[^a-zA-Z0-9]+/g, '_')}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportEvaluationPdf(params: {
  kegiatan: Kegiatan;
  realisasi: RealisasiItem[];
  evaluasi: EvaluasiItem[];
}) {
  const { kegiatan, realisasi, evaluasi } = params;
  const doc = new jsPDF();
  let y = 18;

  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN REALISASI & EVALUASI KEGIATAN', 14, y);
  y += 8;

  doc.setFontSize(12);
  doc.text(kegiatan.judul, 14, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Pelaksanaan: ${kegiatan.tanggalMulai} s/d ${kegiatan.tanggalSelesai} | Lokasi: ${kegiatan.lokasi || '-'}`,
    14,
    y
  );
  y += 9;

  const totalPlan = realisasi.reduce((s, r) => s + r.anggaranRencana, 0);
  const totalActual = realisasi.reduce((s, r) => s + r.anggaranRealisasi, 0);

  doc.setFont('helvetica', 'bold');
  doc.text('1. Perbandingan Anggaran Rencana vs Realisasi', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  realisasi.forEach((r, idx) => {
    if (y > 275) {
      doc.addPage();
      y = 18;
    }
    doc.text(
      `${idx + 1}. ${r.namaItem} — Rencana: ${formatRupiah(r.anggaranRencana)} | Realisasi: ${formatRupiah(r.anggaranRealisasi)}`,
      16,
      y
    );
    y += 5;
  });
  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.text(
    `Total Rencana: ${formatRupiah(totalPlan)} | Total Realisasi: ${formatRupiah(totalActual)}`,
    16,
    y
  );
  y += 9;

  doc.text('2. Catatan Evaluasi & Rekomendasi', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  evaluasi.forEach((ev, idx) => {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    doc.text(
      `Reviewer #${idx + 1}: ${ev.reviewerName || 'Panitia/Pembina'} — Rating: ${ev.rating}/5`,
      16,
      y
    );
    y += 5;
    const lines = doc.splitTextToSize(
      `Kelebihan: ${ev.kelebihan || '-'}\nKendala: ${ev.kendala || '-'}\nRekomendasi: ${ev.rekomendasi}`,
      178
    );
    doc.text(lines, 16, y);
    y += lines.length * 4.8 + 4;
  });

  doc.save(`Laporan_Evaluasi_${kegiatan.judul.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}
