# CloudChess (Termux + Cloudflare Multiplayer Satranc)

## Hizli Kurulum (Termux)
1. ZIP'i actiktan sonra klasore gir:
   `cd ~/cloudchess`
2. Otomatik kurulumu calistir:
   `bash kur.sh`
3. Telefondan test et:
   `npm run dev:web` -> Tarayicida `http://127.0.0.1:5173`

## Cloudflare Yayinlama (Ucretsiz)
1. Bu klasoru GitHub'da yeni bir repoya gonder.
2. Cloudflare Dashboard -> Workers & Pages -> Worker:
   - Root directory: `worker`
   - Deploy command: `npx wrangler deploy`
   - Cikan URL'yi kopyala (orn: `https://chess-multiplayer-worker.xxx.workers.dev`)
3. Cloudflare Dashboard -> Workers & Pages -> Pages:
   - Root directory: `web`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment Variables:
     - `VITE_WORKER_API_URL` = Worker URL'si (`https://...`)
     - `VITE_WORKER_WS_URL` = Worker WS URL'si (`wss://...`)
