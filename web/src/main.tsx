import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import '@fontsource/martian-mono/500.css';
import './index.css';
import App from './App';
import { temayiOku, temayiUygula } from './storage/tema';

temayiUygula(temayiOku());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
