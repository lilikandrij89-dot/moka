import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAAgPB96Bet-3VuNOo-blrVdrgfq1tJCxc',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'mokacinema-40105.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mokacinema-40105',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'mokacinema-40105.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123403088001',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123403088001:web:d28b508dd6746910dd1d80',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-D2TG7NQ55N',
};

const app = initializeApp(firebaseConfig);

// Инициализируем App Check только если задан реальный ключ reCAPTCHA v3 в .env
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_V3_SITE_KEY?.trim();
if (
  typeof window !== 'undefined' &&
  recaptchaSiteKey &&
  !recaptchaSiteKey.includes('ТВОЙ_КЛЮЧ') &&
  !recaptchaSiteKey.includes('YOUR_')
) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, 'europe-west1');
const USE_SERVER_BOOKING = import.meta.env.VITE_USE_SERVER_BOOKING === 'true';

export { app, auth, db, functions, USE_SERVER_BOOKING };
