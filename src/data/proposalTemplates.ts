export interface ProposalTemplate {
  id: string;
  label: string;
  kategori: string;
  tema: string;
  deskripsi: string;
  tujuan: string;
  targetPeserta: string;
  lokasi: string;
  budgetDefaults: Array<{
    namaItem: string;
    kategori: string;
    qty: number;
    satuan: string;
    hargaSatuan: number;
  }>;
  rundownDefaults: Array<{
    waktuMulai: string;
    waktuSelesai: string;
    sesi: string;
    penanggungJawab: string;
    lokasi: string;
  }>;
  timelineDefaults: Array<{
    judul: string;
    offsetDaysBeforeEvent: number;
    picName: string;
  }>;
}

export const PROPOSAL_TEMPLATES: ProposalTemplate[] = [
  {
    id: 'pensi',
    label: 'Pentas Seni & Kreativitas Siswa',
    kategori: 'Seni & Budaya',
    tema: 'Harmoni Muda Nusantara',
    deskripsi:
      'Ajang unjuk bakat musik, tari tradisional, teater, dan bazar kewirausahaan siswa SMA.',
    tujuan:
      'Mengembangkan kreativitas siswa, menumbuhkan jiwa kewirausahaan, serta mempererat kebersamaan warga sekolah.',
    targetPeserta: 'Seluruh siswa kelas X–XII, Guru, dan Orang Tua (650 peserta)',
    lokasi: 'Lapangan Utama & Aula Serbaguna SMA',
    budgetDefaults: [
      { namaItem: 'Sewa Sound System & Lighting', kategori: 'Perlengkapan', qty: 1, satuan: 'paket', hargaSatuan: 4500000 },
      { namaItem: 'Dekorasi Panggung & Backdrop', kategori: 'Dekorasi', qty: 1, satuan: 'paket', hargaSatuan: 2200000 },
      { namaItem: 'Konsumsi Panitia & Tamu Undangan', kategori: 'Konsumsi', qty: 90, satuan: 'box', hargaSatuan: 30000 },
      { namaItem: 'Dokumentasi & Publikasi', kategori: 'Pubdok', qty: 1, satuan: 'paket', hargaSatuan: 850000 },
    ],
    rundownDefaults: [
      { waktuMulai: '07:30', waktuSelesai: '08:15', sesi: 'Registrasi & Pembukaan oleh Kepala Sekolah', penanggungJawab: 'Ketua Panitia', lokasi: 'Lapangan Utama' },
      { waktuMulai: '08:15', waktuSelesai: '10:30', sesi: 'Penampilan Tari Nusantara & Band Kelas', penanggungJawab: 'Sie Acara', lokasi: 'Panggung Utama' },
      { waktuMulai: '10:30', waktuSelesai: '12:00', sesi: 'Bazar Kuliner & Karya Ekstrakurikuler', penanggungJawab: 'Sie Bazar', lokasi: 'Selasar Sekolah' },
      { waktuMulai: '13:00', waktuSelesai: '15:00', sesi: 'Pengumuman Juara & Penutupan', penanggungJawab: 'MC & Sie Acara', lokasi: 'Panggung Utama' },
    ],
    timelineDefaults: [
      { judul: 'Rapat Koordinasi Awal & Pembentukan Panitia', offsetDaysBeforeEvent: 21, picName: 'Ketua OSIS' },
      { judul: 'Pengajuan Proposal ke Wakasek & Kepala Sekolah', offsetDaysBeforeEvent: 14, picName: 'Sekretaris' },
      { judul: 'Finalisasi Vendor Sound System & Dekorasi', offsetDaysBeforeEvent: 7, picName: 'Sie Perlengkapan' },
      { judul: 'Gladi Bersih Panggung & Briefing Panitia', offsetDaysBeforeEvent: 1, picName: 'Sie Acara' },
    ],
  },
  {
    id: 'class_meeting',
    label: 'Class Meeting & Turnamen Olahraga',
    kategori: 'Olahraga & Kebersamaan',
    tema: 'Sportivitas Tanpa Batas Pasca-PAS',
    deskripsi:
      'Kompetisi futsal, basket 3x3, dan e-sport antar kelas setelah Penilaian Akhir Semester.',
    tujuan:
      'Menyalurkan minat bakat olahraga siswa serta menjaga kekompakan antar jenjang kelas.',
    targetPeserta: 'Perwakilan seluruh kelas X, XI, dan XII (420 peserta)',
    lokasi: 'Lapangan Basket & Futsal Sekolah',
    budgetDefaults: [
      { namaItem: 'Piala & Piagam Pemenang', kategori: 'Hadiah', qty: 6, satuan: 'set', hargaSatuan: 250000 },
      { namaItem: 'Air Mineral & P3K Lapangan', kategori: 'Konsumsi & Medis', qty: 15, satuan: 'dus', hargaSatuan: 45000 },
      { namaItem: 'Honor Wasit Pertandingan', kategori: 'Operasional', qty: 4, satuan: 'orang', hargaSatuan: 150000 },
    ],
    rundownDefaults: [
      { waktuMulai: '07:00', waktuSelesai: '07:30', sesi: 'Apel Pembukaan & Undian Bagan', penanggungJawab: 'Pembina OSIS', lokasi: 'Lapangan Tengah' },
      { waktuMulai: '07:30', waktuSelesai: '11:30', sesi: 'Babak Penyisihan Futsal & Basket 3x3', penanggungJawab: 'Sie Pertandingan', lokasi: 'Lapangan Olahraga' },
      { waktuMulai: '12:30', waktuSelesai: '14:30', sesi: 'Final & Pembagian Piala', penanggungJawab: 'Ketua Panitia', lokasi: 'Lapangan Tengah' },
    ],
    timelineDefaults: [
      { judul: 'Technical Meeting Perwakilan Kelas', offsetDaysBeforeEvent: 5, picName: 'Sie Pertandingan' },
      { judul: 'Pengecekan Alat Olahraga & P3K UKS', offsetDaysBeforeEvent: 2, picName: 'Sie Perlengkapan' },
    ],
  },
  {
    id: 'ldks',
    label: 'LDKS & Pelantikan Pengurus OSIS',
    kategori: 'Kepemimpinan',
    tema: 'Mencetak Pemimpin Berintegritas & Adaptif',
    deskripsi:
      'Latihan Dasar Kepemimpinan Siswa untuk membekali calon pengurus OSIS dan MPK periode baru.',
    tujuan:
      'Membentuk karakter disiplin, kemampuan manajemen organisasi, dan keterampilan public speaking pengurus baru.',
    targetPeserta: '55 Calon Pengurus OSIS/MPK & 10 Panitia Senior',
    lokasi: 'Aula SMA & Area Outbound Sekolah',
    budgetDefaults: [
      { namaItem: 'Modul Materi & Nametag Peserta', kategori: 'Kesekretariatan', qty: 65, satuan: 'set', hargaSatuan: 25000 },
      { namaItem: 'Konsumsi Makan Siang & Snack (2 Hari)', kategori: 'Konsumsi', qty: 130, satuan: 'porsi', hargaSatuan: 28000 },
      { namaItem: 'Honor Pemateri Kepemimpinan', kategori: 'Acara', qty: 2, satuan: 'sesi', hargaSatuan: 500000 },
    ],
    rundownDefaults: [
      { waktuMulai: '07:30', waktuSelesai: '09:00', sesi: 'Registrasi & Pembukaan oleh Wakasek Kesiswaan', penanggungJawab: 'Ketua Panitia', lokasi: 'Aula' },
      { waktuMulai: '09:00', waktuSelesai: '11:30', sesi: 'Materi Manajemen Organisasi & Proposal', penanggungJawab: 'Pemateri 1', lokasi: 'Aula' },
      { waktuMulai: '13:00', waktuSelesai: '15:30', sesi: 'Simulasi Sidang & Team Building', penanggungJawab: 'Sie Acara', lokasi: 'Area Outbound' },
    ],
    timelineDefaults: [
      { judul: 'Penyebaran Surat Izin Orang Tua', offsetDaysBeforeEvent: 10, picName: 'Sekretaris' },
      { judul: 'Konfirmasi Pemateri & Ruangan Aula', offsetDaysBeforeEvent: 5, picName: 'Sie Acara' },
    ],
  },
];
