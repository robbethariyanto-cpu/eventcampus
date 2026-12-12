import { useState } from 'react';
import { Bot, Maximize2, Send, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';

export function FloatingAIChat() {
  const navigate = useNavigate();
  const { holidays, kegiatanList, chatHistory, appendChatMessage } = useEventStore();
  const { addToast } = useUIStore();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (textOverride?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || loading) return;
    if (!textOverride) setInput('');
    setLoading(true);
    try {
      await appendChatMessage('user', msg);
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: chatHistory.slice(-6).map((c) => ({ role: c.role, content: c.content })),
          holidays,
          activeProposal: kegiatanList[0] || null,
          mode: 'chat',
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghubungi AI Asisten.');
      }
      await appendChatMessage('assistant', data.reply || 'Siap membantu kegiatan Anda.');
    } catch (err) {
      addToast({
        title: 'AI Asisten bermasalah',
        description: err instanceof Error ? err.message : 'Periksa koneksi Anda.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka chat AI Asisten"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 h-13 w-13 rounded-2xl bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 shadow-lg flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <Bot className="h-6 w-6" />
        </button>
      )}

      {open && (
        <div
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 w-[calc(100vw-2rem)] sm:w-96 h-[460px] max-h-[70vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Chat AI Asisten EventCampus"
        >
          <div className="px-4 py-3 bg-navy-900 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="h-5 w-5 text-gold-400 shrink-0" />
              <span className="font-display text-sm font-bold truncate">
                AI Asisten EventCampus
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/ai-asisten');
                }}
                aria-label="Buka halaman penuh AI Asisten"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-white/10"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup chat AI"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {chatHistory.length === 0 ? (
              <div className="space-y-2 pt-2">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Halo! Saya asisten perencana kegiatan SMA. Tanyakan rundown, RAB, panitia,
                  timeline, atau cek hari libur nasional.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'Buatkan rundown Pensi 1 hari',
                    'Cek hari libur bulan depan',
                    'Estimasi RAB Class Meeting',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      className="text-left text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatHistory.slice(-12).map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'ml-8 rounded-2xl rounded-br-xs bg-navy-900 text-white px-3.5 py-2.5 text-xs leading-relaxed'
                      : 'mr-6 rounded-2xl rounded-bl-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-3.5 py-2.5 text-xs whitespace-pre-wrap leading-relaxed'
                  }
                >
                  {msg.content}
                </div>
              ))
            )}
            {loading && (
              <div className="mr-6 rounded-2xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-500">
                Sedang menyusun jawaban...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Tanya AI asisten..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Kirim pesan"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 flex items-center justify-center disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
