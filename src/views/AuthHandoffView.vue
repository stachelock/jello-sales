<template>
  <div class="flex min-h-screen flex-col justify-center bg-jello-50 py-12 sm:px-6 lg:px-8">
    <div class="sm:mx-auto sm:w-full sm:max-w-md">
      <div class="mx-auto w-full max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-black/5">
        <header class="space-y-2 text-center">
          <p class="text-sm uppercase tracking-wide text-jello-600">Secure handoff</p>
          <h1 class="text-2xl font-bold tracking-tight text-gray-900">Connecting your session</h1>
          <p class="text-sm text-gray-500">{{ statusMessage }}</p>
        </header>

        <div v-if="status === 'loading'" class="mt-8 flex justify-center py-6">
          <UiLoading theme="primary" size="lg" />
        </div>

        <div v-else-if="status === 'success'" class="mt-8 py-6 text-center text-sm text-gray-600">
          <p>Authentication complete. Redirecting you...</p>
        </div>

        <div v-else class="mt-8 flex flex-col items-center space-y-6">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 ring-8 ring-red-50">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-6 w-6 text-red-600">
              <path fill-rule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clip-rule="evenodd" />
            </svg>
          </div>

          <p class="text-center text-sm text-gray-600">{{ errorMessage }}</p>
          
          <UiButton 
            label="Return to login" 
            theme="primary" 
            class="w-full"
            @button-click="navigateToAuth"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebase/auth';
import { redeemCrossAppHandoff } from '@/services/crossAppHandoff.service';
import type { RedeemCrossAppHandoffResult } from '@/services/crossAppHandoff.service';
import { clearAuthContext, redirectToAuth } from '@/services/authRedirect.service';
import { useSalesUserStore } from '@/store/salesUser.store';
import UiLoading from '@/components/ui/UiLoading.vue';
import UiButton from '@/components/ui/UiButton.vue';

type ViewStatus = 'loading' | 'error' | 'success';

const route = useRoute();
const router = useRouter();
const salesUserStore = useSalesUserStore();

const status = ref<ViewStatus>('loading');
const statusMessage = ref('Verifying your secure session…');
const errorMessage = ref('We were unable to validate the hand-off request.');
const isRedeeming = ref(false);
const hasRedeemedSuccessfully = ref(false);
const HANDOFF_ATTEMPT_STORAGE_PREFIX = 'cross_app_handoff_attempt:';
const handoffAttemptMemory = new Map<string, string>();
const NO_HANDOFF_REDIRECT_KEY = 'no_handoff_redirect_timestamp';
const REDIRECT_LOOP_THRESHOLD_MS = 10000; // 10 seconds - if redirected twice within this window, it's a loop

onMounted(() => {
  void handleAuth();
});

function getQueryParam(key: string): string | null {
  const value = route.query[key];
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return typeof value === 'string' ? value : null;
}

/**
 * Check if we're in a redirect loop (no handoff params received multiple times quickly)
 * This happens when jello-auth fails to mint a handoff and falls through to direct redirect
 */
function isRedirectLoop(): boolean {
  try {
    const lastRedirectStr = sessionStorage.getItem(NO_HANDOFF_REDIRECT_KEY);
    if (!lastRedirectStr) {
      return false;
    }
    const lastRedirectTime = parseInt(lastRedirectStr, 10);
    if (isNaN(lastRedirectTime)) {
      return false;
    }
    const timeSinceLastRedirect = Date.now() - lastRedirectTime;
    return timeSinceLastRedirect < REDIRECT_LOOP_THRESHOLD_MS;
  } catch {
    return false;
  }
}

/**
 * Record that we're about to redirect without handoff params
 */
function recordNoHandoffRedirect(): void {
  try {
    sessionStorage.setItem(NO_HANDOFF_REDIRECT_KEY, Date.now().toString());
  } catch {
    // Ignore storage errors
  }
}

/**
 * Clear the redirect loop detection marker
 */
function clearNoHandoffRedirect(): void {
  try {
    sessionStorage.removeItem(NO_HANDOFF_REDIRECT_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Main auth handler - decides whether to redeem handoff or check existing session
 */
async function handleAuth() {
  const handoffId = getQueryParam('handoff') ?? getQueryParam('handoffId');
  const state = getQueryParam('state');
  const returnPath = getQueryParam('returnPath') || '/pack';

  // If we have handoff params, redeem them
  if (handoffId && state) {
    // Clear any loop detection since we got valid handoff params
    clearNoHandoffRedirect();
    await redeem();
    return;
  }

  // No handoff params - check if we're in a redirect loop
  if (isRedirectLoop()) {
    console.error('[AuthHandoffView] Redirect loop detected - stopping to prevent infinite redirects');
    status.value = 'error';
    errorMessage.value = 'Authentication handoff failed. The secure session could not be established. This may be due to a temporary connection issue. Please try again.';
    return;
  }

  // No handoff params - check if user already has a valid session
  statusMessage.value = 'Checking existing session…';
  
  // Check if user is already authenticated
  const currentUser = auth.currentUser;
  if (currentUser) {
    console.debug('[AuthHandoffView] User already authenticated:', currentUser.uid);
    clearNoHandoffRedirect();
    await handleExistingSession(returnPath);
    return;
  }

  // Wait a bit for Firebase to restore session from persistence
  const user = await waitForAuthState(3000);
  
  if (user) {
    console.debug('[AuthHandoffView] Session restored:', user.uid);
    clearNoHandoffRedirect();
    await handleExistingSession(returnPath);
    return;
  }

  // No handoff params and no existing session - redirect to auth
  // Record this redirect so we can detect loops
  console.debug('[AuthHandoffView] No handoff params and no session, redirecting to auth');
  recordNoHandoffRedirect();
  redirectToAuth({
    returnPath,
    mode: 'signin'
  });
}

/**
 * Wait for Firebase auth state to settle
 */
function waitForAuthState(timeoutMs: number): Promise<typeof auth.currentUser> {
  return new Promise((resolve) => {
    // Check immediately
    if (auth.currentUser) {
      resolve(auth.currentUser);
      return;
    }

    let resolved = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (resolved) return;
      
      if (user) {
        resolved = true;
        clearTimeout(timeoutId);
        unsubscribe();
        resolve(user);
      }
    });

    timeoutId = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        unsubscribe();
        resolve(null);
      }
    }, timeoutMs);
  });
}

/**
 * Handle the case where user already has a valid session
 */
async function handleExistingSession(returnPath: string) {
  try {
    statusMessage.value = 'Loading your profile…';
    await salesUserStore.loadSalesUser();
    await salesUserStore.updateStreak();
    
    statusMessage.value = 'Redirecting…';
    status.value = 'success';
    
    setTimeout(() => {
      router.replace(returnPath);
    }, 300);
  } catch (error) {
    console.error('[AuthHandoffView] Error loading user profile:', error);
    // Still redirect, the protected route will handle profile loading
    router.replace(returnPath);
  }
}

function navigateToAuth() {
  const returnPath = getQueryParam('returnPath') || '/pack';

  redirectToAuth({
    mode: 'signin',
    returnPath
  });
}

function getAttemptStorageKey(handoffId: string): string {
  return `${HANDOFF_ATTEMPT_STORAGE_PREFIX}${handoffId}`;
}

function readAttemptId(handoffId: string): string | null {
  const key = getAttemptStorageKey(handoffId);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Ignore sessionStorage access errors.
  }
  return handoffAttemptMemory.get(key) ?? null;
}

function persistAttemptId(handoffId: string, attemptId: string): void {
  const key = getAttemptStorageKey(handoffId);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, attemptId);
      return;
    }
  } catch {
    // Fall back to in-memory cache.
  }
  handoffAttemptMemory.set(key, attemptId);
}

function clearAttemptId(handoffId: string): void {
  const key = getAttemptStorageKey(handoffId);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore removal errors.
  }
  handoffAttemptMemory.delete(key);
}

function generateAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function resolveAttemptId(handoffId: string): string {
  const existing = readAttemptId(handoffId);
  if (existing) {
    return existing;
  }
  const attemptId = generateAttemptId();
  persistAttemptId(handoffId, attemptId);
  return attemptId;
}

async function redeem() {
  if (hasRedeemedSuccessfully.value) {
    console.debug('[AuthHandoffView] Handoff already redeemed. Ignoring duplicate attempt.');
    return;
  }

  if (isRedeeming.value) {
    console.warn('[AuthHandoffView] Duplicate redeem attempt suppressed while request is in-flight.');
    return;
  }

  const handoffId = getQueryParam('handoff') ?? getQueryParam('handoffId');
  const state = getQueryParam('state');
  const returnPath = getQueryParam('returnPath') || '/pack';

  if (!handoffId || !state) {
    status.value = 'error';
    errorMessage.value = 'Missing hand-off parameters. Please sign in again.';
    return;
  }

  const attemptId = resolveAttemptId(handoffId);
  isRedeeming.value = true;

  try {
    statusMessage.value = 'Connecting your session…';
    const result = await redeemCrossAppHandoff({ handoffId, state, attemptId });
    statusMessage.value = 'Signing you in…';
    
    await signInWithCustomToken(auth, result.customToken);
    
    // Normalize and persist Descope session tokens
    const normalizedSessionToken = resolveTokenField(result, [
      'sessionToken',
      'session_token',
      'descopeSessionToken',
      'descope_session_token',
      'sessionJwt',
      'session_jwt'
    ]);
    const normalizedRefreshToken = resolveTokenField(result, [
      'refreshToken',
      'refresh_token',
      'descopeRefreshToken',
      'descope_refresh_token',
      'refreshJwt',
      'refresh_jwt'
    ]);
    
    console.debug('[AuthHandoffView] Redeem result tokens', {
      hasSessionToken: Boolean(normalizedSessionToken),
      hasRefreshToken: Boolean(normalizedRefreshToken),
    });
    
    await hydrateDescopeSession(normalizedSessionToken, normalizedRefreshToken);
    
    clearAuthContext();

    // Load sales user profile and update streak
    statusMessage.value = 'Loading your profile…';
    await salesUserStore.loadSalesUser();
    await salesUserStore.updateStreak();
    
    statusMessage.value = 'Redirecting…';
    status.value = 'success';
    hasRedeemedSuccessfully.value = true;
    
    setTimeout(() => {
      router.replace(returnPath);
    }, 500);
  } catch (error: unknown) {
    console.error('[AuthHandoffView] Unable to redeem cross-app handoff.', error);
    status.value = 'error';
    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Something went wrong while verifying your secure hand-off.';
  } finally {
    isRedeeming.value = false;
    if (handoffId) {
      clearAttemptId(handoffId);
    }
  }
}

function resolveTokenField(result: RedeemCrossAppHandoffResult, candidateKeys: string[]): string | null {
  const raw = result as Record<string, unknown>;

  for (const key of candidateKeys) {
    const value = raw[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }

  return null;
}

async function hydrateDescopeSession(sessionToken?: string | null, refreshToken?: string | null) {
  const normalizedSessionToken = sessionToken ?? null;
  const normalizedRefreshToken = refreshToken ?? null;

  if (!normalizedSessionToken && !normalizedRefreshToken) {
    return;
  }

  try {
    if (normalizedSessionToken) {
      localStorage.setItem('descope_session', normalizedSessionToken);
      localStorage.setItem('didToken', normalizedSessionToken);
    }

    if (normalizedRefreshToken) {
      localStorage.setItem('descope_refresh_token', normalizedRefreshToken);
    }
  } catch (error) {
    console.warn('[AuthHandoffView] Unable to hydrate Descope session from handoff result:', error);
  }
}
</script>
