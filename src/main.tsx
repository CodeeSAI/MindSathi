import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { enableMultiTabIndexedDbPersistence } from 'firebase/firestore';
import { auth, db } from './firebase';
import App from "./App.tsx";
import './index.css';
import './layout.css';

if (auth) {
  void enableMultiTabIndexedDbPersistence(db).catch((error) => {
    console.warn('Persistent offline account data is unavailable:', error);
  });
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch((error) => {
    console.warn('Offline setup failed:', error);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
