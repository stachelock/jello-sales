import { getAuth, connectAuthEmulator } from 'firebase/auth';
import app from './app';

export const auth = getAuth(app);

// Connect to emulator if configured
if (import.meta.env.VITE_USE_FUNCTIONS_EMULATOR === 'true') {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    console.debug('[Firebase Auth] Connected to emulator');
  } catch (e) {
    // Already connected
  }
}

