import { parseOpeningPath, type OpeningGame } from './openingPaths.ts';

self.onmessage = ({ data }: MessageEvent<OpeningGame[]>) => {
  self.postMessage(data.map(parseOpeningPath));
};
