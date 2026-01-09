import { computed } from 'vue';

export interface AppOrigins {
  jello: string;
  auth: string;
  sales: string;
  landing: string;
  organizations: string;
}

/**
 * Get app origins based on environment
 */
function getAppOrigins(): AppOrigins {
  const isDev = import.meta.env.DEV;
  
  if (isDev) {
    return {
      jello: import.meta.env.VITE_JELLO_APP_URL || 'http://localhost:5173',
      auth: import.meta.env.VITE_AUTH_APP_URL || 'http://localhost:4176',
      sales: import.meta.env.VITE_SALES_APP_URL || 'http://localhost:4186',
      landing: import.meta.env.VITE_LANDING_APP_URL || 'http://localhost:5174',
      organizations: import.meta.env.VITE_ORGANIZATIONS_APP_URL || 'http://localhost:4185',
    };
  }

  return {
    jello: import.meta.env.VITE_JELLO_APP_URL || 'https://app.shir.ly',
    auth: import.meta.env.VITE_AUTH_APP_URL || 'https://auth.shir.ly',
    sales: import.meta.env.VITE_SALES_APP_URL || 'https://sales.shir.ly',
    landing: import.meta.env.VITE_LANDING_APP_URL || 'https://www.shir.ly',
    organizations: import.meta.env.VITE_ORGANIZATIONS_APP_URL || 'https://organizations.shir.ly',
  };
}

/**
 * Composable for accessing app origins
 */
export function useAppOrigins() {
  const origins = computed(() => getAppOrigins());

  return {
    origins,
  };
}

