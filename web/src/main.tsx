import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/figtree';
import '@fontsource/martian-mono/500.css';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { temayiOku, temayiUygula } from './storage/tema';

temayiUygula(temayiOku());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
