import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createPersistedState } from 'pinia-plugin-persistedstate';
import descope from '@descope/vue-sdk';

import App from './App.vue';
import router from './router';
import { initializeAuthListener, restoreAuthFromStorage } from '@/composables/useAuth';
import { useAuthSessionStore } from '@/store/authSession.store';

import './styles/main.css';

// Create app and pinia
const app = createApp(App);
const pinia = createPinia();
pinia.use(createPersistedState());

app.use(pinia);

// CRITICAL: Access store synchronously BEFORE adding router
// This triggers Pinia's persist plugin to hydrate from sessionStorage immediately
const authSessionStore = useAuthSessionStore();
console.debug('[main.ts] Store hydrated synchronously');

// NOW add router (store is already hydrated)
app.use(router);
app.use(descope, {
  projectId: import.meta.env.VITE_DESCOPE_PROJECT_ID || 'P2ujfS41NPXLTVb7bgvPyoA7683B',
  persistTokens: true,
});

// Initialize auth listener before mounting
initializeAuthListener();

/**
 * Mount the application
 */
function mountApp() {
  app.mount('#app');
  if (document.body) {
    document.body.dataset.appReady = 'true';
  }
}

// Restore Firebase Auth session from Pinia store if user was previously authenticated
if (authSessionStore.auth.uid && authSessionStore.auth.status === 'completed') {
  console.debug('[main.ts] Verifying Firebase Auth session from store', {
    uid: authSessionStore.auth.uid,
    email: authSessionStore.auth.email
  });
  
  restoreAuthFromStorage(authSessionStore.auth.uid)
    .then((result) => {
      if (!result.valid) {
        // The stored UID doesn't have a backing Firebase session
        console.warn('[main.ts] Clearing invalid auth state - no Firebase session found');
        authSessionStore.updateAuth({
          status: 'idle',
          uid: undefined,
          email: undefined,
          displayName: undefined,
          phoneNumber: undefined
        });
      } else {
        console.debug('[main.ts] Firebase Auth session verified successfully');
      }
    })
    .catch((error) => {
      // Handle any errors during auth restoration
      console.error('[main.ts] Error during auth restoration:', error);
      // Clear potentially corrupted auth state
      authSessionStore.updateAuth({
        status: 'idle',
        uid: undefined,
        email: undefined,
        displayName: undefined,
        phoneNumber: undefined
      });
    })
    .finally(() => {
      // Always mount the app, regardless of auth restoration result
      mountApp();
    });
} else {
  mountApp();
}
