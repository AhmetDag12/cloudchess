interface PagesEnv {
  API?: { fetch(request: Request): Promise<Response> };
}

const FALLBACK_WORKER_ORIGIN = 'https://cloudchess.dagahmett1221.workers.dev';

export const onRequest = async (context: {
  request: Request;
  env: PagesEnv;
}): Promise<Response> => {
  if (context.env.API) {
    return context.env.API.fetch(context.request);
  }
  const incoming = new URL(context.request.url);
  const upstream = new URL(`${incoming.pathname}${incoming.search}`, FALLBACK_WORKER_ORIGIN);
  return fetch(new Request(upstream.toString(), context.request));
};
