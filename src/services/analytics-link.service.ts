/**
 * Analytics Link Service
 * Creates traceable UTM-tagged links for sales outreach
 */

import { useAppOrigins } from '@/composables/useAppOrigins';

export interface TrackingLinkParams {
  baseUrl?: string;
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
  trackingId: string;
  salesRepId?: string;
}

export interface TrackingLink {
  url: string;
  trackingId: string;
  utmParams: Record<string, string>;
}

/**
 * Generate a tracking ID for an outreach
 */
export function generateTrackingId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `sales_${timestamp}_${random}`;
}

/**
 * Create a trackable link with UTM parameters
 */
export function createTrackingLink(params: TrackingLinkParams): TrackingLink {
  const { origins } = useAppOrigins();
  
  // Default to landing page
  const baseUrl = params.baseUrl || origins.value.landing;
  
  // Build UTM parameters
  const utmParams: Record<string, string> = {
    utm_source: params.source || 'sales_outreach',
    utm_medium: params.medium || 'email',
    utm_campaign: params.campaign || 'prospecting',
    tracking_id: params.trackingId
  };
  
  if (params.content) {
    utmParams.utm_content = params.content;
  }
  
  if (params.term) {
    utmParams.utm_term = params.term;
  }
  
  if (params.salesRepId) {
    utmParams.sales_rep = params.salesRepId;
  }
  
  // Build URL with parameters
  const url = new URL(baseUrl);
  for (const [key, value] of Object.entries(utmParams)) {
    url.searchParams.set(key, value);
  }
  
  return {
    url: url.toString(),
    trackingId: params.trackingId,
    utmParams
  };
}

/**
 * Create a short link for email footer (redirect through tracking)
 */
export function createFooterLink(trackingId: string, salesRepId: string): string {
  const { origins } = useAppOrigins();
  
  return createTrackingLink({
    baseUrl: origins.value.landing,
    trackingId,
    salesRepId,
    campaign: 'email_footer',
    content: 'learn_more'
  }).url;
}

/**
 * Create a demo request link
 */
export function createDemoRequestLink(trackingId: string, salesRepId: string): string {
  const { origins } = useAppOrigins();
  
  const link = createTrackingLink({
    baseUrl: `${origins.value.landing}/demo`,
    trackingId,
    salesRepId,
    campaign: 'sales_demo',
    content: 'schedule_demo'
  });
  
  return link.url;
}

/**
 * Embed tracking pixel for email opens (if supported)
 */
export function createTrackingPixelUrl(trackingId: string): string {
  // This would point to a cloud function that logs the open
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  return `https://us-central1-${projectId}.cloudfunctions.net/salesTrackEmailOpen?tid=${trackingId}`;
}

/**
 * Parse tracking parameters from URL
 */
export function parseTrackingParams(url: string): Record<string, string> | null {
  try {
    const urlObj = new URL(url);
    const params: Record<string, string> = {};
    
    const trackingKeys = [
      'utm_source',
      'utm_medium', 
      'utm_campaign',
      'utm_content',
      'utm_term',
      'tracking_id',
      'sales_rep'
    ];
    
    for (const key of trackingKeys) {
      const value = urlObj.searchParams.get(key);
      if (value) {
        params[key] = value;
      }
    }
    
    return Object.keys(params).length > 0 ? params : null;
  } catch {
    return null;
  }
}

