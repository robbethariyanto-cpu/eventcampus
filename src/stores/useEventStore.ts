import { create } from 'zustand';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { HOLIDAYS_SEED_2025_2026, type HolidaySeedItem } from '../data/holidaysSeed';
import { buildSampleEvents } from '../data/sampleEvents';
import { addDaysToDateString } from '../lib/holidayUtils';
import type {
  BudgetItem,
  ChatMessageItem,
  EvaluasiItem,
  Kegiatan,
  KegiatanStatus,
  PanitiaMember,
  RealisasiItem,
  ReminderItem,
  RundownItem,
  TimelineTask,
  UserRole,
} from '../types';
import { useUIStore } from './useUIStore';

interface EventState {
  kegiatanList: Kegiatan[];
  loadingKegiatan: boolean;
  holidays: HolidaySeedItem[];
  holidaySource: string;
  loadingHolidays: boolean;
  reminders: ReminderItem[];
  loadingReminders: boolean;
  chatHistory: ChatMessageItem[];
  panitia: PanitiaMember[];
  budgetItems: BudgetItem[];
  rundown: RundownItem[];
  timeline: TimelineTask[];
  realisasi: RealisasiItem[];
  evaluasi: EvaluasiItem[];
  loadingDetails: boolean;

  loadKegiatan: (role?: UserRole) => Promise<void>;
  refreshHolidays: () => Promise<void>;
  loadReminders: () => Promise<void>;
  loadChatHistory: () => Promise<void>;
  loadKegiatanDetails: (kegiatanId: string) => Promise<void>;

  createKegiatan: (payload: Omit<Kegiatan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string | null>;
  updateKegiatan: (id: string, patch: Partial<Kegiatan>) => Promise<void>;
  deleteKegiatan: (id: string) => Promise<void>;

  addPanitia: (kegiatanId: string, member: Omit<PanitiaMember, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updatePanitia: (kegiatanId: string, memberId: string, patch: Partial<PanitiaMember>) => Promise<void>;
  removePanitia: (kegiatanId: string, memberId: string) => Promise<void>;

  addBudgetItem: (kegiatanId: string, item: Omit<BudgetItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateBudgetItem: (kegiatanId: string, itemId: string, patch: Partial<BudgetItem>) => Promise<void>;
  removeBudgetItem: (kegiatanId: string, itemId: string) => Promise<void>;

  addRundownItem: (kegiatanId: string, item: Omit<RundownItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  removeRundownItem: (kegiatanId: string, itemId: string) => Promise<void>;

  addTimelineTask: (kegiatanId: string, task: Omit<TimelineTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTimelineTask: (kegiatanId: string, taskId: string, patch: Partial<TimelineTask>) => Promise<void>;
  removeTimelineTask: (kegiatanId: string, taskId: string) => Promise<void>;

  addRealisasiItem: (kegiatanId: string, item: Omit<RealisasiItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  removeRealisasiItem: (kegiatanId: string, itemId: string) => Promise<void>;

  addEvaluasi: (kegiatanId: string, item: Omit<EvaluasiItem, 'id' | 'reviewerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;

  createReminder: (item: Omit<ReminderItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateReminder: (id: string, patch: Partial<ReminderItem>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;

  createInAppNotification: (payload: {
    title: string;
    body: string;
    type: 'reminder' | 'approval' | 'holiday_warning' | 'system';
    link?: string;
  }) => Promise<void>;

  appendChatMessage: (role: 'user' | 'assistant', content: string) => Promise<void>;
  seedSampleData: (userRole: UserRole) => Promise<void>;
}

export const useEventStore = create<EventState>((set, get) => ({
  kegiatanList: [],
  loadingKegiatan: false,
  holidays: HOLIDAYS_SEED_2025_2026,
  holidaySource: 'seed_lokal',
  loadingHolidays: false,
  reminders: [],
  loadingReminders: false,
  chatHistory: [],
  panitia: [],
  budgetItems: [],
  rundown: [],
  timeline: [],
  realisasi: [],
  evaluasi: [],
  loadingDetails: false,

  loadKegiatan: async (role) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    set({ loadingKegiatan: true });
    const path = 'kegiatan';
    try {
      const results = new Map<string, Kegiatan>();
      const isLeader = role === 'kepala_sekolah' || role === 'wakasek';

      if (isLeader) {
        const snap = await getDocs(query(collection(db, path), limit(50)));
        snap.docs.forEach((d) => {
          results.set(d.id, { id: d.id, ...(d.data() as Omit<Kegiatan, 'id'>) });
        });
      } else {
        const [ownedSnap, schoolSnap] = await Promise.all([
          getDocs(query(collection(db, path), where('ownerId', '==', uid), limit(30))),
          getDocs(query(collection(db, path), where('visibility', '==', 'sekolah'), limit(30))),
        ]);
        ownedSnap.docs.forEach((d) => {
          results.set(d.id, { id: d.id, ...(d.data() as Omit<Kegiatan, 'id'>) });
        });
        schoolSnap.docs.forEach((d) => {
          results.set(d.id, { id: d.id, ...(d.data() as Omit<Kegiatan, 'id'>) });
        });
      }

      const sorted = Array.from(results.values()).sort((a, b) =>
        (a.tanggalMulai || '').localeCompare(b.tanggalMulai || '')
      );
      set({ kegiatanList: sorted, loadingKegiatan: false });
    } catch (err) {
      set({ loadingKegiatan: false });
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  refreshHolidays: async () => {
    set({ loadingHolidays: true });
    try {
      const res = await fetch('/api/holidays?year=2026');
      if (res.ok) {
        const data = (await res.json()) as {
          source?: string;
          holidays?: HolidaySeedItem[];
        };
        if (Array.isArray(data.holidays) && data.holidays.length > 0) {
          set({
            holidays: data.holidays,
            holidaySource: data.source || 'api-harilibur',
            loadingHolidays: false,
          });
          return;
        }
      }
    } catch {
      // Fallback to local seed
    }
    set({
      holidays: HOLIDAYS_SEED_2025_2026,
      holidaySource: 'seed_lokal',
      loadingHolidays: false,
    });
  },

  loadReminders: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    set({ loadingReminders: true });
    const path = 'reminders';
    try {
      const snap = await getDocs(
        query(collection(db, path), where('userId', '==', uid), limit(50))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ReminderItem, 'id'>) }))
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
      set({ reminders: list, loadingReminders: false });
    } catch (err) {
      set({ loadingReminders: false });
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  loadChatHistory: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `users/${uid}/chat_history`;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'users', uid, 'chat_history'),
          where('userId', '==', uid),
          orderBy('createdAt', 'asc'),
          limit(40)
        )
      );
      set({
        chatHistory: snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessageItem, 'id'>),
        })),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  loadKegiatanDetails: async (kegiatanId) => {
    if (!auth.currentUser) return;
    set({ loadingDetails: true });
    try {
      const [panitiaSnap, budgetSnap, rundownSnap, timelineSnap, realisasiSnap, evalSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'panitia'), limit(50))),
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'budget_items'), limit(50))),
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'rundown'), limit(50))),
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'timeline'), limit(50))),
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'realisasi'), limit(50))),
          getDocs(query(collection(db, 'kegiatan', kegiatanId, 'evaluasi'), limit(30))),
        ]);

      set({
        panitia: panitiaSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PanitiaMember, 'id'>) })),
        budgetItems: budgetSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BudgetItem, 'id'>) })),
        rundown: rundownSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<RundownItem, 'id'>) }))
          .sort((a, b) => a.waktuMulai.localeCompare(b.waktuMulai)),
        timeline: timelineSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<TimelineTask, 'id'>) }))
          .sort((a, b) => a.deadline.localeCompare(b.deadline)),
        realisasi: realisasiSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RealisasiItem, 'id'>) })),
        evaluasi: evalSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EvaluasiItem, 'id'>) })),
        loadingDetails: false,
      });
    } catch (err) {
      set({ loadingDetails: false });
      handleFirestoreError(err, OperationType.LIST, `kegiatan/${kegiatanId}`);
    }
  },

  createKegiatan: async (payload) => {
    const user = auth.currentUser;
    if (!user) return null;
    const path = 'kegiatan';
    try {
      const cleanPayload = {
        judul: payload.judul.slice(0, 180),
        kategori: (payload.kategori || 'Umum').slice(0, 60),
        tema: (payload.tema || '').slice(0, 200),
        deskripsi: (payload.deskripsi || '').slice(0, 4000),
        tujuan: (payload.tujuan || '').slice(0, 3000),
        targetPeserta: (payload.targetPeserta || '').slice(0, 300),
        lokasi: (payload.lokasi || '').slice(0, 200),
        tanggalMulai: payload.tanggalMulai.slice(0, 30),
        tanggalSelesai: (payload.tanggalSelesai || payload.tanggalMulai).slice(0, 30),
        status: 'Draft' as KegiatanStatus,
        visibility: payload.visibility || 'sekolah',
        totalAnggaran: Number(payload.totalAnggaran || 0),
        ownerId: user.uid,
        ownerName: (payload.ownerName || user.displayName || 'Panitia').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, path), cleanPayload);
      set((state) => ({
        kegiatanList: [
          ...state.kegiatanList,
          { id: ref.id, ...cleanPayload },
        ],
      }));
      return ref.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateKegiatan: async (id, patch) => {
    const path = `kegiatan/${id}`;
    try {
      const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.judul !== undefined) allowed.judul = patch.judul.slice(0, 180);
      if (patch.kategori !== undefined) allowed.kategori = patch.kategori.slice(0, 60);
      if (patch.tema !== undefined) allowed.tema = patch.tema.slice(0, 200);
      if (patch.deskripsi !== undefined) allowed.deskripsi = patch.deskripsi.slice(0, 4000);
      if (patch.tujuan !== undefined) allowed.tujuan = patch.tujuan.slice(0, 3000);
      if (patch.targetPeserta !== undefined) allowed.targetPeserta = patch.targetPeserta.slice(0, 300);
      if (patch.lokasi !== undefined) allowed.lokasi = patch.lokasi.slice(0, 200);
      if (patch.tanggalMulai !== undefined) allowed.tanggalMulai = patch.tanggalMulai.slice(0, 30);
      if (patch.tanggalSelesai !== undefined) allowed.tanggalSelesai = patch.tanggalSelesai.slice(0, 30);
      if (patch.status !== undefined) allowed.status = patch.status;
      if (patch.visibility !== undefined) allowed.visibility = patch.visibility;
      if (patch.totalAnggaran !== undefined) allowed.totalAnggaran = Number(patch.totalAnggaran);

      await updateDoc(doc(db, 'kegiatan', id), allowed);
      set((state) => ({
        kegiatanList: state.kegiatanList.map((k) =>
          k.id === id ? { ...k, ...patch } : k
        ),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  deleteKegiatan: async (id) => {
    const path = `kegiatan/${id}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', id));
      set((state) => ({
        kegiatanList: state.kegiatanList.filter((k) => k.id !== id),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addPanitia: async (kegiatanId, member) => {
    const path = `kegiatan/${kegiatanId}/panitia`;
    try {
      const docId = member.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `m_${Date.now()}`;
      const payload = {
        uid: docId,
        nama: member.nama.slice(0, 120),
        divisi: member.divisi.slice(0, 80),
        jabatan: member.jabatan.slice(0, 80),
        kontakWa: (member.kontakWa || '').slice(0, 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'kegiatan', kegiatanId, 'panitia', docId), payload);
      set((state) => ({
        panitia: [...state.panitia.filter((p) => p.id !== docId), { id: docId, ...payload }],
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updatePanitia: async (kegiatanId, memberId, patch) => {
    const path = `kegiatan/${kegiatanId}/panitia/${memberId}`;
    try {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.nama !== undefined) payload.nama = patch.nama.slice(0, 120);
      if (patch.divisi !== undefined) payload.divisi = patch.divisi.slice(0, 80);
      if (patch.jabatan !== undefined) payload.jabatan = patch.jabatan.slice(0, 80);
      if (patch.kontakWa !== undefined) payload.kontakWa = patch.kontakWa.slice(0, 30);

      await updateDoc(doc(db, 'kegiatan', kegiatanId, 'panitia', memberId), payload);
      set((state) => ({
        panitia: state.panitia.map((p) => (p.id === memberId ? { ...p, ...patch } : p)),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  removePanitia: async (kegiatanId, memberId) => {
    const path = `kegiatan/${kegiatanId}/panitia/${memberId}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', kegiatanId, 'panitia', memberId));
      set((state) => ({
        panitia: state.panitia.filter((p) => p.id !== memberId),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addBudgetItem: async (kegiatanId, item) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `kegiatan/${kegiatanId}/budget_items`;
    try {
      const payload = {
        namaItem: item.namaItem.slice(0, 160),
        kategori: item.kategori.slice(0, 80),
        qty: Math.max(0, Number(item.qty)),
        satuan: (item.satuan || 'unit').slice(0, 40),
        hargaSatuan: Math.max(0, Number(item.hargaSatuan)),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'kegiatan', kegiatanId, 'budget_items'), payload);
      const nextItems = [...get().budgetItems, { id: ref.id, ...payload }];
      set({ budgetItems: nextItems });
      const newTotal = nextItems.reduce((s, b) => s + b.qty * b.hargaSatuan, 0);
      await get().updateKegiatan(kegiatanId, { totalAnggaran: newTotal });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateBudgetItem: async (kegiatanId, itemId, patch) => {
    const path = `kegiatan/${kegiatanId}/budget_items/${itemId}`;
    try {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.namaItem !== undefined) payload.namaItem = patch.namaItem.slice(0, 160);
      if (patch.kategori !== undefined) payload.kategori = patch.kategori.slice(0, 80);
      if (patch.qty !== undefined) payload.qty = Math.max(0, Number(patch.qty));
      if (patch.satuan !== undefined) payload.satuan = patch.satuan.slice(0, 40);
      if (patch.hargaSatuan !== undefined) payload.hargaSatuan = Math.max(0, Number(patch.hargaSatuan));
      await updateDoc(doc(db, 'kegiatan', kegiatanId, 'budget_items', itemId), payload);
      const nextItems = get().budgetItems.map((b) =>
        b.id === itemId ? { ...b, ...patch } : b
      );
      set({ budgetItems: nextItems });
      const newTotal = nextItems.reduce((s, b) => s + b.qty * b.hargaSatuan, 0);
      await get().updateKegiatan(kegiatanId, { totalAnggaran: newTotal });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  removeBudgetItem: async (kegiatanId, itemId) => {
    const path = `kegiatan/${kegiatanId}/budget_items/${itemId}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', kegiatanId, 'budget_items', itemId));
      const nextItems = get().budgetItems.filter((b) => b.id !== itemId);
      set({ budgetItems: nextItems });
      const newTotal = nextItems.reduce((s, b) => s + b.qty * b.hargaSatuan, 0);
      await get().updateKegiatan(kegiatanId, { totalAnggaran: newTotal });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addRundownItem: async (kegiatanId, item) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `kegiatan/${kegiatanId}/rundown`;
    try {
      const payload = {
        waktuMulai: item.waktuMulai.slice(0, 20),
        waktuSelesai: item.waktuSelesai.slice(0, 20),
        sesi: item.sesi.slice(0, 180),
        penanggungJawab: (item.penanggungJawab || '').slice(0, 120),
        lokasi: (item.lokasi || '').slice(0, 120),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'kegiatan', kegiatanId, 'rundown'), payload);
      set((state) => ({
        rundown: [...state.rundown, { id: ref.id, ...payload }].sort((a, b) =>
          a.waktuMulai.localeCompare(b.waktuMulai)
        ),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  removeRundownItem: async (kegiatanId, itemId) => {
    const path = `kegiatan/${kegiatanId}/rundown/${itemId}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', kegiatanId, 'rundown', itemId));
      set((state) => ({
        rundown: state.rundown.filter((r) => r.id !== itemId),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addTimelineTask: async (kegiatanId, task) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `kegiatan/${kegiatanId}/timeline`;
    try {
      const payload = {
        judul: task.judul.slice(0, 180),
        deadline: task.deadline.slice(0, 30),
        picId: (task.picId || uid).slice(0, 128),
        picName: (task.picName || 'Panitia').slice(0, 120),
        status: task.status || 'pending',
        reminderOffsets: (task.reminderOffsets || [7, 3, 1, 0]).slice(0, 10),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'kegiatan', kegiatanId, 'timeline'), payload);
      set((state) => ({
        timeline: [...state.timeline, { id: ref.id, ...payload }].sort((a, b) =>
          a.deadline.localeCompare(b.deadline)
        ),
      }));

      // Automatically generate scheduled reminder entries for the task
      for (const offset of payload.reminderOffsets.slice(0, 4)) {
        await get().createReminder({
          kegiatanId,
          taskId: ref.id,
          title: `${payload.judul} (${offset === 0 ? 'Hari-H' : offset > 0 ? `H-${offset}` : `H+${Math.abs(offset)}`})`,
          targetDate: payload.deadline,
          offsetDays: offset,
          status: 'pending',
          channels: ['inApp', 'whatsapp', 'email'],
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateTimelineTask: async (kegiatanId, taskId, patch) => {
    const path = `kegiatan/${kegiatanId}/timeline/${taskId}`;
    try {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.judul !== undefined) payload.judul = patch.judul.slice(0, 180);
      if (patch.deadline !== undefined) payload.deadline = patch.deadline.slice(0, 30);
      if (patch.picName !== undefined) payload.picName = patch.picName.slice(0, 120);
      if (patch.status !== undefined) payload.status = patch.status;
      if (patch.reminderOffsets !== undefined)
        payload.reminderOffsets = patch.reminderOffsets.slice(0, 10);

      await updateDoc(doc(db, 'kegiatan', kegiatanId, 'timeline', taskId), payload);
      set((state) => ({
        timeline: state.timeline.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  removeTimelineTask: async (kegiatanId, taskId) => {
    const path = `kegiatan/${kegiatanId}/timeline/${taskId}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', kegiatanId, 'timeline', taskId));
      set((state) => ({
        timeline: state.timeline.filter((t) => t.id !== taskId),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addRealisasiItem: async (kegiatanId, item) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `kegiatan/${kegiatanId}/realisasi`;
    try {
      const payload = {
        namaItem: item.namaItem.slice(0, 160),
        anggaranRencana: Math.max(0, Number(item.anggaranRencana)),
        anggaranRealisasi: Math.max(0, Number(item.anggaranRealisasi)),
        catatan: (item.catatan || '').slice(0, 1000),
        fotoUrl: (item.fotoUrl || '').slice(0, 1000),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'kegiatan', kegiatanId, 'realisasi'), payload);
      set((state) => ({
        realisasi: [...state.realisasi, { id: ref.id, ...payload }],
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  removeRealisasiItem: async (kegiatanId, itemId) => {
    const path = `kegiatan/${kegiatanId}/realisasi/${itemId}`;
    try {
      await deleteDoc(doc(db, 'kegiatan', kegiatanId, 'realisasi', itemId));
      set((state) => ({
        realisasi: state.realisasi.filter((r) => r.id !== itemId),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  addEvaluasi: async (kegiatanId, item) => {
    const user = auth.currentUser;
    if (!user) return;
    const path = `kegiatan/${kegiatanId}/evaluasi`;
    try {
      const payload = {
        rating: Math.min(5, Math.max(1, Number(item.rating))),
        kelebihan: (item.kelebihan || '').slice(0, 2000),
        kendala: (item.kendala || '').slice(0, 2000),
        rekomendasi: item.rekomendasi.slice(0, 2000),
        reviewerId: user.uid,
        reviewerName: (item.reviewerName || user.displayName || 'Reviewer').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'kegiatan', kegiatanId, 'evaluasi'), payload);
      set((state) => ({
        evaluasi: [...state.evaluasi, { id: ref.id, ...payload }],
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  createReminder: async (item) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = 'reminders';
    try {
      const payload = {
        userId: uid,
        kegiatanId: (item.kegiatanId || '').slice(0, 128),
        taskId: (item.taskId || '').slice(0, 128),
        title: item.title.slice(0, 200),
        targetDate: item.targetDate.slice(0, 30),
        offsetDays: Number(item.offsetDays),
        status: item.status || 'pending',
        reminderSentFlags: item.reminderSentFlags || {},
        channels: (item.channels || ['inApp']).slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, path), payload);
      set((state) => ({
        reminders: [...state.reminders, { id: ref.id, ...payload }].sort((a, b) =>
          a.targetDate.localeCompare(b.targetDate)
        ),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  updateReminder: async (id, patch) => {
    const path = `reminders/${id}`;
    try {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.title !== undefined) payload.title = patch.title.slice(0, 200);
      if (patch.targetDate !== undefined) payload.targetDate = patch.targetDate.slice(0, 30);
      if (patch.offsetDays !== undefined) payload.offsetDays = Number(patch.offsetDays);
      if (patch.status !== undefined) payload.status = patch.status;
      if (patch.channels !== undefined) payload.channels = patch.channels.slice(0, 10);

      await updateDoc(doc(db, 'reminders', id), payload);
      set((state) => ({
        reminders: state.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  deleteReminder: async (id) => {
    const path = `reminders/${id}`;
    try {
      await deleteDoc(doc(db, 'reminders', id));
      set((state) => ({
        reminders: state.reminders.filter((r) => r.id !== id),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  createInAppNotification: async (payload) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = 'notifications';
    try {
      await addDoc(collection(db, path), {
        userId: uid,
        title: payload.title.slice(0, 160),
        body: payload.body.slice(0, 500),
        type: payload.type,
        read: false,
        link: (payload.link || '').slice(0, 200),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  appendChatMessage: async (role, content) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const path = `users/${uid}/chat_history`;
    try {
      const payload = {
        userId: uid,
        role,
        content: content.slice(0, 8000),
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'users', uid, 'chat_history'), payload);
      set((state) => ({
        chatHistory: [...state.chatHistory, { id: ref.id, ...payload }],
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  seedSampleData: async (userRole) => {
    const user = auth.currentUser;
    if (!user) return;
    const ui = useUIStore.getState();
    const today = new Date().toISOString().slice(0, 10);
    const bundles = buildSampleEvents(today);
    const isLeader = userRole === 'kepala_sekolah' || userRole === 'wakasek';

    let createdCount = 0;
    for (const bundle of bundles) {
      const id = await get().createKegiatan({
        ...bundle.kegiatan,
        status: 'Draft',
        ownerName: user.displayName || 'Pembina OSIS',
      });
      if (!id) continue;
      createdCount += 1;

      const targetStatus: KegiatanStatus =
        bundle.kegiatan.desiredStatus === 'Approved' && !isLeader
          ? 'Review'
          : bundle.kegiatan.desiredStatus;

      await get().updateKegiatan(id, { status: targetStatus });

      for (const [idx, p] of bundle.panitia.entries()) {
        await get().addPanitia(id, {
          uid: `sample_member_${idx}_${id.slice(0, 6)}`,
          ...p,
        });
      }
      for (const b of bundle.budgetItems) {
        await get().addBudgetItem(id, b);
      }
      for (const r of bundle.rundown) {
        await get().addRundownItem(id, r);
      }
      for (const t of bundle.timeline) {
        await addDoc(collection(db, 'kegiatan', id, 'timeline'), {
          ...t,
          picId: user.uid,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Seed 3 sample reminders
    const reminderSamples = [
      {
        title: 'Finalisasi Vendor Sound System & Tenda (H-7)',
        targetDate: addDaysToDateString(today, 7),
        offsetDays: 7,
      },
      {
        title: 'Rapat Koordinasi Panitia & Pembina OSIS (H-3)',
        targetDate: addDaysToDateString(today, 3),
        offsetDays: 3,
      },
      {
        title: 'Gladi Bersih & Pengecekan Rundown Acara (H-1)',
        targetDate: addDaysToDateString(today, 1),
        offsetDays: 1,
      },
    ];

    for (const rem of reminderSamples) {
      await get().createReminder({
        title: rem.title,
        targetDate: rem.targetDate,
        offsetDays: rem.offsetDays,
        status: 'pending',
        channels: ['inApp', 'whatsapp', 'email'],
      });
    }

    await get().createInAppNotification({
      title: 'Data Contoh SMA Dimuat',
      body: `${createdCount} kegiatan SMA dan 3 jadwal pengingat siap dicoba.`,
      type: 'system',
      link: '/proposal',
    });

    await get().loadKegiatan(userRole);
    await get().loadReminders();

    ui.addToast({
      title: 'Data contoh berhasil dimuat',
      description: `${createdCount} kegiatan SMA & 3 pengingat ditambahkan.`,
      variant: 'success',
    });
  },
}));
