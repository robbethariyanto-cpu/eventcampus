import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { HOLIDAYS_SEED_2025_2026, type HolidaySeedItem } from './src/data/holidaysSeed.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Endpoint hari libur nasional (live fetch api-harilibur.vercel.app + fallback seed)
app.get('/api/holidays', async (req, res) => {
  const yearParam = Number(req.query.year) || 2026;
  const years = yearParam === 2025 || yearParam === 2026 ? [2025, 2026] : [yearParam];

  try {
    const fetched: HolidaySeedItem[] = [];
    for (const yr of years) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const response = await fetch(`https://api-harilibur.vercel.app/api?year=${yr}`, {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (response.ok) {
          const raw = (await response.json()) as Array<{
            holiday_date?: string;
            holiday_name?: string;
            is_national_holiday?: boolean;
          }>;
          if (Array.isArray(raw)) {
            raw.forEach((item) => {
              if (item.holiday_date && item.holiday_name) {
                const dateNormalized = item.holiday_date.slice(0, 10);
                fetched.push({
                  id: dateNormalized,
                  date: dateNormalized,
                  name: item.holiday_name,
                  isNationalHoliday: Boolean(item.is_national_holiday),
                  year: yr,
                  source: 'api-harilibur',
                });
              }
            });
          }
        }
      } catch {
        clearTimeout(timer);
      }
    }

    if (fetched.length > 0) {
      // Merge with seed so cuti bersama & complete dates are preserved
      const byDate = new Map<string, HolidaySeedItem>();
      HOLIDAYS_SEED_2025_2026.forEach((h) => byDate.set(h.date, h));
      fetched.forEach((h) => byDate.set(h.date, h));
      return res.json({
        source: 'api-harilibur+seed',
        holidays: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
      });
    }

    return res.json({
      source: 'seed_lokal',
      holidays: HOLIDAYS_SEED_2025_2026,
    });
  } catch (err) {
    console.error('Holiday fetch fallback:', err);
    return res.json({
      source: 'seed_lokal',
      holidays: HOLIDAYS_SEED_2025_2026,
    });
  }
});

// Endpoint AI Agent EventCampus (Server-side Gemini API)
app.post('/api/ai/chat', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY belum dikonfigurasi di server. Atur di panel Secrets untuk mengaktifkan AI Asisten.',
    });
  }

  const {
    message,
    history = [],
    holidays = [],
    activeProposal = null,
    mode = 'chat',
  } = req.body as {
    message?: string;
    history?: Array<{ role: string; content: string }>;
    holidays?: HolidaySeedItem[];
    activeProposal?: Record<string, unknown> | null;
    mode?: 'chat' | 'autofill';
  };

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  }

  const systemPrompt =
    'Kamu asisten perencana kegiatan SMA. Bantu rundown, budget, panitia, timeline, reminder, cek hari libur. Jawab singkat, terstruktur, Bahasa Indonesia.';

  const holidaySummary = (holidays.length > 0 ? holidays : HOLIDAYS_SEED_2025_2026)
    .slice(0, 60)
    .map((h) => `${h.date}: ${h.name}${h.isNationalHoliday ? ' (Libur Nasional)' : ' (Cuti Bersama)'}`)
    .join('\n');

  const contextBlock = [
    `Tanggal hari ini: ${new Date().toISOString().slice(0, 10)}`,
    activeProposal ? `Proposal aktif: ${JSON.stringify(activeProposal)}` : '',
    `Referensi Hari Libur Indonesia 2025-2026:\n${holidaySummary}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    if (mode === 'autofill') {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${contextBlock}\n\nPermintaan pengguna untuk mengisi draf proposal kegiatan SMA secara otomatis:\n${message}`,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Ringkasan singkat Bahasa Indonesia atas draf yang dibuat.',
              },
              proposal: {
                type: Type.OBJECT,
                properties: {
                  judul: { type: Type.STRING },
                  kategori: { type: Type.STRING },
                  tema: { type: Type.STRING },
                  deskripsi: { type: Type.STRING },
                  tujuan: { type: Type.STRING },
                  targetPeserta: { type: Type.STRING },
                  lokasi: { type: Type.STRING },
                  tanggalMulai: { type: Type.STRING, description: 'Format YYYY-MM-DD, hindari hari libur nasional' },
                  tanggalSelesai: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
                },
              },
              budgetItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    namaItem: { type: Type.STRING },
                    kategori: { type: Type.STRING },
                    qty: { type: Type.NUMBER },
                    satuan: { type: Type.STRING },
                    hargaSatuan: { type: Type.NUMBER },
                  },
                },
              },
              rundownItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    waktuMulai: { type: Type.STRING },
                    waktuSelesai: { type: Type.STRING },
                    sesi: { type: Type.STRING },
                    penanggungJawab: { type: Type.STRING },
                    lokasi: { type: Type.STRING },
                  },
                },
              },
              timelineTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    judul: { type: Type.STRING },
                    deadline: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
                    picName: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    }

    const recentHistory = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Asisten'}: ${m.content}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `${contextBlock}\n\nRiwayat percakapan:\n${recentHistory}\n\nPertanyaan pengguna:\n${message}`,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    return res.json({
      reply: response.text || 'Maaf, saya tidak dapat menghasilkan jawaban saat ini.',
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    const errMsg = error instanceof Error ? error.message : 'Gagal memproses permintaan AI.';
    return res.status(500).json({ error: errMsg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EventCampus server berjalan di port ${PORT}`);
  });
}

void startServer();
