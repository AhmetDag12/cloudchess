interface PagesEnv {
  API?: { fetch(request: Request): Promise<Response> };
}

export const onRequest = async (context: {
  request: Request;
  env: PagesEnv;
}): Promise<Response> => {
  if (!context.env.API) {
    return new Response(
      JSON.stringify({ ok: false, error: 'API service binding yapılandırılmamış.' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
  return context.env.API.fetch(context.request);
};
