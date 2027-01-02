import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { config } from 'zod';
import { App } from '@/app/App';
import { renewSessionIfStale } from '@/api/client';
import '@/styles/fonts.css';
import '@/styles/index.css';
import '@/styles/skins.css';
import '@/styles/scenes.css';
import '@/styles/mono.css';
import '@/styles/demo.css';

config({ jitless: true }); // zod would otherwise try eval, which the content security policy blocks

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

renewSessionIfStale();
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && renewSessionIfStale());
