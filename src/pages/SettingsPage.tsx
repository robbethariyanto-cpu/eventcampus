import { useState, type FormEvent } from 'react';
import { Save, Shield, Bell, Sun, Moon, Users } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useUIStore } from '../stores/useUIStore';
import {
  DEFAULT_NOTIFICATION_PREFS,
  ROLE_DEFINITIONS,
  type NotificationPrefs,
  type UserRole,
} from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';

const ALL_ROLES: UserRole[] = [
  'kepala_sekolah',
  'wakasek',
  'ketua_panitia',
  'guru',
  'siswa_osis',
];

export function SettingsPage() {
  const {
    profile,
    directoryMembers,
    previewRole,
    setPreviewRole,
    updateOwnProfile,
    updateMemberRole,
  } = useAuthStore();
  const { theme, setTheme } = useUIStore();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [kelasAtauJabatan, setKelasAtauJabatan] = useState(
    profile?.kelasAtauJabatan || ''
  );
  const [phone, setPhone] = useState(profile?.phone || '');
  const [prefs, setPrefs] = useState<NotificationPrefs>(
    profile?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS
  );
  const [saving, setSaving] = useState(false);

  const isRealAdminOrKepsek =
    profile?.role === 'kepala_sekolah' ||
    profile?.email?.toLowerCase() === 'robbethariyanto@gmail.com';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await updateOwnProfile({
        displayName,
        kelasAtauJabatan,
        phone,
        notificationPrefs: prefs,
      });
    } finally {
      setSaving(false);
    }
  };

  const togglePref = (key: keyof Omit<NotificationPrefs, 'defaultHourWib'>) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile & Notification Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <Card className="p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Profil Pengguna
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {profile?.email} · Peran tersimpan: {ROLE_DEFINITIONS[profile?.role || 'siswa_osis'].label}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="displayName"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="displayName"
                type="text"
                required
                maxLength={120}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-700 dark:focus:ring-gold-400"
              />
            </div>

            <div>
              <label
                htmlFor="kelasJabatan"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Kelas / Jabatan Sekolah
              </label>
              <input
                id="kelasJabatan"
                type="text"
                maxLength={100}
                placeholder="Misal: XI IPA 2 / Pembina OSIS"
                value={kelasAtauJabatan}
                onChange={(e) => setKelasAtauJabatan(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-700 dark:focus:ring-gold-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nomor WhatsApp (Format 628xxx untuk pengingat WA)
              </label>
              <input
                id="phone"
                type="tel"
                maxLength={30}
                placeholder="6281234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-700 dark:focus:ring-gold-400"
              />
            </div>
          </div>
        </Card>

        {/* Notification Channel Preferences */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-navy-700 dark:text-gold-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Preferensi Saluran Pengingat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pengaturan ini digunakan oleh mesin pengingat otomatis di tahap berikutnya.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'inApp' as const, label: 'Notifikasi Dalam Aplikasi (Bel)' },
              { key: 'pushFcm' as const, label: 'Push Notification Perangkat (FCM)' },
              { key: 'whatsapp' as const, label: 'Pesan WhatsApp (wa.me)' },
              { key: 'email' as const, label: 'Email Sekolah / Gmail' },
              { key: 'googleCalendar' as const, label: 'Sinkron Google Calendar' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => togglePref(item.key)}
                className={cn(
                  'min-h-[48px] flex items-center justify-between gap-3 px-4 rounded-xl border text-left transition-colors cursor-pointer',
                  prefs[item.key]
                    ? 'border-navy-700 dark:border-gold-500 bg-slate-50 dark:bg-slate-800/70'
                    : 'border-slate-200 dark:border-slate-800'
                )}
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                <span
                  className={cn(
                    'text-xs font-semibold shrink-0',
                    prefs[item.key]
                      ? 'text-navy-700 dark:text-gold-400'
                      : 'text-slate-400'
                  )}
                >
                  {prefs[item.key] ? 'Aktif' : 'Nonaktif'}
                </span>
              </button>
            ))}

            <div className="flex items-center justify-between gap-3 px-4 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-800">
              <label
                htmlFor="defaultHourWib"
                className="text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Jam Kirim Harian (WIB)
              </label>
              <input
                id="defaultHourWib"
                type="time"
                value={prefs.defaultHourWib}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, defaultHourWib: e.target.value }))
                }
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </Button>
          </div>
        </Card>
      </form>

      {/* Theme Mode Selector */}
      <Card className="p-5 sm:p-6">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
          Tampilan Tema Aplikasi
        </h3>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={cn(
              'min-h-[48px] flex items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer',
              theme === 'light'
                ? 'border-navy-900 bg-navy-900 text-white'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            )}
          >
            <Sun className="h-4 w-4" />
            Mode Terang
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={cn(
              'min-h-[48px] flex items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer',
              theme === 'dark'
                ? 'border-gold-500 bg-gold-500 text-navy-950 font-semibold'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            )}
          >
            <Moon className="h-4 w-4" />
            Mode Gelap
          </button>
        </div>
      </Card>

      {/* Role Preview & Admin Role Assignment */}
      {isRealAdminOrKepsek && (
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-navy-700 dark:text-gold-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Pratinjau Tampilan Peran (Admin)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uji tampilan antarmuka berdasarkan peran pengguna SMA tanpa mengubah akun Anda.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreviewRole(null)}
              className={cn(
                'min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer',
                previewRole === null
                  ? 'bg-navy-900 text-white border-navy-900 dark:bg-gold-500 dark:text-navy-950 dark:border-gold-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              )}
            >
              Peran Asli ({ROLE_DEFINITIONS[profile?.role || 'kepala_sekolah'].shortLabel})
            </button>
            {ALL_ROLES.map((roleId) => (
              <button
                key={roleId}
                type="button"
                onClick={() => setPreviewRole(roleId)}
                className={cn(
                  'min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer',
                  previewRole === roleId
                    ? 'bg-navy-900 text-white border-navy-900 dark:bg-gold-500 dark:text-navy-950 dark:border-gold-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                )}
              >
                {ROLE_DEFINITIONS[roleId].label}
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Users className="h-4 w-4 text-slate-500" />
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Manajemen Peran Anggota Sekolah
              </h4>
            </div>
            {directoryMembers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada anggota lain yang terdaftar.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {directoryMembers.map((member) => (
                  <div
                    key={member.uid}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {member.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.kelasAtauJabatan || 'Anggota Sekolah'}
                      </p>
                    </div>
                    <select
                      aria-label={`Ubah peran ${member.displayName}`}
                      value={member.role}
                      onChange={(e) =>
                        void updateMemberRole(member.uid, e.target.value as UserRole)
                      }
                      className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      {ALL_ROLES.map((roleId) => (
                        <option key={roleId} value={roleId}>
                          {ROLE_DEFINITIONS[roleId].label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
