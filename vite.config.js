import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createInitialDb } from './server/boardStore.js';
import { checkRateLimit, getClientIp } from './server/rateLimit.js';
import { handleApiRequest } from './server/routeHandler.js';

const LOCAL_DB_PATH = path.resolve('.local-data', 'db.json');

async function loadLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return createInitialDb();
  }
}

async function saveLocalDb(db) {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function localApiPlugin() {
  const attach = (middlewares) => {
    middlewares.use('/api', async (req, res, next) => {
      try {
        const ip = getClientIp(req.headers) || req.socket?.remoteAddress || 'local';
        const rl = checkRateLimit(ip, req.method);
        if (!rl.allowed) {
          res.statusCode = 429;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Please wait a moment before sending more updates.' }));
          return;
        }

        const url = new URL(req.url, 'http://localhost');
        const pathname = '/api' + url.pathname;
        const query = Object.fromEntries(url.searchParams.entries());

        let body = {};
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          const chunks = [];
          let totalBytes = 0;
          for await (const chunk of req) {
            totalBytes += chunk.length;
            if (totalBytes > 1_500_000) {
              res.statusCode = 413;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'That upload is too large.' }));
              return;
            }
            chunks.push(chunk);
          }
          const raw = Buffer.concat(chunks).toString('utf8');
          if (raw) body = JSON.parse(raw);
        }

        const result = await handleApiRequest({
          method: req.method,
          pathname,
          query,
          body,
          headers: req.headers,
          loadDb: loadLocalDb,
          saveDb: saveLocalDb,
        });

        res.statusCode = result.status;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(result.body));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err.message || 'Server error' }));
      }
    });
  };

  return {
    name: 'manifest-local-api',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
});
