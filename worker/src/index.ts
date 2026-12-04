import { ChessRoom } from './ChessRoom';
import type { DelayType } from '../../shared/protocol';

export { ChessRoom };

export interface Env {
  CHESS_ROOM: DurableObjectNamespace<ChessRoom>;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_DELAYS = new Set<DelayType>(['fischer', 'bronstein', 'simple']);

function generateRoomCode(len = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response('CloudChess Worker OK', { status: 200, headers: CORS });
    }

    // POST /api/rooms -> Yeni oda olustur
    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const body = await request.json<{
        password?: string;
        initialMs?: number;
        incrementMs?: number;
        delayType?: DelayType;
      }>();

      const delayType: DelayType =
        body.delayType && VALID_DELAYS.has(body.delayType) ? body.delayType : 'fischer';

      const initialMs = Math.max(30_000, Math.min(7_200_000, Number(body.initialMs ?? 300_000)));
      const incrementMs = Math.max(0, Math.min(120_000, Number(body.incrementMs ?? 3_000)));

      for (let attempt = 0; attempt < 5; attempt++) {
        const roomCode = generateRoomCode(6);
        const id = env.CHESS_ROOM.idFromName(roomCode);
        const stub = env.CHESS_ROOM.get(id);

        const created = await stub.initRoom({
          roomCode,
          password: body.password?.trim() || undefined,
          timeControl: { initialMs, incrementMs, delayType },
        });

        if (created) {
          return Response.json({ roomCode }, { headers: CORS });
        }
      }

      return Response.json(
        { error: 'Oda kodu uretilemedi, tekrar deneyin.' },
        { status: 503, headers: CORS }
      );
    }

    // GET /ws/:roomCode -> WebSocket baglantisi
    const wsMatch = url.pathname.match(/^\/ws\/([A-Z0-9]{5,6})$/i);
    if (wsMatch && request.headers.get('Upgrade') === 'websocket') {
      const roomCode = wsMatch[1].toUpperCase();
      const id = env.CHESS_ROOM.idFromName(roomCode);
      const stub = env.CHESS_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response('Not Found', { status: 404, headers: CORS });
  },
};
