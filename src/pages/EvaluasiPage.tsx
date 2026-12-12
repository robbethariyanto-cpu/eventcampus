import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Download, Plus, Star, Trash2, Upload } from 'lucide-react';
import { storage } from '../lib/firebase';
import { useAuthStore } from '../stores/useAuthStore';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import { exportEvaluationPdf } from '../lib/integrations';
import { cn, formatRupiah } from '../lib/utils';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function EvaluasiPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile, previewRole } = useAuthStore();
  const {
    kegiatanList,
    budgetItems,
    realisasi,
    evaluasi,
    loadKegiatan,
    loadKegiatanDetails,
    addRealisasiItem,
    removeRealisasiItem,
    addEvaluasi,
  } = useEventStore();
  const { addToast } = useUIStore();

  const activeRole = previewRole || profile?.role || 'siswa_osis';

  const selectedId = searchParams.get('id') || kegiatanList[0]?.id || '';
  const selectedKegiatan = useMemo(
    () => kegiatanList.find((k) => k.id === selectedId) || null,
    [kegiatanList, selectedId]
  );

  // Realisasi form
  const [namaItem, setNamaItem] = useState('');
  const [rencana, setRencana] = useState(0);
  const [aktual, setAktual] = useState(0);
  const [catatan, setCatatan] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Evaluasi form
  const [rating, setRating] = useState(5);
  const [kelebihan, setKelebihan] = useState('');
  const [kendala, setKendala] = useState('');
  const [rekomendasi, setRekomendasi] = useState('');

  useEffect(() => {
    void loadKegiatan(activeRole);
  }, [activeRole, loadKegiatan]);

  useEffect(() => {
    if (selectedId) {
      void loadKegiatanDetails(selectedId);
    }
  }, [selectedId, loadKegiatanDetails]);

  const totalPlanRab = budgetItems.reduce((s, b) => s + b.qty * b.hargaSatuan, 0);
  const totalRealisasiPlan = realisasi.reduce((s, r) => s + r.anggaranRencana, 0);
  const totalRealisasiActual = realisasi.reduce((s, r) => s + r.anggaranRealisasi, 0);
  const avgRating =
    evaluasi.length > 0
      ? (evaluasi.reduce((s, e) => s + e.rating, 0) / evaluasi.length).toFixed(1)
      : '-';

  const handlePhotoUpload = async (file: File) => {
    if (!selectedId) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `dokumentasi/${selectedId}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setFotoUrl(url);
      addToast({
        title: 'Foto dokumentasi diunggah',
        description: 'Siap disimpan bersama catatan realisasi.',
        variant: 'success',
      });
    } catch {
      addToast({
        title: 'Unggah Storage gagal',
        description: 'Anda dapat menempelkan URL foto dokumentasi secara manual.',
        variant: 'warning',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAddRealisasi = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !namaItem.trim()) return;
    await addRealisasiItem(selectedId, {
      namaItem: namaItem.trim(),
      anggaranRencana: rencana,
      anggaranRealisasi: aktual,
      catatan: catatan.trim(),
      fotoUrl: fotoUrl.trim(),
    });
    setNamaItem('');
    setRencana(0);
    setAktual(0);
    setCatatan('');
    setFotoUrl('');
    addToast({ title: 'Realisasi dicatat', variant: 'success' });
  };

  const handleAddEvaluasi = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !rekomendasi.trim()) return;
    await addEvaluasi(selectedId, {
      rating,
      kelebihan: kelebihan.trim(),
      kendala: kendala.trim(),
      rekomendasi: rekomendasi.trim(),
      reviewerName: profile?.displayName || 'Reviewer',
    });
    setKelebihan('');
    setKendala('');
    setRekomendasi('');
    addToast({ title: 'Evaluasi disimpan', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      {/* Header & Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Realisasi & Evaluasi Kegiatan</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bandingkan anggaran rencana vs realisasi, dokumentasi, dan ekspor laporan PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih kegiatan"
            value={selectedId}
            onChange={(e) => setSearchParams({ id: e.target.value })}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm font-medium max-w-xs"
          >
            {kegiatanList.length === 0 && <option value="">Belum ada kegiatan</option>}
            {kegiatanList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.judul}
              </option>
            ))}
          </select>

          {selectedKegiatan && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() =>
                exportEvaluationPdf({
                  kegiatan: selectedKegiatan,
                  realisasi,
                  evaluasi,
                })
              }
            >
              <Download className="h-4 w-4" />
              Laporan PDF
            </Button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">RAB Proposal</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">
            {formatRupiah(totalPlanRab)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Realisasi Tercatat</p>
          <p className="font-mono text-lg font-bold tabular-nums text-navy-900 dark:text-gold-400 mt-1">
            {formatRupiah(totalRealisasiActual)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Selisih Realisasi</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">
            {formatRupiah(totalRealisasiPlan - totalRealisasiActual)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Rata-rata Rating</p>
          <p className="font-display text-lg font-bold tabular-nums mt-1">
            {avgRating} / 5 ({evaluasi.length} ulasan)
          </p>
        </Card>
      </div>

      {/* Realisasi Input + Table */}
      <Card className="p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-base font-bold">
          Perbandingan Rencana vs Realisasi & Dokumentasi
        </h3>

        <form
          onSubmit={handleAddRealisasi}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
        >
          <input
            type="text"
            required
            placeholder="Item realisasi"
            value={namaItem}
            onChange={(e) => setNamaItem(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Anggaran rencana"
            value={rencana}
            onChange={(e) => setRencana(Number(e.target.value))}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
          />
          <input
            type="number"
            min={0}
            placeholder="Anggaran realisasi"
            value={aktual}
            onChange={(e) => setAktual(Number(e.target.value))}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
          />
          <label className="min-h-[44px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 flex items-center justify-center gap-2 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Mengunggah...' : fotoUrl ? 'Foto Siap' : 'Unggah Foto'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handlePhotoUpload(f);
              }}
            />
          </label>
          <Button type="submit" disabled={!selectedId}>
            <Plus className="h-4 w-4" />
            Simpan Item
          </Button>
        </form>

        <div className="space-y-3">
          {realisasi.map((r) => {
            const pct =
              r.anggaranRencana > 0
                ? Math.min(100, Math.round((r.anggaranRealisasi / r.anggaranRencana) * 100))
                : 100;
            return (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold truncate">{r.namaItem}</p>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {pct}% terserap
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        r.anggaranRealisasi > r.anggaranRencana
                          ? 'bg-red-500'
                          : 'bg-navy-800 dark:bg-gold-500'
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    Rencana: {formatRupiah(r.anggaranRencana)} · Realisasi:{' '}
                    {formatRupiah(r.anggaranRealisasi)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {r.fotoUrl && (
                    <img
                      src={r.fotoUrl}
                      alt={r.namaItem}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void removeRealisasiItem(selectedId, r.id)}
                    aria-label={`Hapus ${r.namaItem}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
          {realisasi.length === 0 && (
            <p className="text-xs text-slate-500 text-center py-4">
              Belum ada catatan realisasi anggaran untuk kegiatan ini.
            </p>
          )}
        </div>
      </Card>

      {/* Evaluation Form & History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 sm:p-6">
          <h3 className="font-display text-base font-bold mb-4">Form Evaluasi & Rating</h3>
          <form onSubmit={handleAddEvaluasi} className="space-y-4">
            <div>
              <p className="text-xs font-semibold mb-1.5">Penilaian Pelaksanaan (1–5)</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Beri nilai ${star} bintang`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer"
                  >
                    <Star
                      className={cn(
                        'h-5 w-5',
                        star <= rating
                          ? 'fill-gold-500 text-gold-500'
                          : 'text-slate-300 dark:text-slate-700'
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Hal yang Berjalan Baik</label>
              <textarea
                rows={2}
                value={kelebihan}
                onChange={(e) => setKelebihan(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Kendala Lapangan</label>
              <textarea
                rows={2}
                value={kendala}
                onChange={(e) => setKendala(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Rekomendasi untuk Kegiatan Berikutnya *
              </label>
              <textarea
                rows={2}
                required
                value={rekomendasi}
                onChange={(e) => setRekomendasi(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </div>

            <Button type="submit" disabled={!selectedId} className="w-full">
              Simpan Evaluasi
            </Button>
          </form>
        </Card>

        <Card className="p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-base font-bold">
            Riwayat Ulasan & Rekomendasi ({evaluasi.length})
          </h3>
          {evaluasi.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada evaluasi tertulis untuk kegiatan ini.
            </p>
          ) : (
            <div className="space-y-3">
              {evaluasi.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{ev.reviewerName || 'Reviewer'}</span>
                    <span className="font-mono text-amber-600 dark:text-gold-400">
                      Rating: {ev.rating}/5
                    </span>
                  </div>
                  {ev.kelebihan && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <strong>Kelebihan:</strong> {ev.kelebihan}
                    </p>
                  )}
                  {ev.kendala && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <strong>Kendala:</strong> {ev.kendala}
                    </p>
                  )}
                  <p className="text-xs text-slate-800 dark:text-slate-200">
                    <strong>Rekomendasi:</strong> {ev.rekomendasi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
