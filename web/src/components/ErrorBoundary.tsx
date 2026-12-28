import { PageHeader } from './ui/PageHeader';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { uiText } from '../i18n/language.ts';

type Props = { children: ReactNode };
type State = { hata: boolean };

/** Beklenmeyen render hatası veya eski sürüme ait silinmiş chunk'larda beyaz ekran yerine "yenile" ekranı. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hata: false };

  static getDerivedStateFromError(): State {
    return { hata: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary', error, info.componentStack);
  }

  componentDidMount() {
    window.addEventListener('vite:preloadError', this.onPreloadError);
  }

  componentWillUnmount() {
    window.removeEventListener('vite:preloadError', this.onPreloadError);
  }

  onPreloadError = (e: Event) => {
    e.preventDefault();
    this.setState({ hata: true });
  };

  yenile = async () => {
    try {
      const regs = await navigator.serviceWorker?.getRegistrations();
      await Promise.all((regs ?? []).map((r) => r.unregister()));
      const keys = await caches?.keys();
      await Promise.all((keys ?? []).filter((k) => !k.startsWith('chess-')).map((k) => caches.delete(k)));
    } catch {
      /* yoksay */
    }
    location.reload();
  };

  render() {
    if (!this.state.hata) return this.props.children;
    return (
      <div
        role="alert"
        className="min-h-screen bg-zemin text-metin flex items-center justify-center p-6 text-center"
      >
        <div className="max-w-sm space-y-4">
          <div className="text-5xl">♛</div>
          <PageHeader
            title={uiText('Yeni sürüm var', 'New version available')}
            description={uiText(
              'Sayfa güncellendi ya da beklenmeyen bir sorun oluştu. Yenileyerek devam edebilirsin.',
              'The page was updated or hit an unexpected error. Refresh to continue.',
            )}
          />
          <button className="btn-tok btn-ana" onClick={this.yenile}>
            {uiText('Yenile', 'Refresh')}
          </button>
        </div>
      </div>
    );
  }
}
