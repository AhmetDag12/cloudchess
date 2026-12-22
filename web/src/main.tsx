import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/figtree';
import '@fontsource/martian-mono/500.css';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { I18nProvider } from './i18n';
import { temayiOku, temayiUygula } from './storage/tema';

temayiUygula(temayiOku());

const { deviceMemory, connection } = navigator as Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};
if ((deviceMemory && deviceMemory <= 4) || navigator.hardwareConcurrency <= 4 ||
    connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType ?? '')) {
  document.documentElement.classList.add('lite');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>
);
