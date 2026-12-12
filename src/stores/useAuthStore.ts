import { create } from 'zustand';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  setWorkspaceAccessToken,
  testFirestoreConnection,
} from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPrefs,
  type UserProfile,
  type UserRole,
} from '../types';
import { useUIStore } from './useUIStore';

const BOOTSTRAP_ADMIN_EMAIL = 'robbethariyanto@gmail.com';

interface AuthState {
  firebaseUser: User | null;
  profile: UserProfile | null;
  directoryMembers: Array<{
    uid: string;
    displayName: string;
    photoURL?: string;
    role: UserRole;
    kelasAtauJabatan?: string;
  }>;
  authReady: boolean;
  loadingAuth: boolean;
  authError: string | null;
  previewRole: UserRole | null;
  initAuth: () => () => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  setPreviewRole: (role: UserRole | null) => void;
  updateOwnProfile: (payload: {
    displayName?: string;
    kelasAtauJabatan?: string;
    phone?: string;
    notificationPrefs?: NotificationPrefs;
  }) => Promise<void>;
  updateMemberRole: (targetUid: string, nextRole: UserRole) => Promise<void>;
  loadDirectory: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  firebaseUser: null,
  profile: null,
  directoryMembers: [],
  authReady: false,
  loadingAuth: false,
  authError: null,
  previewRole: null,

  initAuth: () => {
    void testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        set({
          firebaseUser: null,
          profile: null,
          authReady: true,
          loadingAuth: false,
          previewRole: null,
        });
        return;
      }

      set({ firebaseUser: user, loadingAuth: true, authError: null });

      const userPath = `users/${user.uid}`;
      const dirPath = `users_directory/${user.uid}`;

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        let resolvedProfile: UserProfile;

        if (!snap.exists()) {
          const isBootstrapAdmin =
            user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;
          const initialRole: UserRole = isBootstrapAdmin ? 'kepala_sekolah' : 'siswa_osis';

          const newProfileData = {
            uid: user.uid,
            email: user.email || `${user.uid}@sekolah.sch.id`,
            displayName: user.displayName || 'Pengguna EventCampus',
            photoURL: user.photoURL || '',
            role: initialRole,
            kelasAtauJabatan: isBootstrapAdmin ? 'Kepala Sekolah' : 'Anggota OSIS',
            phone: '',
            notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          try {
            await setDoc(userRef, newProfileData);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, userPath);
          }

          try {
            await setDoc(doc(db, 'users_directory', user.uid), {
              uid: user.uid,
              displayName: newProfileData.displayName,
              photoURL: newProfileData.photoURL,
              role: initialRole,
              kelasAtauJabatan: newProfileData.kelasAtauJabatan,
              schoolScope: 'sma',
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, dirPath);
          }

          resolvedProfile = {
            ...newProfileData,
          };
        } else {
          resolvedProfile = snap.data() as UserProfile;
        }

        set({
          profile: resolvedProfile,
          authReady: true,
          loadingAuth: false,
        });

        void get().loadDirectory();
      } catch (err) {
        console.error('Gagal menyinkronkan profil pengguna:', err);
        set({
          authReady: true,
          loadingAuth: false,
          authError: err instanceof Error ? err.message : 'Gagal memuat profil pengguna.',
        });
      }
    });

    return unsubscribe;
  },

  loginWithGoogle: async () => {
    set({ loadingAuth: true, authError: null });
    try {
      await signInWithPopup(auth, googleProvider);
      useUIStore.getState().addToast({
        title: 'Berhasil masuk',
        description: 'Selamat datang di EventCampus.',
        variant: 'success',
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.';
      set({ loadingAuth: false, authError: message });
      useUIStore.getState().addToast({
        title: 'Autentikasi gagal',
        description: 'Pastikan popup tidak diblokir browser Anda.',
        variant: 'error',
      });
    }
  },

  logout: async () => {
    try {
      await signOut(auth);
      setWorkspaceAccessToken(null);
      set({ firebaseUser: null, profile: null, previewRole: null, directoryMembers: [] });
      useUIStore.getState().addToast({
        title: 'Berhasil keluar',
        description: 'Sesi Anda telah ditutup.',
        variant: 'info',
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  setPreviewRole: (role) => set({ previewRole: role }),

  updateOwnProfile: async (payload) => {
    const { firebaseUser, profile } = get();
    if (!firebaseUser || !profile) return;

    const userPath = `users/${firebaseUser.uid}`;
    const dirPath = `users_directory/${firebaseUser.uid}`;
    const updates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    const dirUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (payload.displayName !== undefined) {
      updates.displayName = payload.displayName.trim().slice(0, 120);
      dirUpdates.displayName = updates.displayName;
    }
    if (payload.kelasAtauJabatan !== undefined) {
      updates.kelasAtauJabatan = payload.kelasAtauJabatan.trim().slice(0, 100);
      dirUpdates.kelasAtauJabatan = updates.kelasAtauJabatan;
    }
    if (payload.phone !== undefined) {
      updates.phone = payload.phone.trim().slice(0, 30);
    }
    if (payload.notificationPrefs !== undefined) {
      updates.notificationPrefs = payload.notificationPrefs;
    }

    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), updates);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }

    if (dirUpdates.displayName !== undefined || dirUpdates.kelasAtauJabatan !== undefined) {
      try {
        await updateDoc(doc(db, 'users_directory', firebaseUser.uid), dirUpdates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, dirPath);
      }
    }

    set({
      profile: {
        ...profile,
        ...(payload.displayName !== undefined ? { displayName: String(updates.displayName) } : {}),
        ...(payload.kelasAtauJabatan !== undefined
          ? { kelasAtauJabatan: String(updates.kelasAtauJabatan) }
          : {}),
        ...(payload.phone !== undefined ? { phone: String(updates.phone) } : {}),
        ...(payload.notificationPrefs !== undefined
          ? { notificationPrefs: payload.notificationPrefs }
          : {}),
      },
    });

    useUIStore.getState().addToast({
      title: 'Profil disimpan',
      description: 'Perubahan data akun Anda telah diperbarui.',
      variant: 'success',
    });
  },

  updateMemberRole: async (targetUid, nextRole) => {
    const userPath = `users/${targetUid}`;
    const dirPath = `users_directory/${targetUid}`;

    try {
      await updateDoc(doc(db, 'users', targetUid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }

    try {
      await updateDoc(doc(db, 'users_directory', targetUid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, dirPath);
    }

    const current = get().profile;
    if (current && current.uid === targetUid) {
      set({ profile: { ...current, role: nextRole } });
    }
    await get().loadDirectory();

    useUIStore.getState().addToast({
      title: 'Role diperbarui',
      description: 'Hak akses pengguna berhasil disimpan.',
      variant: 'success',
    });
  },

  loadDirectory: async () => {
    if (!auth.currentUser) return;
    const path = 'users_directory';
    try {
      const q = query(
        collection(db, path),
        where('schoolScope', '==', 'sma'),
        limit(50)
      );
      const snapshot = await getDocs(q);
      const members = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Anggota'),
          photoURL: data.photoURL ? String(data.photoURL) : undefined,
          role: (data.role as UserRole) || 'siswa_osis',
          kelasAtauJabatan: data.kelasAtauJabatan ? String(data.kelasAtauJabatan) : undefined,
        };
      });
      set({ directoryMembers: members });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
}));
