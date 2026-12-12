import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Sparkles, Wand2 } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import { getNextWorkingDay } from '../lib/holidayUtils';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

interface AutoFillPayload {
  reply?: string;
  proposal?: {
    judul?: string;
    kategori?: string;
    tema?: string;
    deskripsi?: string;
    tujuan?: string;
    targetPeserta?: string;
    lokasi?: string;
    tanggalMulai?: string;
    tanggalSelesai?: string;
  };
  budgetItems?: Array<{
    namaItem: string;
    kategori: string;
    qty: number;
    satuan?: string;
    hargaSatuan: number;
  }>;
  rundownItems?: Array<{
    waktuMulai: string;
    waktuSelesai: string;
    sesi: string;
    penanggungJawab?: string;
    lokasi?: string;
  }>;
  timelineTasks?: Array<{
    judul: string;
    deadline: string;
    picName?: string;
  }>;
}

export function AIAssistantPage() {
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const {
    holidays,
    kegiatanList,
    chatHistory,
    loadChatHistory,
    appendChatMessage,
    createKegiatan,
    addBudgetItem,
    addRundownItem,
    addTimelineTask,
  } = useEventStore();
  const { addToast } = useUIStore();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  const [lastDraft, setLastDraft] = useState<AutoFillPayload | null>(null);

  useEffect(() => {
    void loadChatHistory();
  }, [loadChatHistory]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setInput('');
    setSending(true);
    try {
      await appendChatMessage('user', clean);
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
if (!apiKey) throw new Error('API Key Gemini belum diset di environment variables.');

const historyText = chatHistory.slice(-8).map((c) => `${c.role}: ${c.content}`).join('\n');
const systemPrompt = `Kamu adalah asisten perencana kegiatan SMA. Jawab dengan singkat, jelas, dan terstruktur dalam Bahasa Indonesia.
Konteks Hari Libur: ${JSON.stringify(holidays)}
Konteks Proposal Aktif: ${activeProposal ? activeProposal.judul : 'Tidak ada'}

Riwayat Percakapan:
${historyText}

User: ${clean}
Assistant:`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: systemPrompt }] }]
    })
  }
);

const data = await res.json();
if (!res.ok) throw new Error(data.error?.message || 'Gagal menghubungi AI.');
const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Maaf, saya tidak bisa merespons saat ini.';
await appendChatMessage('assistant', replyText);
    } catch (err) {
      addToast({
        title: 'AI Asisten gagal merespons',
        description: err instanceof Error ? err.message : 'Coba beberapa saat lagi.',
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  };

  const handleGenerateProposalFromChat = async () => {
    const promptBasis =
      input.trim() ||
      chatHistory
        .slice(-4)
        .map((c) => `${c.role}: ${c.content}`)
        .join('\n') ||
      'Buatkan draf proposal Pentas Seni SMA 1 hari bulan depan.';

    setAutoFilling(true);
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

const promptJSON = `Buatkan draf proposal kegiatan sekolah berdasarkan permintaan: "${promptBasis}".
Kembalikan HANYA format JSON valid (tanpa markdown) dengan struktur:
{
  "reply": "penjelasan singkat",
  "proposal": { "judul": "...", "kategori": "OSIS", "tema": "...", "deskripsi": "...", "tujuan": "...", "targetPeserta": "...", "lokasi": "...", "tanggalMulai": "YYYY-MM-DD", "tanggalSelesai": "YYYY-MM-DD" },
  "budgetItems": [{ "namaItem": "...", "kategori": "...", "qty": 1, "satuan": "unit", "hargaSatuan": 10000 }],
  "rundownItems": [{ "waktuMulai": "08:00", "waktuSelesai": "09:00", "sesi": "...", "penanggungJawab": "...", "lokasi": "..." }],
  "timelineTasks": [{ "judul": "...", "deadline": "YYYY-MM-DD", "picName": "..." }]
}`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptJSON }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  }
);

const aiData = await res.json();
if (!res.ok) throw new Error(aiData.error?.message || 'Gagal membuat draf proposal.');

const rawText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
let data: AutoFillPayload;
try {
  data = JSON.parse(rawText);
} catch (e) {
  throw new Error('Format balasan AI tidak valid.');
}
      setLastDraft(data);
      if (data.reply) {
        await appendChatMessage('assistant', `[Draf Proposal Siap] ${data.reply}`);
      }
      addToast({
        title: 'Draf proposal AI siap',
        description: 'Klik "Terapkan ke Wizard Proposal" untuk menyimpan ke Firestore.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Gagal membuat draf',
        description: err instanceof Error ? err.message : 'Periksa koneksi Anda.',
        variant: 'error',
      });
    } finally {
      setAutoFilling(false);
    }
  };

  const handleApplyDraftToFirestore = async () => {
    if (!lastDraft?.proposal) return;
    setAutoFilling(true);
    try {
      const p = lastDraft.proposal;
      const safeStart = getNextWorkingDay(
        p.tanggalMulai || new Date().toISOString().slice(0, 10),
        holidays
      );
      const id = await createKegiatan({
        judul: p.judul || 'Proposal Kegiatan AI',
        kategori: p.kategori || 'OSIS',
        tema: p.tema || '',
        deskripsi: p.deskripsi || '',
        tujuan: p.tujuan || '',
        targetPeserta: p.targetPeserta || 'Siswa SMA',
        lokasi: p.lokasi || 'Aula Sekolah',
        tanggalMulai: safeStart,
        tanggalSelesai: p.tanggalSelesai && p.tanggalSelesai >= safeStart ? p.tanggalSelesai : safeStart,
        status: 'Draft',
        visibility: 'sekolah',
        totalAnggaran: 0,
        ownerName: profile?.displayName || 'Panitia',
      });

      if (!id) return;

      for (const b of (lastDraft.budgetItems || []).slice(0, 10)) {
        await addBudgetItem(id, {
          namaItem: b.namaItem,
          kategori: b.kategori || 'Operasional',
          qty: Number(b.qty) || 1,
          satuan: b.satuan || 'unit',
          hargaSatuan: Number(b.hargaSatuan) || 0,
        });
      }

      for (const r of (lastDraft.rundownItems || []).slice(0, 10)) {
        await addRundownItem(id, {
          waktuMulai: r.waktuMulai || '08:00',
          waktuSelesai: r.waktuSelesai || '09:00',
          sesi: r.sesi,
          penanggungJawab: r.penanggungJawab || 'Sie Acara',
          lokasi: r.lokasi || p.lokasi || 'Sekolah',
        });
      }

      for (const t of (lastDraft.timelineTasks || []).slice(0, 6)) {
        await addTimelineTask(id, {
          judul: t.judul,
          deadline: getNextWorkingDay(t.deadline || safeStart, holidays),
          picName: t.picName || 'Panitia',
          status: 'pending',
          reminderOffsets: [7, 3, 1, 0],
        });
      }

      addToast({
        title: 'Proposal otomatis tersimpan',
        description: 'Membuka Wizard Proposal untuk peninjauan akhir.',
        variant: 'success',
      });
      navigate(`/proposal?id=${id}`);
    } finally {
      setAutoFilling(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 flex flex-col gap-4">
        <Card className="p-4 sm:p-5 flex flex-col h-[560px]">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold">AI Asisten Perencana SMA</h2>
                <p className="text-xs text-slate-500">
                  Rundown · RAB · Panitia · Timeline · Cek Hari Libur
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="accent"
              disabled={autoFilling}
              onClick={() => void handleGenerateProposalFromChat()}
            >
              <Wand2 className="h-4 w-4" />
              {autoFilling ? 'Menyusun...' : 'Buat Draf Proposal'}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {chatHistory.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Mulai percakapan dengan meminta rundown, estimasi budget, struktur panitia, atau
                pengecekan hari libur nasional. Anda juga dapat menekan{' '}
                <strong>Buat Draf Proposal</strong> untuk mengisi form proposal otomatis dari
                percakapan.
              </div>
            ) : (
              chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'ml-10 sm:ml-20 rounded-2xl rounded-br-xs bg-navy-900 text-white px-4 py-3 text-sm leading-relaxed'
                      : 'mr-6 sm:mr-14 rounded-2xl rounded-bl-xs bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed'
                  }
                >
                  {msg.content}
                </div>
              ))
            )}
            {sending && (
              <p className="text-xs text-slate-500 px-2">AI sedang menyusun rekomendasi...</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              placeholder="Contoh: Buatkan rundown & RAB Pensi SMA untuk 500 siswa..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
            />
            <Button type="submit" disabled={sending || !input.trim()}>
              <Send className="h-4 w-4" />
              Kirim
            </Button>
          </form>
        </Card>
      </div>

      {/* Right Column: Quick Prompts & Auto-fill Preview */}
      <div className="space-y-4">
        <Card className="p-5 space-y-3">
          <h3 className="font-display text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold-500" />
            Prompt Cepat
          </h3>
          <div className="space-y-2">
            {[
              'Buatkan rundown Pentas Seni SMA 1 hari penuh beserta PJ tiap sesi.',
              'Hitung estimasi RAB kegiatan Class Meeting Futsal & Basket 3 hari.',
              'Cek apakah ada hari libur nasional pada bulan Maret dan Mei 2026.',
              'Susun struktur panitia & timeline H-21 untuk acara LDKS OSIS.',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void sendMessage(p)}
                className="w-full text-left text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-navy-600 dark:hover:border-gold-500 transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </Card>

        {lastDraft?.proposal && (
          <Card className="p-5 space-y-3 border-amber-300 dark:border-gold-500">
            <p className="text-xs font-bold text-amber-700 dark:text-gold-400">
              Hasil Auto-Fill Proposal Siap Diterapkan
            </p>
            <p className="text-sm font-bold">{lastDraft.proposal.judul}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {lastDraft.budgetItems?.length || 0} item RAB ·{' '}
              {lastDraft.rundownItems?.length || 0} sesi rundown ·{' '}
              {lastDraft.timelineTasks?.length || 0} tugas timeline
            </p>
            <Button
              type="button"
              variant="primary"
              className="w-full"
              disabled={autoFilling}
              onClick={() => void handleApplyDraftToFirestore()}
            >
              Terapkan ke Wizard Proposal
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
