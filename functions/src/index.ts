/**
 * jello-sales Cloud Functions
 */

// Export AI email generation
export { salesGenerateAiEmail } from './on-call/generateAiEmail.js';

// Export email tracking
export { salesTrackEmailOpen } from './on-request/trackEmailOpen.js';

