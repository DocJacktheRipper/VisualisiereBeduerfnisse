import { Readable } from 'node:stream';
import { loadEnv, type Plugin } from 'vite';

const TARGETS: Record<string, string> = {
  eu: 'https://api.eu.mistral.ai',
  global: 'https://api.mistral.ai',
};

/**
 * Nur für `npm run dev`: leitet /api/mistral/<region>/… an Mistral weiter und
 * ergänzt den Schlüssel aus .env. So landet er nie im Browser oder im Build.
 */
export function mistralDevProxy(): Plugin {
  return {
    name: 'visbed-mistral-dev-proxy',
    apply: 'serve',
    configureServer(server) {
      const key = loadEnv(server.config.mode, server.config.root, '').MISTRAL_API_KEY?.trim() ?? '';
      server.middlewares.use('/api/mistral', async (req, res) => {
        const url = req.url ?? '/';
        if (url === '/status') {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ configured: Boolean(key) }));
          return;
        }
        const [, region = '', ...rest] = url.split('/');
        const target = TARGETS[region];
        if (!key || !target || req.method !== 'POST' || rest.join('/') !== 'v1/chat/completions') {
          res.statusCode = key ? 404 : 401;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const controller = new AbortController();
        res.on('close', () => controller.abort());
        try {
          const upstream = await fetch(`${target}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
            body: Buffer.concat(chunks),
            signal: controller.signal,
          });
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'application/json');
          if (upstream.body) Readable.fromWeb(upstream.body as never).pipe(res);
          else res.end();
        } catch {
          if (!res.headersSent) res.statusCode = 502;
          res.end();
        }
      });
    },
  };
}
