export type UserRole =
  | 'kepala_sekolah'
  | 'wakasek'
  | 'ketua_panitia'
  | 'guru'
  | 'siswa_osis';

export interface RoleMetadata {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  permissions: string[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleMetadata> = {
  kepala_sekolah: {
    id: 'kepala_sekolah',
    label: 'Kepala Sekolah',
    shortLabel: 'Kepsek',
    description: 'Penyetujuan akhir proposal, pemantauan anggaran, dan laporan kegiatan sekolah.',
    permissions: [
      'Menyetujui / menolak proposal kegiatan',
      'Melihat seluruh kalender & anggaran sekolah',
      'Mengelola hak akses pengguna & pembina',
      'Mengunduh laporan evaluasi PDF',
    ],
  },
  wakasek: {
    id: 'wakasek',
    label: 'Wakasek / Pembina OSIS',
    shortLabel: 'Pembina',
    description: 'Meninjau proposal OSIS, membimbing panitia, dan memvalidasi jadwal kegiatan.',
    permissions: [
      'Review & verifikasi proposal sebelum Kepsek',
      'Meninjau rundown, RAB, dan jadwal libur',
      'Mengirim pengingat & koordinasi panitia',
      'Memberikan evaluasi pembinaan',
    ],
  },
  ketua_panitia: {
    id: 'ketua_panitia',
    label: 'Ketua & Panitia Inti',
    shortLabel: 'Ketua/Panitia',
    description: 'Menyusun proposal, mengatur divisi panitia, rundown, anggaran, dan timeline.',
    permissions: [
      'Membuat & mengedit proposal kegiatan (8 langkah)',
      'Mengatur anggota panitia, RAB, & rundown',
      'Menggunakan Asisten AI untuk draf kegiatan',
      'Mengisi realisasi & laporan akhir',
    ],
  },
  guru: {
    id: 'guru',
    label: 'Guru Pendamping',
    shortLabel: 'Guru',
    description: 'Memantau agenda sekolah, mendampingi kegiatan, dan memberi masukan evaluasi.',
    permissions: [
      'Melihat kalender kegiatan & hari libur sekolah',
      'Mendampingi kegiatan yang ditugaskan',
      'Memberikan catatan evaluasi kegiatan',
      'Menerima pengingat jadwal kegiatan',
    ],
  },
  siswa_osis: {
    id: 'siswa_osis',
    label: 'Siswa OSIS',
    shortLabel: 'Siswa OSIS',
    description: 'Berpartisipasi dalam kepanitiaan, menjalankan tugas timeline, dan kolaborasi acara.',
    permissions: [
      'Melihat tugas timeline & tenggat pribadi',
      'Menandai progres tugas panitia',
      'Melihat kalender kegiatan & pengingat',
      'Berkonsultasi dengan Asisten AI',
    ],
  },
};

export interface NotificationPrefs {
  inApp: boolean;
  pushFcm: boolean;
  whatsapp: boolean;
  email: boolean;
  googleCalendar: boolean;
  defaultHourWib: string;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  inApp: true,
  pushFcm: true,
  whatsapp: true,
  email: true,
  googleCalendar: false,
  defaultHourWib: '06:00',
};

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  kelasAtauJabatan?: string;
  phone?: string;
  notificationPrefs?: NotificationPrefs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'warning' | 'error' | 'info';
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'reminder' | 'approval' | 'holiday_warning' | 'system';
  read: boolean;
  link?: string;
  createdAt?: unknown;
}

export type KegiatanStatus =
  | 'Draft'
  | 'Review'
  | 'Approved'
  | 'Pelaksanaan'
  | 'Evaluasi'
  | 'Selesai';

export interface Kegiatan {
  id: string;
  judul: string;
  kategori?: string;
  tema?: string;
  deskripsi?: string;
  tujuan?: string;
  targetPeserta?: string;
  lokasi?: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  status: KegiatanStatus;
  visibility: 'panitia' | 'sekolah';
  totalAnggaran?: number;
  ownerId: string;
  ownerName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PanitiaMember {
  id: string;
  uid: string;
  nama: string;
  divisi: string;
  jabatan: string;
  kontakWa?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetItem {
  id: string;
  namaItem: string;
  kategori: string;
  qty: number;
  satuan?: string;
  hargaSatuan: number;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RundownItem {
  id: string;
  waktuMulai: string;
  waktuSelesai: string;
  sesi: string;
  penanggungJawab?: string;
  lokasi?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TimelineTask {
  id: string;
  judul: string;
  deadline: string;
  picId?: string;
  picName?: string;
  status: 'pending' | 'in_progress' | 'done';
  reminderOffsets: number[];
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RealisasiItem {
  id: string;
  namaItem: string;
  anggaranRencana: number;
  anggaranRealisasi: number;
  catatan?: string;
  fotoUrl?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EvaluasiItem {
  id: string;
  rating: number;
  kelebihan?: string;
  kendala?: string;
  rekomendasi: string;
  reviewerId: string;
  reviewerName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReminderItem {
  id: string;
  userId: string;
  kegiatanId?: string;
  taskId?: string;
  title: string;
  targetDate: string;
  offsetDays: number;
  status: 'pending' | 'sent' | 'snoozed' | 'done';
  reminderSentFlags?: Record<string, boolean>;
  channels?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageItem {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: unknown;
}
