import { parseMultiPgn } from './pgnParser';

self.onmessage = ({ data }: MessageEvent<{ text: string; focusUsername: string }>) => {
  const games = parseMultiPgn(data.text, {
    focusUsername: data.focusUsername,
    onProgress: (percent) => self.postMessage({ percent }),
  });
  self.postMessage({ games });
};
