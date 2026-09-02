import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'; // ДОБАВИЛИ ЭТО

const firebaseConfig = {
  apiKey: "AIzaSyAAgPB96Bet-3VuNOo-blrVdrgfq1tJCxc",
  authDomain: "mokacinema-40105.firebaseapp.com",
  projectId: "mokacinema-40105",
  storageBucket: "mokacinema-40105.firebasestorage.app",
  messagingSenderId: "123403088001",
  appId: "1:123403088001:web:d28b508dd6746910dd1d80",
  measurementId: "G-D2TG7NQ55N"
};


const app = initializeApp(firebaseConfig);

if (typeof window !== "undefined") {
  initializeAppCheck(app, {
    // Сюда нужно будет вставить публичный ключ reCAPTCHA v3
    // Его можно бесплатно получить тут: https://www.google.com/recaptcha/admin/create
    provider: new ReCaptchaV3Provider('ТВОЙ_КЛЮЧ_RECAPTCHA_V3_СЮДА'),
    isTokenAutoRefreshEnabled: true
  });
}

const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };