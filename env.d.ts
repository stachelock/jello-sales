/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string;
  readonly VITE_FIREBASE_DB_URL?: string;
  readonly VITE_JELLO_APP_URL?: string;
  readonly VITE_AUTH_APP_URL?: string;
  readonly VITE_SALES_APP_URL?: string;
  readonly VITE_LANDING_APP_URL?: string;
  readonly VITE_USE_FUNCTIONS_EMULATOR?: string;
  readonly VITE_DEV_PORT?: string;
  readonly VITE_ALGOLIA_SEARCH_APP_ID?: string;
  readonly VITE_ALGOLIA_SEARCH_API_KEY?: string;
  readonly VITE_ALGOLIA_INDEX_PREFIX?: string;
  readonly VITE_DESCOPE_PROJECT_ID?: string;
  readonly VITE_OPENAI_API_KEY?: string;
  readonly DEV?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, any>;
  export default component;
}

