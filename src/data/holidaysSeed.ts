export interface HolidaySeedItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  isNationalHoliday: boolean;
  year: number;
  source: string;
}

export const HOLIDAYS_SEED_2025_2026: HolidaySeedItem[] = [
  // 2025 Hari Libur Nasional & Cuti Bersama (SKB 3 Menteri)
  { id: '2025-01-01', date: '2025-01-01', name: 'Tahun Baru 2025 Masehi', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-01-27', date: '2025-01-27', name: 'Isra Mikraj Nabi Muhammad SAW', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-01-28', date: '2025-01-28', name: 'Cuti Bersama Tahun Baru Imlek 2576', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-01-29', date: '2025-01-29', name: 'Tahun Baru Imlek 2576 Kongzili', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-03-28', date: '2025-03-28', name: 'Cuti Bersama Hari Suci Nyepi', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-03-29', date: '2025-03-29', name: 'Hari Suci Nyepi Tahun Baru Saka 1947', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-03-31', date: '2025-03-31', name: 'Hari Raya Idul Fitri 1446 H', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-04-01', date: '2025-04-01', name: 'Hari Raya Idul Fitri 1446 H (Hari 2)', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-04-02', date: '2025-04-02', name: 'Cuti Bersama Idul Fitri 1446 H', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-04-03', date: '2025-04-03', name: 'Cuti Bersama Idul Fitri 1446 H', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-04-04', date: '2025-04-04', name: 'Cuti Bersama Idul Fitri 1446 H', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-04-07', date: '2025-04-07', name: 'Cuti Bersama Idul Fitri 1446 H', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-04-18', date: '2025-04-18', name: 'Wafat Yesus Kristus', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-04-20', date: '2025-04-20', name: 'Kebangkitan Yesus Kristus (Paskah)', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-05-01', date: '2025-05-01', name: 'Hari Buruh Internasional', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-05-12', date: '2025-05-12', name: 'Hari Raya Waisak 2569 BE', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-05-13', date: '2025-05-13', name: 'Cuti Bersama Hari Raya Waisak', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-05-29', date: '2025-05-29', name: 'Kenaikan Yesus Kristus', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-05-30', date: '2025-05-30', name: 'Cuti Bersama Kenaikan Yesus Kristus', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-06-01', date: '2025-06-01', name: 'Hari Lahir Pancasila', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-06-06', date: '2025-06-06', name: 'Hari Raya Idul Adha 1446 H', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-06-09', date: '2025-06-09', name: 'Cuti Bersama Idul Adha 1446 H', isNationalHoliday: false, year: 2025, source: 'seed_skb' },
  { id: '2025-06-27', date: '2025-06-27', name: 'Tahun Baru Islam 1447 H', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-08-17', date: '2025-08-17', name: 'Hari Kemerdekaan Republik Indonesia', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-09-05', date: '2025-09-05', name: 'Maulid Nabi Muhammad SAW', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-12-25', date: '2025-12-25', name: 'Hari Raya Natal', isNationalHoliday: true, year: 2025, source: 'seed_skb' },
  { id: '2025-12-26', date: '2025-12-26', name: 'Cuti Bersama Hari Raya Natal', isNationalHoliday: false, year: 2025, source: 'seed_skb' },

  // 2026 Hari Libur Nasional & Cuti Bersama Indonesia
  { id: '2026-01-01', date: '2026-01-01', name: 'Tahun Baru 2026 Masehi', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-01-16', date: '2026-01-16', name: 'Isra Mikraj Nabi Muhammad SAW', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-02-16', date: '2026-02-16', name: 'Cuti Bersama Tahun Baru Imlek 2577', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-02-17', date: '2026-02-17', name: 'Tahun Baru Imlek 2577 Kongzili', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-03-18', date: '2026-03-18', name: 'Cuti Bersama Hari Suci Nyepi', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-03-19', date: '2026-03-19', name: 'Hari Suci Nyepi Tahun Baru Saka 1948', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-03-20', date: '2026-03-20', name: 'Cuti Bersama Idul Fitri 1447 H', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-03-21', date: '2026-03-21', name: 'Hari Raya Idul Fitri 1447 H', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-03-22', date: '2026-03-22', name: 'Hari Raya Idul Fitri 1447 H (Hari 2)', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-03-23', date: '2026-03-23', name: 'Cuti Bersama Idul Fitri 1447 H', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-03-24', date: '2026-03-24', name: 'Cuti Bersama Idul Fitri 1447 H', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-04-03', date: '2026-04-03', name: 'Wafat Yesus Kristus', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-04-05', date: '2026-04-05', name: 'Kebangkitan Yesus Kristus (Paskah)', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-05-01', date: '2026-05-01', name: 'Hari Buruh Internasional', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-05-14', date: '2026-05-14', name: 'Kenaikan Yesus Kristus', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-05-15', date: '2026-05-15', name: 'Cuti Bersama Kenaikan Yesus Kristus', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-05-27', date: '2026-05-27', name: 'Hari Raya Idul Adha 1447 H', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-05-28', date: '2026-05-28', name: 'Cuti Bersama Idul Adha 1447 H', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-05-31', date: '2026-05-31', name: 'Hari Raya Waisak 2570 BE', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-06-01', date: '2026-06-01', name: 'Hari Lahir Pancasila', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-06-16', date: '2026-06-16', name: 'Tahun Baru Islam 1448 H', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-08-17', date: '2026-08-17', name: 'Hari Kemerdekaan Republik Indonesia', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-08-25', date: '2026-08-25', name: 'Maulid Nabi Muhammad SAW', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
  { id: '2026-12-24', date: '2026-12-24', name: 'Cuti Bersama Hari Raya Natal', isNationalHoliday: false, year: 2026, source: 'seed_skb' },
  { id: '2026-12-25', date: '2026-12-25', name: 'Hari Raya Natal', isNationalHoliday: true, year: 2026, source: 'seed_skb' },
];
