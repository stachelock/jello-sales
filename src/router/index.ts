import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuth, initializeAuthListener } from '@/composables/useAuth';
import { redirectToAuth } from '@/services/authRedirect.service';
import { auth } from '@/firebase/auth';

// Lazy-loaded views
const PackView = () => import('@/views/PackView.vue');
const StatsView = () => import('@/views/StatsView.vue');
const ContactsView = () => import('@/views/ContactsView.vue');
const OrganizationsView = () => import('@/views/OrganizationsView.vue');
const TemplatesView = () => import('@/views/TemplatesView.vue');
const SettingsView = () => import('@/views/SettingsView.vue');
const MailView = () => import('@/views/MailView.vue');
const MailThreadView = () => import('@/views/MailThreadView.vue');
const AuthHandoffView = () => import('@/views/AuthHandoffView.vue');

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    redirect: '/pack'
  },
  {
    path: '/pack',
    name: 'pack',
    component: PackView,
    meta: { 
      requiresAuth: true,
      title: 'Daily Pack' 
    }
  },
  {
    path: '/stats',
    name: 'stats',
    component: StatsView,
    meta: { 
      requiresAuth: true,
      title: 'Stats & Leaderboard' 
    }
  },
  {
    path: '/contacts',
    name: 'contacts',
    component: ContactsView,
    meta: { 
      requiresAuth: true,
      title: 'Contacts' 
    }
  },
  {
    path: '/organizations',
    name: 'organizations',
    component: OrganizationsView,
    meta: { 
      requiresAuth: true,
      title: 'Organizations' 
    }
  },
  {
    path: '/mail',
    name: 'mail',
    component: MailView,
    meta: { 
      requiresAuth: true,
      title: 'Mail' 
    }
  },
  {
    path: '/mail/:threadId',
    name: 'mail-thread',
    component: MailThreadView,
    meta: { 
      requiresAuth: true,
      title: 'Conversation' 
    }
  },
  {
    path: '/templates',
    name: 'templates',
    component: TemplatesView,
    meta: { 
      requiresAuth: true,
      title: 'Email Templates' 
    }
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { 
      requiresAuth: true,
      title: 'Settings' 
    }
  },
  {
    path: '/handoff',
    name: 'handoff',
    component: AuthHandoffView,
    meta: { 
      requiresAuth: false,
      title: 'Authenticating...'
    }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/pack'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  }
});

/**
 * Check if the current navigation has handoff params that indicate
 * a cross-app authentication handoff is in progress.
 */
function hasHandoffParams(query: Record<string, any>): boolean {
  const handoffId = query.handoffId || query.handoff;
  const state = query.state;
  return Boolean(handoffId && state);
}

/**
 * Wait for auth state to be determined with a timeout
 */
async function waitForAuthState(timeoutMs = 3000): Promise<boolean> {
  // Initialize auth listener if not already done
  initializeAuthListener();
  
  const { isAuthenticated, isLoading } = useAuth();
  
  // If already determined, return immediately
  if (!isLoading.value) {
    return isAuthenticated.value;
  }
  
  // Check if Firebase already has a user
  if (auth.currentUser) {
    return true;
  }
  
  return new Promise<boolean>((resolve) => {
    const startTime = Date.now();
    
    const checkAuth = () => {
      // Check if auth state is determined
      if (!isLoading.value) {
        resolve(isAuthenticated.value);
        return;
      }
      
      // Check if Firebase already has a user (session restored)
      if (auth.currentUser) {
        resolve(true);
        return;
      }
      
      // Check timeout
      if (Date.now() - startTime >= timeoutMs) {
        console.debug('[Router] Auth wait timeout, proceeding with current state');
        resolve(isAuthenticated.value);
        return;
      }
      
      // Keep checking
      setTimeout(checkAuth, 50);
    };
    
    checkAuth();
  });
}

// Navigation guard
router.beforeEach(async (to, from, next) => {
  // Update document title
  const baseTitle = 'Shirly • Sales';
  document.title = to.meta.title 
    ? `${to.meta.title} | ${baseTitle}`
    : baseTitle;

  // If we have handoff params, let the handoff route handle auth
  // This prevents infinite redirects during the auth handoff process
  if (hasHandoffParams(to.query)) {
    // If not already going to /handoff, redirect there with the params
    if (to.path !== '/handoff') {
      next({
        path: '/handoff',
        query: {
          ...to.query,
          returnPath: to.fullPath.split('?')[0] // Strip existing query params for return
        }
      });
      return;
    }
    next();
    return;
  }

  // Check if route requires authentication
  if (to.meta.requiresAuth) {
    const isAuthenticated = await waitForAuthState();

    if (!isAuthenticated) {
      console.debug('[Router] Not authenticated, redirecting to auth', {
        target: to.fullPath
      });
      
      // Store the intended destination and redirect to auth
      redirectToAuth({
        returnPath: to.fullPath,
        mode: 'signin'
      });
      return; // Don't call next(), we're redirecting externally
    }
    
    console.debug('[Router] Authenticated, proceeding to', to.path);
  }

  next();
});

export default router;
