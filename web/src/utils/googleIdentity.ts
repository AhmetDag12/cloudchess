type Identity = {
  initialize(options: { client_id: string; callback: (result: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: { text: string; size: string; width: number; locale: string }): void;
};

function currentIdentity() {
  const id = (window as Window & { google?: { accounts?: { id?: Identity } } }).google?.accounts?.id;
  return typeof id?.initialize === 'function' && typeof id.renderButton === 'function' ? id : undefined;
}

let loading: Promise<Identity> | undefined;

export function loadIdentity(): Promise<Identity> {
  const existing = currentIdentity();
  if (existing) return Promise.resolve(existing);
  if (loading) return loading;

  loading = new Promise<Identity>((resolve, reject) => {
    const element = document.createElement('script');
    const finish = () => {
      window.clearTimeout(timer);
      element.onload = element.onerror = null;
      const id = currentIdentity();
      if (id) resolve(id);
      else {
        element.remove();
        reject(new Error('Google Identity Services'));
      }
    };
    const timer = window.setTimeout(finish, 12000);
    element.src = 'https://accounts.google.com/gsi/client';
    element.async = true;
    element.onload = element.onerror = finish;
    document.head.appendChild(element);
  }).finally(() => { loading = undefined; });
  return loading;
}
