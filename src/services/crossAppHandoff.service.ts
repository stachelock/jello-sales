import { createRequestFunction } from '@/firebase/functions';

export interface MintCrossAppHandoffPayload {
  idToken: string;
  targetProjectId?: string | null;
  targetPath: string;
  targetOrigin: string;
  sessionToken?: string | null;
  refreshToken?: string | null;
}

export interface MintCrossAppHandoffResult {
  handoffId: string;
  state: string;
  expiresAt: string;
  redirectUrl?: string;
  targetPath: string;
  targetProjectId?: string | null;
}

interface MintCrossAppHandoffResponse {
  success: boolean;
  data?: MintCrossAppHandoffResult;
  error?: string;
}

export interface RedeemCrossAppHandoffPayload {
  handoffId: string;
  state: string;
  attemptId: string;
}

export interface RedeemCrossAppHandoffResult {
  customToken: string;
  uid: string;
  targetPath: string;
  targetProjectId?: string | null;
  targetOrigin?: string | null;
  sessionToken?: string | null;
  refreshToken?: string | null;
  [key: string]: unknown;
}

interface RedeemCrossAppHandoffResponse {
  success: boolean;
  data?: RedeemCrossAppHandoffResult;
  error?: string;
}

const MINT_FUNCTION_NAME = 'authenticateOnRequestMintCrossAppHandoff';
const REDEEM_FUNCTION_NAME = 'authenticateOnRequestRedeemCrossAppHandoff';
const pendingRedemptions = new Map<string, Promise<RedeemCrossAppHandoffResult>>();

export async function mintCrossAppHandoff(
  payload: MintCrossAppHandoffPayload
): Promise<MintCrossAppHandoffResult> {
  const requestFunction = createRequestFunction(MINT_FUNCTION_NAME);
  const payloadWithTokens: MintCrossAppHandoffPayload = { ...payload };

  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    const storedSession = localStorage.getItem('descope_session')?.trim();
    const storedRefresh = localStorage.getItem('descope_refresh_token')?.trim();

    if (!payloadWithTokens.sessionToken && storedSession) {
      payloadWithTokens.sessionToken = storedSession;
    }

    if (!payloadWithTokens.refreshToken && storedRefresh) {
      payloadWithTokens.refreshToken = storedRefresh;
    }
  }

  const response = (await requestFunction(payloadWithTokens)) as MintCrossAppHandoffResponse;

  if (!response) {
    throw new Error('No response from authentication service.');
  }

  if (!response.success || !response.data) {
    throw new Error(response.error || 'Failed to mint cross-app handoff.');
  }

  return response.data;
}

export async function redeemCrossAppHandoff(
  payload: RedeemCrossAppHandoffPayload
): Promise<RedeemCrossAppHandoffResult> {
  const sanitizedAttemptId = payload.attemptId?.trim() ?? '';
  if (!sanitizedAttemptId) {
    throw new Error('Missing attemptId for cross-app handoff redemption.');
  }

  const key = `${payload.handoffId}_${sanitizedAttemptId}`;

  if (pendingRedemptions.has(key)) {
    console.debug(`[crossAppHandoff] Deduplicating request for ${key}`);
    return pendingRedemptions.get(key)!;
  }

  const redemptionPromise = (async () => {
    const requestFunction = createRequestFunction(REDEEM_FUNCTION_NAME, {
      headers: {
        'X-Handoff-Attempt': sanitizedAttemptId,
      },
    });

    const response = (await requestFunction({
      ...payload,
      attemptId: sanitizedAttemptId,
    })) as RedeemCrossAppHandoffResponse;

    if (!response) {
      throw new Error('No response from authentication service.');
    }

    if (!response.success || !response.data) {
      throw new Error(response.error || 'Cross-app handoff could not be redeemed.');
    }

    return response.data;
  })();

  // If the request fails, remove it from the cache so it can be retried (if appropriate).
  // If it succeeds, keep it so subsequent calls (e.g. double mount) get the same result
  // instead of triggering "Already processed".
  const monitoredPromise = redemptionPromise.catch((error) => {
    pendingRedemptions.delete(key);
    throw error;
  });

  pendingRedemptions.set(key, monitoredPromise);

  return monitoredPromise;
}

