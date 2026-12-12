import { addDaysToDateString } from '../lib/holidayUtils';

export interface SampleEventBundle {
  kegiatan: {
    judul: string;
    kategori: string;
    tema: string;
    deskripsi: string;
    tujuan: string;
    targetPeserta: string;
    lokasi: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    desiredStatus: 'Approved' | 'Pelaksanaan' | 'Review';
    visibility: 'sekolah' | 'panitia';
    totalAnggaran: number;
  };
  panitia: Array<{ nama: string; divisi: string; jabatan: string; kontakWa: string }>;
  budgetItems: Array<{ namaItem: string; kategori: string; qty: number; satuan: string; hargaSatuan: number }>;
  rundown: Array<{ waktuMulai: string; waktuSelesai: string; sesi: string; penanggungJawab: string; lokasi: string }>;
  timeline: Array<{ judul: string; deadline: string; picName: string; status: 'pending' | 'in_progress' | 'done'; reminderOffsets: number[] }>;
}

export function buildSampleEvents(baseDateStr: string): SampleEventBundle[] {
  const d1 = addDaysToDateString(baseDateStr, 14);
  const d2 = addDaysToDateString(baseDateStr, 5);
  const d3 = addDaysToDateString(baseDateStr, 25);

  return [
    {
      kegiatan: {
        judul: 'Pentas Seni & Bazar Nusantara 2026',
        kategori: 'Seni & Budaya',
        tema: 'Harmoni Muda Berkarya untuk Indonesia',
        deskripsi:
          'Perayaan kreativitas tahunan siswa SMA yang menampilkan seni musik, tari tradisional, teater, dan bazar kewirausahaan tiap kelas.',
        tujuan:
          'Menyalurkan bakat seni siswa serta melatih kemampuan manajemen acara dan wirausaha OSIS.',
        targetPeserta: 'Seluruh siswa kelas X–XII, Guru, dan Komite Sekolah (600 orang)',
        lokasi: 'Lapangan Utama & Aula Serbaguna',
        tanggalMulai: d1,
        tanggalSelesai: d1,
        desiredStatus: 'Approved',
        visibility: 'sekolah',
        totalAnggaran: 9250000,
      },
      panitia: [
        { nama: 'Nadia Kusuma', divisi: 'Inti', jabatan: 'Ketua Panitia', kontakWa: '628123450001' },
        { nama: 'Raka Pratama', divisi: 'Acara', jabatan: 'Koordinator Acara', kontakWa: '628123450002' },
        { nama: 'Siti Aisyah', divisi: 'Perlengkapan', jabatan: 'Koordinator Logistik', kontakWa: '628123450003' },
      ],
      budgetItems: [
        { namaItem: 'Sound System & Panggung Outdoor', kategori: 'Perlengkapan', qty: 1, satuan: 'paket', hargaSatuan: 5000000 },
        { namaItem: 'Konsumsi Panitia & Tamu', kategori: 'Konsumsi', qty: 100, satuan: 'box', hargaSatuan: 30000 },
        { namaItem: 'Dekorasi & Spanduk Utama', kategori: 'Dekorasi', qty: 1, satuan: 'paket', hargaSatuan: 1250000 },
      ],
      rundown: [
        { waktuMulai: '07:30', waktuSelesai: '08:15', sesi: 'Pembukaan & Sambutan Kepala Sekolah', penanggungJawab: 'Nadia Kusuma', lokasi: 'Panggung Utama' },
        { waktuMulai: '08:15', waktuSelesai: '11:30', sesi: 'Pentas Tari Tradisional & Band Siswa', penanggungJawab: 'Raka Pratama', lokasi: 'Panggung Utama' },
        { waktuMulai: '11:30', waktuSelesai: '14:30', sesi: 'Bazar Kelas & Pengumuman Penampilan Terbaik', penanggungJawab: 'Siti Aisyah', lokasi: 'Lapangan Utama' },
      ],
      timeline: [
        { judul: 'Finalisasi Vendor Sound System & Tenda', deadline: addDaysToDateString(d1, -7), picName: 'Siti Aisyah', status: 'in_progress', reminderOffsets: [7, 3, 1, 0] },
        { judul: 'Gladi Bersih & Pengecekan Rundown', deadline: addDaysToDateString(d1, -1), picName: 'Raka Pratama', status: 'pending', reminderOffsets: [3, 1, 0] },
      ],
    },
    {
      kegiatan: {
        judul: 'Class Meeting & Turnamen Futsal Antar Kelas',
        kategori: 'Olahraga & Kebersamaan',
        tema: 'Sportif, Solid, dan Berprestasi',
        deskripsi:
          'Pertandingan futsal dan basket antar kelas setelah ujian semester untuk mempererat persaudaraan antar angkatan.',
        tujuan: 'Meningkatkan sportivitas dan menjaga kesehatan fisik siswa.',
        targetPeserta: '36 Tim Perwakilan Kelas X–XII',
        lokasi: 'Lapangan Olahraga SMA',
        tanggalMulai: d2,
        tanggalSelesai: addDaysToDateString(d2, 1),
        desiredStatus: 'Pelaksanaan',
        visibility: 'sekolah',
        totalAnggaran: 2350000,
      },
      panitia: [
        { nama: 'Dimas Wijaya', divisi: 'Inti', jabatan: 'Ketua Pelaksana', kontakWa: '628123450004' },
        { nama: 'Bagus Santoso', divisi: 'Acara', jabatan: 'Koordinator Pertandingan', kontakWa: '628123450005' },
      ],
      budgetItems: [
        { namaItem: 'Piala & Medali Juara', kategori: 'Hadiah', qty: 4, satuan: 'set', hargaSatuan: 350000 },
        { namaItem: 'Air Mineral & Perlengkapan Medis', kategori: 'Konsumsi', qty: 10, satuan: 'dus', hargaSatuan: 50000 },
        { namaItem: 'Honor Wasit Eksternal', kategori: 'Operasional', qty: 3, satuan: 'orang', hargaSatuan: 150000 },
      ],
      rundown: [
        { waktuMulai: '07:15', waktuSelesai: '08:00', sesi: 'Apel Pembukaan & Pemanasan Tim', penanggungJawab: 'Dimas Wijaya', lokasi: 'Lapangan Basket' },
        { waktuMulai: '08:00', waktuSelesai: '13:30', sesi: 'Pertandingan Penyisihan & Semifinal', penanggungJawab: 'Bagus Santoso', lokasi: 'Lapangan Futsal' },
      ],
      timeline: [
        { judul: 'Rapat Teknis Wasit & Kapten Kelas', deadline: addDaysToDateString(d2, -2), picName: 'Bagus Santoso', status: 'done', reminderOffsets: [3, 1] },
      ],
    },
    {
      kegiatan: {
        judul: 'LDKS & Pelantikan Pengurus OSIS Periode Baru',
        kategori: 'Kepemimpinan',
        tema: 'Pemimpin Muda Berintegritas',
        deskripsi:
          'Pembekalan kepemimpinan, administrasi proposal, dan komunikasi efektif bagi calon pengurus OSIS.',
        tujuan: 'Mempersiapkan regenerasi pengurus OSIS yang profesional dan siap berkarya.',
        targetPeserta: '50 Calon Pengurus OSIS/MPK',
        lokasi: 'Aula Utama SMA',
        tanggalMulai: d3,
        tanggalSelesai: addDaysToDateString(d3, 1),
        desiredStatus: 'Review',
        visibility: 'panitia',
        totalAnggaran: 4100000,
      },
      panitia: [
        { nama: 'Putri Maharani', divisi: 'Inti', jabatan: 'Ketua LDKS', kontakWa: '628123450006' },
      ],
      budgetItems: [
        { namaItem: 'Kit Peserta & Buku Panduan OSIS', kategori: 'Kesekretariatan', qty: 50, satuan: 'paket', hargaSatuan: 30000 },
        { namaItem: 'Konsumsi 2 Hari (Peserta & Pemateri)', kategori: 'Konsumsi', qty: 60, satuan: 'paket', hargaSatuan: 43333 },
      ],
      rundown: [
        { waktuMulai: '08:00', waktuSelesai: '10:00', sesi: 'Kepemimpinan & Etika Organisasi', penanggungJawab: 'Putri Maharani', lokasi: 'Aula Utama' },
      ],
      timeline: [
        { judul: 'Pengumpulan Surat Izin Orang Tua', deadline: addDaysToDateString(d3, -7), picName: 'Putri Maharani', status: 'pending', reminderOffsets: [7, 3, 1] },
      ],
    },
  ];
}
