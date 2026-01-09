import { onRequest } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeApp, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin if not already initialized
if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

/**
 * Track email opens via a 1x1 pixel
 * This endpoint is called when the tracking pixel in an email is loaded
 */
export const salesTrackEmailOpen = onRequest(
  {
    region: 'us-central1',
    cors: true,
  },
  async (req, res) => {
    const trackingId = req.query.tid as string;

    if (!trackingId) {
      // Return transparent pixel even without tracking ID
      returnPixel(res);
      return;
    }

    try {
      // Find the outreach record by tracking ID
      const outreachRef = db.collection('sales_outreach');
      const snapshot = await outreachRef
        .where('trackingId', '==', trackingId)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        
        // Update with open tracking
        await doc.ref.update({
          openedAt: FieldValue.serverTimestamp(),
          openCount: FieldValue.increment(1),
          lastOpenedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp()
        });

        console.log('[trackEmailOpen] Tracked open for:', trackingId);
      } else {
        console.warn('[trackEmailOpen] No outreach found for:', trackingId);
      }
    } catch (error) {
      console.error('[trackEmailOpen] Error:', error);
      // Don't fail - still return the pixel
    }

    returnPixel(res);
  }
);

/**
 * Return a 1x1 transparent GIF pixel
 */
function returnPixel(res: any): void {
  // 1x1 transparent GIF
  const pixel = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    'base64'
  );

  res.set('Content-Type', 'image/gif');
  res.set('Content-Length', pixel.length.toString());
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.send(pixel);
}

