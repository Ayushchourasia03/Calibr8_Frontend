import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { renewSessionIfStale } from '@/api/client';
import '@/styles/index.css';
import '@/styles/skins.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

renewSessionIfStale();
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && renewSessionIfStale());
