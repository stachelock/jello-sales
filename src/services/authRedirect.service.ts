import { useAppOrigins } from '@/composables/useAppOrigins';

export interface AuthContext {
  returnPath?: string;
  mode?: 'signin' | 'signup';
}

/**
 * Store auth context for post-auth redirect
 */
export function storeAuthContext(context: AuthContext): void {
  sessionStorage.setItem('auth_context', JSON.stringify(context));
}

/**
 * Get stored auth context
 */
export function getAuthContext(): AuthContext | null {
  const stored = sessionStorage.getItem('auth_context');
  if (!stored) return null;
  
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

/**
 * Clear stored auth context
 */
export function clearAuthContext(): void {
  sessionStorage.removeItem('auth_context');
}

/**
 * Redirect to auth app
 */
export function redirectToAuth(options: {
  returnPath?: string;
  mode?: 'signin' | 'signup';
  redirectUrl?: string;
}): void {
  const { origins } = useAppOrigins();
  
  // Store context for post-auth
  if (options.returnPath) {
    storeAuthContext({
      returnPath: options.returnPath,
      mode: options.mode
    });
  }
  
  // Build auth URL
  const authUrl = new URL(origins.value.auth);
  
  if (options.mode) {
    authUrl.searchParams.set('mode', options.mode);
  }
  
  if (options.redirectUrl) {
    authUrl.searchParams.set('redirectUrl', options.redirectUrl);
  } else {
    // Default redirect back to sales app
    const salesUrl = new URL(origins.value.sales);
    salesUrl.pathname = '/handoff';
    if (options.returnPath) {
      salesUrl.searchParams.set('returnPath', options.returnPath);
    }
    authUrl.searchParams.set('redirectUrl', salesUrl.toString());
  }
  
  window.location.href = authUrl.toString();
}

