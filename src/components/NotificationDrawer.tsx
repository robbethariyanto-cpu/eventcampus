import { useEffect } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { useAuthStore } from '../stores/useAuthStore';
import { useUIStore } from '../stores/useUIStore';
import type { AppNotification } from '../types';
import { cn } from '../lib/utils';

export function NotificationDrawer() {
  const navigate = useNavigate();
  const { authReady, firebaseUser } = useAuthStore();
  const { notifications, setNotifications, notificationsOpen, setNotificationsOpen } =
    useUIStore();

  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    const path = 'notifications';
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: AppNotification[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            title: String(data.title || 'Notifikasi'),
            body: String(data.body || ''),
            type: (data.type as AppNotification['type']) || 'system',
            read: Boolean(data.read),
            link: data.link ? String(data.link) : undefined,
            createdAt: data.createdAt,
          };
        });
        setNotifications(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, uid, setNotifications]);

  if (!notificationsOpen) return null;

  const unreadItems = notifications.filter((n) => !n.read);

  const handleMarkRead = async (item: AppNotification) => {
    if (!item.read) {
      const path = `notifications/${item.id}`;
      try {
        await updateDoc(doc(db, 'notifications', item.id), { read: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
    if (item.link) {
      setNotificationsOpen(false);
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadItems.length === 0) return;
    try {
      const batch = writeBatch(db);
      unreadItems.forEach((item) => {
        batch.update(doc(db, 'notifications', item.id), { read: true });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'notifications');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
        role="dialog"
        aria-label="Pusat Notifikasi"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-navy-900 dark:text-gold-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Notifikasi
            </h2>
            {unreadItems.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                · {unreadItems.length} belum dibaca
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadItems.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="min-h-[40px] px-2.5 text-xs font-medium text-navy-700 dark:text-gold-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5"
              >
                <CheckCheck className="h-4 w-4" />
                Tandai dibaca
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Tutup panel notifikasi"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum ada notifikasi
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Pengingat jadwal kegiatan, persetujuan proposal, dan peringatan hari libur
                akan muncul di sini.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleMarkRead(item)}
                className={cn(
                  'w-full text-left px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60',
                  !item.read && 'bg-amber-50/40 dark:bg-amber-950/20'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  {!item.read && (
                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 shrink-0">
                      Baru
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {item.body}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
