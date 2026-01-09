import { defineStore } from 'pinia';

export interface AuthState {
  status: 'idle' | 'pending' | 'completed';
  uid?: string;
  email?: string;
  displayName?: string;
  phoneNumber?: string;
}

export interface RedirectState {
  redirectUrl?: string | null;
  mode?: 'signin' | 'signup';
}

export interface AuthSessionState {
  auth: AuthState;
  redirect: RedirectState;
}

const defaultState = (): AuthSessionState => ({
  auth: {
    status: 'idle',
    email: undefined,
    displayName: undefined,
    phoneNumber: undefined
  },
  redirect: {
    redirectUrl: null,
    mode: undefined
  }
});

export const useAuthSessionStore = defineStore('authSession', {
  state: defaultState,
  
  actions: {
    updateAuth(payload: Partial<AuthState>): void {
      this.auth = { ...this.auth, ...payload };
      if (payload.status === 'completed') {
        sessionStorage.setItem('firebase_user_id', this.auth.uid || '');
      }
    },
    
    updateRedirect(payload: Partial<RedirectState>): void {
      this.redirect = { ...this.redirect, ...payload };
    },
    
    reset(): void {
      Object.assign(this, defaultState());
    }
  },
  
  persist: {
    storage: sessionStorage,
    paths: ['auth', 'redirect']
  }
});

