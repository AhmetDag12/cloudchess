interface WebWorkerEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  API: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: WebWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/')) {
      return env.API.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
