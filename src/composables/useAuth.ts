import { ref, computed } from 'vue';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { auth } from '@/firebase/auth';
import { useAuthSessionStore } from '@/store/authSession.store';

// Global auth state
const currentUser = ref<User | null>(null);
const authLoading = ref(true);
let unsubscribe: (() => void) | null = null;

/**
 * Initialize auth state listener (call once at app startup)
 */
export function initializeAuthListener() {
  if (unsubscribe) {
    return; // Already initialized
  }

  const authSessionStore = useAuthSessionStore();

  unsubscribe = onAuthStateChanged(auth, user => {
    currentUser.value = user;
    authLoading.value = false;
    console.debug('[useAuth] Auth state changed', {
      isAuthenticated: user !== null,
      uid: user?.uid
    });
    syncAuthSessionStoreWithFirebase(authSessionStore, user);
  });
}

function syncAuthSessionStoreWithFirebase(
  authSessionStore: ReturnType<typeof useAuthSessionStore>,
  user: User | null
) {
  if (user) {
    const existingAuth = authSessionStore.auth;
    authSessionStore.updateAuth({
      status: 'completed',
      uid: user.uid,
      email: user.email ?? existingAuth.email,
      displayName: user.displayName ?? existingAuth.displayName,
      phoneNumber: user.phoneNumber ?? existingAuth.phoneNumber
    });
    return;
  }

  if (authSessionStore.auth.uid || authSessionStore.auth.status !== 'idle') {
    authSessionStore.updateAuth({
      status: 'idle',
      uid: undefined,
      email: undefined,
      displayName: undefined,
      phoneNumber: undefined
    });
  }
}

/**
 * Restore Firebase Auth session from stored UID
 * Verifies that the Pinia stored UID has a backing Firebase session
 */
export async function restoreAuthFromStorage(
  uid: string,
  timeoutMs = 5000
): Promise<{ valid: boolean; actualUid?: string }> {
  const immediate = auth.currentUser;
  if (immediate && immediate.uid === uid) {
    console.debug('[useAuth] Firebase Auth already has stored session', {
      uid: immediate.uid,
      email: immediate.email
    });
    return { valid: true, actualUid: immediate.uid };
  }

  return new Promise(resolve => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let unsubscribeCheck: (() => void) | null = null;
    let resolved = false;

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (unsubscribeCheck) unsubscribeCheck();
    };

    const resolveOnce = (result: { valid: boolean; actualUid?: string }) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve(result);
    };

    unsubscribeCheck = onAuthStateChanged(auth, user => {
      if (!user) {
        return;
      }

      if (user.uid === uid) {
        console.debug('[useAuth] Firebase Auth session restored', {
          uid: user.uid,
          email: user.email
        });
      } else {
        console.warn('[useAuth] Different Firebase user restored than stored', {
          expected: uid,
          actual: user.uid
        });
      }

      resolveOnce({ valid: true, actualUid: user.uid });
    });

    timeoutId = setTimeout(() => {
      console.warn('[useAuth] Auth restoration timeout - no Firebase session detected', {
        storedUid: uid,
        timeoutMs
      });
      resolveOnce({ valid: false });
    }, timeoutMs);
  });
}

/**
 * Sign out the current user
 */
async function signOut(): Promise<void> {
  try {
    await firebaseSignOut(auth);
    currentUser.value = null;
    // Clear any stored Descope tokens
    localStorage.removeItem('descope_session');
    localStorage.removeItem('descope_refresh_token');
    localStorage.removeItem('descope_user_id');
    console.debug('[useAuth] User signed out');
  } catch (error) {
    console.error('[useAuth] Sign out error:', error);
    throw error;
  }
}

/**
 * Composable to access current auth user and loading state
 */
export function useAuth() {
  if (unsubscribe === null) {
    initializeAuthListener();
  }

  const isAuthenticated = computed(() => currentUser.value !== null);
  const user = computed(() => currentUser.value);
  const isLoading = computed(() => authLoading.value);

  return {
    currentUser: user,
    user,
    isAuthenticated,
    isLoading,
    authLoading,
    signOut,
  };
}

/**
 * Clean up the listener (call when app is destroyed)
 */
export function cleanupAuthListener() {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}

