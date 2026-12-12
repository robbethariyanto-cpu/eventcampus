import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  Download,
  FileText,
  GripVertical,
  Plus,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useEventStore } from '../stores/useEventStore';
import { useUIStore } from '../stores/useUIStore';
import { PROPOSAL_TEMPLATES, type ProposalTemplate } from '../data/proposalTemplates';
import {
  addDaysToDateString,
  checkHolidayConflict,
  formatOffsetLabel,
  getNextWorkingDay,
} from '../lib/holidayUtils';
import { exportProposalPdf, exportProposalWord } from '../lib/integrations';
import { cn, formatRupiah } from '../lib/utils';
import type { Kegiatan, KegiatanStatus } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShareModal } from '../components/ShareModal';

const WIZARD_STEPS = [
  '1. Identitas',
  '2. Konsep',
  '3. Tujuan',
  '4. Panitia',
  '5. Budget',
  '6. Rundown',
  '7. Timeline',
  '8. Evaluasi & Ekspor',
];

const DIVISI_LIST = ['Inti', 'Acara', 'Perlengkapan', 'Konsumsi', 'Pubdok', 'Keamanan'];
const STATUS_FLOW: KegiatanStatus[] = [
  'Draft',
  'Review',
  'Approved',
  'Pelaksanaan',
  'Evaluasi',
  'Selesai',
];

export function ProposalPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('id');

  const { profile, previewRole, directoryMembers } = useAuthStore();
  const {
    kegiatanList,
    holidays,
    panitia,
    budgetItems,
    rundown,
    timeline,
    loadKegiatan,
    loadKegiatanDetails,
    createKegiatan,
    updateKegiatan,
    deleteKegiatan,
    addPanitia,
    updatePanitia,
    removePanitia,
    addBudgetItem,
    removeBudgetItem,
    addRundownItem,
    removeRundownItem,
    addTimelineTask,
    updateTimelineTask,
    removeTimelineTask,
  } = useEventStore();
  const { addToast } = useUIStore();

  const activeRole = previewRole || profile?.role || 'siswa_osis';
  const isLeader = activeRole === 'kepala_sekolah' || activeRole === 'wakasek';

  const [step, setStep] = useState(0);
  const [creatingFromTemplate, setCreatingFromTemplate] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Local controlled form for active proposal (debounced autosave >= 1.5s)
  const activeKegiatan = useMemo(
    () => kegiatanList.find((k) => k.id === selectedId) || null,
    [kegiatanList, selectedId]
  );

  const [form, setForm] = useState<Partial<Kegiatan>>({});
  const dirtyRef = useRef(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sub-item draft inputs
  const [panitiaNama, setPanitiaNama] = useState('');
  const [panitiaDivisi, setPanitiaDivisi] = useState('Acara');
  const [panitiaJabatan, setPanitiaJabatan] = useState('Anggota');
  const [panitiaWa, setPanitiaWa] = useState('');
  const [dragMemberId, setDragMemberId] = useState<string | null>(null);

  const [budgetName, setBudgetName] = useState('');
  const [budgetKat, setBudgetKat] = useState('Perlengkapan');
  const [budgetQty, setBudgetQty] = useState(1);
  const [budgetSatuan, setBudgetSatuan] = useState('unit');
  const [budgetHarga, setBudgetHarga] = useState(100000);

  const [runMulai, setRunMulai] = useState('08:00');
  const [runSelesai, setRunSelesai] = useState('09:30');
  const [runSesi, setRunSesi] = useState('');
  const [runPj, setRunPj] = useState('');
  const [runLokasi, setRunLokasi] = useState('');

  const [taskJudul, setTaskJudul] = useState('');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskPic, setTaskPic] = useState('');
  const [taskOffsets, setTaskOffsets] = useState<number[]>([7, 3, 1, 0]);

  useEffect(() => {
    void loadKegiatan(activeRole);
  }, [activeRole, loadKegiatan]);

  useEffect(() => {
    if (selectedId) {
      void loadKegiatanDetails(selectedId);
    }
  }, [selectedId, loadKegiatanDetails]);

  useEffect(() => {
    if (activeKegiatan) {
      setForm({
        judul: activeKegiatan.judul,
        kategori: activeKegiatan.kategori || '',
        tema: activeKegiatan.tema || '',
        deskripsi: activeKegiatan.deskripsi || '',
        tujuan: activeKegiatan.tujuan || '',
        targetPeserta: activeKegiatan.targetPeserta || '',
        lokasi: activeKegiatan.lokasi || '',
        tanggalMulai: activeKegiatan.tanggalMulai,
        tanggalSelesai: activeKegiatan.tanggalSelesai,
        visibility: activeKegiatan.visibility,
      });
      setTaskDeadline(addDaysToDateString(activeKegiatan.tanggalMulai, -3));
      dirtyRef.current = false;
      setSaveState('idle');
    }
  }, [activeKegiatan?.id]);

  const scheduleAutosave = (nextForm: Partial<Kegiatan>) => {
    if (!activeKegiatan) return;
    dirtyRef.current = true;
    setSaveState('saving');
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      if (!dirtyRef.current) return;
      await updateKegiatan(activeKegiatan.id, nextForm);
      dirtyRef.current = false;
      setSaveState('saved');
    }, 1500);
  };

  const updateFormField = <K extends keyof Kegiatan>(key: K, value: Kegiatan[K]) => {
    const next = { ...form, [key]: value };
    setForm(next);
    scheduleAutosave(next);
  };

  const handleCreateProposal = async (template?: ProposalTemplate) => {
    setCreatingFromTemplate(true);
    try {
      const defaultDate = getNextWorkingDay(
        addDaysToDateString(new Date().toISOString().slice(0, 10), 14),
        holidays
      );
      const id = await createKegiatan({
        judul: template ? template.label : 'Proposal Kegiatan Baru',
        kategori: template?.kategori || 'OSIS',
        tema: template?.tema || '',
        deskripsi: template?.deskripsi || '',
        tujuan: template?.tujuan || '',
        targetPeserta: template?.targetPeserta || '',
        lokasi: template?.lokasi || 'Lingkungan Sekolah',
        tanggalMulai: defaultDate,
        tanggalSelesai: defaultDate,
        status: 'Draft',
        visibility: 'sekolah',
        totalAnggaran: 0,
        ownerName: profile?.displayName || 'Panitia',
      });

      if (!id) return;

      if (template) {
        for (const b of template.budgetDefaults) {
          await addBudgetItem(id, b);
        }
        for (const r of template.rundownDefaults) {
          await addRundownItem(id, r);
        }
        for (const t of template.timelineDefaults) {
          await addTimelineTask(id, {
            judul: t.judul,
            deadline: getNextWorkingDay(
              addDaysToDateString(defaultDate, -t.offsetDaysBeforeEvent),
              holidays
            ),
            picName: t.picName,
            status: 'pending',
            reminderOffsets: [7, 3, 1, 0],
          });
        }
      }

      setSearchParams({ id });
      setStep(0);
      addToast({
        title: 'Proposal dibuat',
        description: template
          ? `Template "${template.label}" siap disesuaikan.`
          : 'Silakan lengkapi 8 langkah proposal.',
        variant: 'success',
      });
    } finally {
      setCreatingFromTemplate(false);
    }
  };

  const handleAvoidHoliday = () => {
    const currentStart = form.tanggalMulai || activeKegiatan?.tanggalMulai || '';
    if (!currentStart) return;
    const safeStart = getNextWorkingDay(currentStart, holidays);
    const next = {
      ...form,
      tanggalMulai: safeStart,
      tanggalSelesai: safeStart,
    };
    setForm(next);
    scheduleAutosave(next);
    addToast({
      title: 'Tanggal disesuaikan',
      description: `Dipindahkan ke hari kerja aman: ${safeStart}.`,
      variant: 'success',
    });
  };

  const handleStatusChange = async (nextStatus: KegiatanStatus) => {
    if (!activeKegiatan) return;
    if ((nextStatus === 'Approved' || nextStatus === 'Selesai') && !isLeader) {
      addToast({
        title: 'Hak akses terbatas',
        description: 'Hanya Kepala Sekolah atau Wakasek yang dapat menyetujui / menyelesaikan.',
        variant: 'warning',
      });
      return;
    }
    await updateKegiatan(activeKegiatan.id, { status: nextStatus });
    addToast({
      title: 'Status diperbarui',
      description: `Proposal kini berstatus ${nextStatus}.`,
      variant: 'success',
    });
  };

  const dateConflicts = checkHolidayConflict(
    form.tanggalMulai || '',
    form.tanggalSelesai || form.tanggalMulai || '',
    holidays
  );

  const totalRab = budgetItems.reduce((acc, b) => acc + b.qty * b.hargaSatuan, 0);

  // List & Template Launcher View when no proposal is selected
  if (!selectedId || !activeKegiatan) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Proposal & Template Kegiatan
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Pilih proposal yang ada atau mulai cepat dari template kegiatan SMA.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={creatingFromTemplate}
            onClick={() => void handleCreateProposal()}
          >
            <Plus className="h-4 w-4" />
            Proposal Kosong
          </Button>
        </div>

        {/* Templates */}
        <Card className="p-5">
          <p className="text-xs font-semibold text-navy-700 dark:text-gold-400 mb-3">
            Template Siap Pakai (Termasuk RAB, Rundown & Timeline)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PROPOSAL_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{tpl.kategori}</p>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {tpl.label}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {tpl.deskripsi}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={creatingFromTemplate}
                  onClick={() => void handleCreateProposal(tpl)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Gunakan Template
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Proposal List */}
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Semua Proposal ({kegiatanList.length})
          </h3>
          {kegiatanList.length === 0 ? (
            <Card className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada proposal. Klik "Proposal Kosong" atau pilih salah satu template di atas.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kegiatanList.map((k) => (
                <Card key={k.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {k.kategori || 'Kegiatan'} · {k.status}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(k.totalAnggaran || 0)}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                      {k.judul}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {k.tanggalMulai} s/d {k.tanggalSelesai} · {k.lokasi || '-'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => setSearchParams({ id: k.id })}
                    >
                      Edit Wizard 8 Step
                    </Button>
                    {k.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => void deleteKegiatan(k.id)}
                        aria-label={`Hapus ${k.judul}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 8-Step Wizard Editor
  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Kembali ke daftar proposal"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {form.judul || activeKegiatan.judul}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Status: <strong>{activeKegiatan.status}</strong> ·{' '}
              {saveState === 'saving'
                ? 'Menyimpan otomatis...'
                : saveState === 'saved'
                  ? 'Tersimpan otomatis'
                  : 'Autosave aktif'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" />
            Bagikan
          </Button>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() =>
              exportProposalPdf({
                kegiatan: { ...activeKegiatan, ...form } as Kegiatan,
                panitia,
                budgetItems,
                rundown,
                timeline,
              })
            }
          >
            <Download className="h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>

      {/* Horizontal Touch-Friendly Stepper */}
      <div className="overflow-x-auto pb-1">
        <div className="flex items-center gap-1.5 min-w-max">
          {WIZARD_STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={cn(
                'min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                step === idx
                  ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <Card className="p-5 sm:p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold">Langkah 1: Identitas Kegiatan</h3>

            {dateConflicts.length > 0 && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-red-800 dark:text-red-200">
                    <strong>Bentrok Hari Libur Nasional:</strong>{' '}
                    {dateConflicts.map((d) => `${d.name} (${d.date})`).join(', ')}.
                  </div>
                </div>
                <Button type="button" size="sm" variant="accent" onClick={handleAvoidHoliday}>
                  <CalendarCheck2 className="h-4 w-4" />
                  Hindari tanggal libur
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">Judul Kegiatan</label>
                <input
                  type="text"
                  value={form.judul || ''}
                  onChange={(e) => updateFormField('judul', e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Kategori</label>
                <input
                  type="text"
                  value={form.kategori || ''}
                  onChange={(e) => updateFormField('kategori', e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Lokasi Pelaksanaan</label>
                <input
                  type="text"
                  value={form.lokasi || ''}
                  onChange={(e) => updateFormField('lokasi', e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tanggal Mulai</label>
                <input
                  type="date"
                  value={form.tanggalMulai || ''}
                  onChange={(e) => updateFormField('tanggalMulai', e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tanggal Selesai</label>
                <input
                  type="date"
                  value={form.tanggalSelesai || ''}
                  onChange={(e) => updateFormField('tanggalSelesai', e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold">Langkah 2: Konsep & Visibilitas</h3>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Tema Kegiatan</label>
              <input
                type="text"
                value={form.tema || ''}
                onChange={(e) => updateFormField('tema', e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Deskripsi Konsep Acara</label>
              <textarea
                rows={5}
                value={form.deskripsi || ''}
                onChange={(e) => updateFormField('deskripsi', e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Visibilitas Kalender</label>
              <select
                value={form.visibility || 'sekolah'}
                onChange={(e) =>
                  updateFormField('visibility', e.target.value as 'panitia' | 'sekolah')
                }
                className="w-full sm:w-72 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              >
                <option value="sekolah">Terlihat oleh Seluruh Warga Sekolah</option>
                <option value="panitia">Khusus Panitia & Pimpinan Sekolah</option>
              </select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold">Langkah 3: Tujuan & Target Peserta</h3>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Tujuan Kegiatan</label>
              <textarea
                rows={4}
                value={form.tujuan || ''}
                onChange={(e) => updateFormField('tujuan', e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Target Peserta & Sasaran</label>
              <input
                type="text"
                value={form.targetPeserta || ''}
                onChange={(e) => updateFormField('targetPeserta', e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h3 className="font-display text-base font-bold">
                Langkah 4: Struktur Panitia (Drag & Drop Divisi)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Seret anggota antar kolom divisi di desktop, atau gunakan pemilih divisi di layar
                ponsel.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <input
                type="text"
                placeholder="Nama siswa/guru"
                value={panitiaNama}
                onChange={(e) => setPanitiaNama(e.target.value)}
                list="school-members-list"
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              />
              <datalist id="school-members-list">
                {directoryMembers.map((m) => (
                  <option key={m.uid} value={m.displayName} />
                ))}
              </datalist>
              <select
                value={panitiaDivisi}
                onChange={(e) => setPanitiaDivisi(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              >
                {DIVISI_LIST.map((d) => (
                  <option key={d} value={d}>
                    Divisi {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Jabatan (misal: Koordinator)"
                value={panitiaJabatan}
                onChange={(e) => setPanitiaJabatan(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="tel"
                  placeholder="No. WA (628...)"
                  value={panitiaWa}
                  onChange={(e) => setPanitiaWa(e.target.value)}
                  className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    if (!panitiaNama.trim()) return;
                    const matched = directoryMembers.find(
                      (m) => m.displayName.toLowerCase() === panitiaNama.trim().toLowerCase()
                    );
                    await addPanitia(activeKegiatan.id, {
                      uid: matched?.uid || `p_${Date.now()}`,
                      nama: panitiaNama.trim(),
                      divisi: panitiaDivisi,
                      jabatan: panitiaJabatan.trim() || 'Anggota',
                      kontakWa: panitiaWa.trim(),
                    });
                    setPanitiaNama('');
                    setPanitiaWa('');
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Drag & Drop Board */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DIVISI_LIST.map((divisi) => {
                const members = panitia.filter((p) => p.divisi === divisi);
                return (
                  <div
                    key={divisi}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragMemberId) {
                        void updatePanitia(activeKegiatan.id, dragMemberId, { divisi });
                        setDragMemberId(null);
                      }
                    }}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 min-h-[120px] space-y-2"
                  >
                    <p className="text-xs font-bold text-navy-900 dark:text-gold-400">
                      Divisi {divisi} ({members.length})
                    </p>
                    {members.map((m) => (
                      <div
                        key={m.id}
                        draggable
                        onDragStart={() => setDragMemberId(m.id)}
                        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{m.nama}</p>
                            <p className="text-[11px] text-slate-500 truncate">{m.jabatan}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <select
                            aria-label={`Pindahkan divisi ${m.nama}`}
                            value={m.divisi}
                            onChange={(e) =>
                              void updatePanitia(activeKegiatan.id, m.id, {
                                divisi: e.target.value,
                              })
                            }
                            className="lg:hidden text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-1.5 py-1"
                          >
                            {DIVISI_LIST.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => void removePanitia(activeKegiatan.id, m.id)}
                            aria-label={`Hapus ${m.nama}`}
                            className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold">
                Langkah 5: Rencana Anggaran Biaya (RAB)
              </h3>
              <p className="font-mono text-sm font-bold tabular-nums text-navy-900 dark:text-gold-400">
                Total: {formatRupiah(totalRab)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <input
                type="text"
                placeholder="Nama item biaya"
                value={budgetName}
                onChange={(e) => setBudgetName(e.target.value)}
                className="sm:col-span-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              />
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={budgetQty}
                onChange={(e) => setBudgetQty(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
              />
              <input
                type="number"
                min={0}
                step={5000}
                placeholder="Harga satuan"
                value={budgetHarga}
                onChange={(e) => setBudgetHarga(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
              />
              <Button
                type="button"
                onClick={async () => {
                  if (!budgetName.trim()) return;
                  await addBudgetItem(activeKegiatan.id, {
                    namaItem: budgetName.trim(),
                    kategori: budgetKat,
                    qty: budgetQty || 1,
                    satuan: budgetSatuan,
                    hargaSatuan: budgetHarga || 0,
                  });
                  setBudgetName('');
                }}
              >
                <Plus className="h-4 w-4" />
                Tambah
              </Button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm min-w-[540px]">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Kategori</th>
                    <th className="px-4 py-3 font-semibold text-right">Qty</th>
                    <th className="px-4 py-3 font-semibold text-right">Harga</th>
                    <th className="px-4 py-3 font-semibold text-right">Subtotal</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {budgetItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium">{item.namaItem}</td>
                      <td className="px-4 py-3 text-slate-500">{item.kategori}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {item.qty} {item.satuan || ''}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatRupiah(item.hargaSatuan)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatRupiah(item.qty * item.hargaSatuan)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void removeBudgetItem(activeKegiatan.id, item.id)}
                          aria-label={`Hapus ${item.namaItem}`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {budgetItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        Belum ada item anggaran.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h3 className="font-display text-base font-bold">Langkah 6: Susunan Acara (Rundown)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <input
                type="time"
                value={runMulai}
                onChange={(e) => setRunMulai(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
              />
              <input
                type="time"
                value={runSelesai}
                onChange={(e) => setRunSelesai(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
              />
              <input
                type="text"
                placeholder="Nama sesi acara"
                value={runSesi}
                onChange={(e) => setRunSesi(e.target.value)}
                className="sm:col-span-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              />
              <Button
                type="button"
                onClick={async () => {
                  if (!runSesi.trim()) return;
                  await addRundownItem(activeKegiatan.id, {
                    waktuMulai: runMulai,
                    waktuSelesai: runSelesai,
                    sesi: runSesi.trim(),
                    penanggungJawab: runPj.trim() || 'Sie Acara',
                    lokasi: runLokasi.trim() || activeKegiatan.lokasi || 'Sekolah',
                  });
                  setRunSesi('');
                }}
              >
                <Plus className="h-4 w-4" />
                Tambah
              </Button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {rundown.map((r) => (
                <div
                  key={r.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-navy-700 dark:text-gold-400">
                      {r.waktuMulai} – {r.waktuSelesai}
                    </p>
                    <p className="text-sm font-semibold mt-0.5">{r.sesi}</p>
                    <p className="text-xs text-slate-500">
                      PJ: {r.penanggungJawab || '-'} · {r.lokasi || '-'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeRundownItem(activeKegiatan.id, r.id)}
                    aria-label={`Hapus ${r.sesi}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {rundown.length === 0 && (
                <p className="p-6 text-center text-xs text-slate-500">
                  Belum ada sesi rundown.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div>
              <h3 className="font-display text-base font-bold">
                Langkah 7: Timeline Persiapan & Pengingat Otomatis
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Setiap tugas otomatis membuat jadwal pengingat (H-7, H-3, H-1, Hari-H) dan
                diperiksa terhadap hari libur nasional.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Nama tugas persiapan"
                  value={taskJudul}
                  onChange={(e) => setTaskJudul(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
                <input
                  type="date"
                  value={taskDeadline}
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono"
                />
                <input
                  type="text"
                  placeholder="Penanggung jawab (PIC)"
                  value={taskPic}
                  onChange={(e) => setTaskPic(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500 mr-1">Offset pengingat:</span>
                  {[7, 3, 1, 0, -1].map((off) => {
                    const active = taskOffsets.includes(off);
                    return (
                      <button
                        key={off}
                        type="button"
                        onClick={() =>
                          setTaskOffsets((prev) =>
                            active ? prev.filter((x) => x !== off) : [...prev, off]
                          )
                        }
                        className={cn(
                          'min-h-[34px] px-2.5 rounded-lg text-xs font-mono border cursor-pointer',
                          active
                            ? 'bg-navy-900 text-white border-navy-900 dark:bg-gold-500 dark:text-navy-950 dark:border-gold-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {formatOffsetLabel(off)}
                      </button>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    if (!taskJudul.trim() || !taskDeadline) return;
                    await addTimelineTask(activeKegiatan.id, {
                      judul: taskJudul.trim(),
                      deadline: taskDeadline,
                      picName: taskPic.trim() || 'Panitia',
                      status: 'pending',
                      reminderOffsets: taskOffsets.length > 0 ? taskOffsets : [1, 0],
                    });
                    setTaskJudul('');
                    addToast({
                      title: 'Tugas & pengingat ditambahkan',
                      description: 'Pengingat otomatis telah dijadwalkan di Reminder Center.',
                      variant: 'success',
                    });
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Tambah Tugas
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              {timeline.map((t) => {
                const taskConflicts = checkHolidayConflict(t.deadline, t.deadline, holidays);
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">{t.judul}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tenggat: <span className="font-mono">{t.deadline}</span> · PIC:{' '}
                        {t.picName || '-'} · Pengingat:{' '}
                        {t.reminderOffsets.map(formatOffsetLabel).join(', ')}
                      </p>
                      {taskConflicts.length > 0 && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1 flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          Tenggat jatuh di hari libur ({taskConflicts[0].name}).
                          <button
                            type="button"
                            onClick={() =>
                              void updateTimelineTask(activeKegiatan.id, t.id, {
                                deadline: getNextWorkingDay(t.deadline, holidays),
                              })
                            }
                            className="underline font-semibold ml-1"
                          >
                            Geser ke hari kerja
                          </button>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          void updateTimelineTask(activeKegiatan.id, t.id, {
                            status: e.target.value as 'pending' | 'in_progress' | 'done',
                          })
                        }
                        className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
                      >
                        <option value="pending">Belum Mulai</option>
                        <option value="in_progress">Berjalan</option>
                        <option value="done">Selesai</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void removeTimelineTask(activeKegiatan.id, t.id)}
                        aria-label={`Hapus ${t.judul}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-base font-bold">
                Langkah 8: Alur Status, Ekspor Dokumen & Evaluasi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Ajukan proposal untuk ditinjau Wakasek/Kepala Sekolah atau unduh berkas resmi.
              </p>
            </div>

            {/* Status Pipeline */}
            <div className="space-y-2">
              <p className="text-xs font-semibold">Tahap Persetujuan & Pelaksanaan</p>
              <div className="flex flex-wrap gap-2">
                {STATUS_FLOW.map((st) => {
                  const isCurrent = activeKegiatan.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleStatusChange(st)}
                      className={cn(
                        'min-h-[40px] px-4 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer',
                        isCurrent
                          ? 'bg-navy-900 text-white border-navy-900 dark:bg-gold-500 dark:text-navy-950 dark:border-gold-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      )}
                    >
                      {isCurrent && <Check className="h-3.5 w-3.5" />}
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Export Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Button
                type="button"
                variant="primary"
                onClick={() =>
                  exportProposalPdf({
                    kegiatan: { ...activeKegiatan, ...form } as Kegiatan,
                    panitia,
                    budgetItems,
                    rundown,
                    timeline,
                  })
                }
              >
                <Download className="h-4 w-4" />
                Ekspor Proposal PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  exportProposalWord({
                    kegiatan: { ...activeKegiatan, ...form } as Kegiatan,
                    panitia,
                    budgetItems,
                    rundown,
                    timeline,
                  })
                }
              >
                <FileText className="h-4 w-4" />
                Ekspor Word (.doc)
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => navigate(`/evaluasi?id=${activeKegiatan.id}`)}
              >
                Buka Realisasi & Evaluasi
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Bottom Step Navigation */}
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          <ArrowLeft className="h-4 w-4" />
          Sebelumnya
        </Button>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          Langkah {step + 1} / {WIZARD_STEPS.length}
        </span>
        <Button
          type="button"
          variant="primary"
          disabled={step === WIZARD_STEPS.length - 1}
          onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
        >
          Berikutnya
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {shareOpen && (
        <ShareModal
          kegiatan={{ ...activeKegiatan, ...form } as Kegiatan}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
