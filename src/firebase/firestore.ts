import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import app from './app';

export const db = getFirestore(app);

// Connect to emulator if configured
if (import.meta.env.VITE_USE_FUNCTIONS_EMULATOR === 'true') {
  try {
    connectFirestoreEmulator(db, 'localhost', 8080);
    console.debug('[Firestore] Connected to emulator');
  } catch (e) {
    // Already connected
  }
}

