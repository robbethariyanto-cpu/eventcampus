const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();

// Gunakan databaseId spesifik jika tidak memakai (default)
const DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || 'ai-studio-6f3c77f7-a125-4949-a80b-83aabb37e9af';
const db = getFirestore(DATABASE_ID);

function getTodayJakartaISO() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // YYYY-MM-DD
}

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

/**
 * Cron Harian pukul 06.00 WIB (Asia/Jakarta):
 * Memeriksa tabel reminders aktif, memvalidasi hari libur, menjamin idempoten per hari
 * melalui reminderSentFlags[todayKey], lalu membuat notifikasi in-app dan FCM push.
 */
exports.dailyReminderCron = onSchedule(
  {
    schedule: '0 6 * * *',
    timeZone: 'Asia/Jakarta',
    region: 'asia-southeast2',
  },
  async () => {
    const todayKey = getTodayJakartaISO();

    const holidaySnap = await db.collection('holidays').where('date', '==', todayKey).limit(1).get();
    const isHolidayToday = !holidaySnap.empty;
    const holidayName = isHolidayToday ? holidaySnap.docs[0].data().name : null;

    const remindersSnap = await db
      .collection('reminders')
      .where('status', 'in', ['pending', 'snoozed'])
      .limit(200)
      .get();

    const batch = db.batch();
    let processedCount = 0;

    for (const remDoc of remindersSnap.docs) {
      const rem = remDoc.data();
      const sentFlags = rem.reminderSentFlags || {};

      // Anti-spam & idempotency: maksimal 1x kirim per hari per task/reminder
      if (sentFlags[todayKey]) {
        continue;
      }

      const triggerDate = addDays(rem.targetDate, -(rem.offsetDays || 0));
      if (triggerDate !== todayKey) {
        continue;
      }

      const notifRef = db.collection('notifications').doc();
      batch.set(notifRef, {
        userId: rem.userId,
        title: `Pengingat Jadwal: ${rem.title}`,
        body: isHolidayToday
          ? `Catatan: Hari ini bertepatan dengan ${holidayName}. Target agenda: ${rem.targetDate}.`
          : `Agenda dijadwalkan pada ${rem.targetDate}. Periksa progres persiapan panitia.`,
        type: isHolidayToday ? 'holiday_warning' : 'reminder',
        read: false,
        link: '/pengingat',
        createdAt: FieldValue.serverTimestamp(),
      });

      batch.update(remDoc.ref, {
        status: 'sent',
        [`reminderSentFlags.${todayKey}`]: true,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Opsional: Kirim FCM jika user menyimpan token perangkat
      const userSnap = await db.collection('users').doc(rem.userId).get();
      const userData = userSnap.exists ? userSnap.data() : null;
      if (userData && Array.isArray(userData.fcmTokens) && userData.fcmTokens.length > 0) {
        try {
          await getMessaging().sendEachForMulticast({
            tokens: userData.fcmTokens.slice(0, 10),
            notification: {
              title: `EventCampus: ${rem.title}`,
              body: `Jadwal target: ${rem.targetDate}`,
            },
          });
        } catch (fcmErr) {
          console.warn('FCM send skipped:', fcmErr.message);
        }
      }

      processedCount += 1;
    }

    if (processedCount > 0) {
      await batch.commit();
    }

    console.log(`[dailyReminderCron] Selesai pada ${todayKey}. Diproses: ${processedCount}`);
  }
);

/**
 * Cron Bulanan tanggal 1 pukul 02.00 WIB:
 * Mengambil hari libur nasional terbaru dari api-harilibur.vercel.app untuk tahun berjalan & tahun depan.
 */
exports.monthlyHolidaySyncCron = onSchedule(
  {
    schedule: '0 2 1 * *',
    timeZone: 'Asia/Jakarta',
    region: 'asia-southeast2',
  },
  async () => {
    const currentYear = new Date().getUTCFullYear();
    const years = [currentYear, currentYear + 1];
    let updated = 0;

    for (const yr of years) {
      try {
        const res = await fetch(`https://api-harilibur.vercel.app/api?year=${yr}`);
        if (!res.ok) continue;
        const items = await res.json();
        if (!Array.isArray(items)) continue;

        const batch = db.batch();
        for (const item of items) {
          if (!item.holiday_date || !item.holiday_name) continue;
          const dateId = String(item.holiday_date).slice(0, 10);
          batch.set(
            db.collection('holidays').doc(dateId),
            {
              date: dateId,
              name: String(item.holiday_name).slice(0, 160),
              isNationalHoliday: Boolean(item.is_national_holiday),
              year: yr,
              source: 'api-harilibur',
            },
            { merge: true }
          );
          updated += 1;
        }
        await batch.commit();
      } catch (err) {
        console.error(`Gagal sinkronisasi libur tahun ${yr}:`, err.message);
      }
    }

    console.log(`[monthlyHolidaySyncCron] Total tanggal libur disinkronkan: ${updated}`);
  }
);
