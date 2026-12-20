import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

export function whenNear(element: Element, load: () => void) {
  if (typeof IntersectionObserver === 'undefined') {
    load();
    return () => {};
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    load();
  }, { rootMargin: '240px' });
  observer.observe(element);
  return () => observer.disconnect();
}

export function ModeImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (ref.current) return whenNear(ref.current, () => setVisible(true));
  }, []);
  return <img decoding="async" {...props} ref={ref} src={visible ? src : undefined} />;
}
