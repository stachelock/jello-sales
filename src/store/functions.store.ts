import { defineStore } from 'pinia';
import { httpsCallable, type HttpsCallableResult } from 'firebase/functions';
import { functions } from '@/firebase/functions';

interface CallFunctionParams<T = any> {
  function_name: string;
  function_payload?: T;
}

export const useFunctionsStore = defineStore('functions', () => {
  /**
   * Call a Firebase Cloud Function
   */
  async function callFunction<R = any, T = any>(
    params: CallFunctionParams<T>
  ): Promise<R | null> {
    try {
      console.debug('[FunctionsStore] Calling function:', params.function_name);
      
      const callable = httpsCallable<T, R>(functions, params.function_name);
      const result: HttpsCallableResult<R> = await callable(params.function_payload as T);
      
      console.debug('[FunctionsStore] Function result:', params.function_name);
      return result.data;
    } catch (error: any) {
      console.error('[FunctionsStore] Function error:', params.function_name, error);
      throw error;
    }
  }

  /**
   * Call a Firebase onRequest function (HTTP endpoint)
   */
  async function callOnRequest<R = any, T = any>(
    functionName: string,
    payload?: T
  ): Promise<R> {
    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
    const baseUrl = import.meta.env.VITE_USE_FUNCTIONS_EMULATOR === 'true'
      ? `http://localhost:5001/${projectId}/us-central1`
      : `https://us-central1-${projectId}.cloudfunctions.net`;

    const url = `${baseUrl}/${functionName}`;

    try {
      console.debug('[FunctionsStore] Calling onRequest:', functionName);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: payload ? JSON.stringify(payload) : undefined
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.debug('[FunctionsStore] onRequest result:', functionName);
      return data as R;
    } catch (error: any) {
      console.error('[FunctionsStore] onRequest error:', functionName, error);
      throw error;
    }
  }

  return {
    callFunction,
    callOnRequest
  };
});

