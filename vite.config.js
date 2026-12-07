import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, 'src/data/portfolioData.json');
const PUBLIC_DIR = path.resolve(__dirname, 'public');

function readRequestBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

function localPortfolioCmsPlugin() {
  return {
    name: 'local-portfolio-cms',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/cms/')) {
          return next();
        }

        res.setHeader('Content-Type', 'application/json');

        try {
          if (req.url === '/api/cms/ping' && req.method === 'GET') {
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, mode: 'local-dev' }));
            return;
          }

          if (req.url === '/api/cms/save-data' && req.method === 'POST') {
            const raw = await readRequestBody(req);
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid portfolio data payload.' }));
              return;
            }
            fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
            fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2) + '\n', 'utf-8');
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }));
            return;
          }

          if (req.url === '/api/cms/upload-file' && req.method === 'POST') {
            const raw = await readRequestBody(req);
            const { folder = 'uploads', fileName, base64 } = JSON.parse(raw);
            if (!fileName || !base64) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Missing fileName or base64 content.' }));
              return;
            }

            const safeFolder = String(folder)
              .replace(/\\/g, '/')
              .split('/')
              .filter((seg) => seg && seg !== '.' && seg !== '..')
              .map((seg) => seg.replace(/[^a-zA-Z0-9._ -]/g, '_'))
              .join('/') || 'uploads';

            const safeName = path.basename(String(fileName)).replace(/[^a-zA-Z0-9._ -]/g, '_');
            const targetDir = path.resolve(PUBLIC_DIR, safeFolder);

            if (!targetDir.startsWith(PUBLIC_DIR)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid upload directory.' }));
              return;
            }

            fs.mkdirSync(targetDir, { recursive: true });
            const targetFile = path.resolve(targetDir, safeName);
            if (!targetFile.startsWith(PUBLIC_DIR)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid target file path.' }));
              return;
            }

            fs.writeFileSync(targetFile, Buffer.from(base64, 'base64'));
            const publicUrl = `/${safeFolder}/${safeName}`;
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, path: publicUrl }));
            return;
          }

          res.statusCode = 404;
          res.end(JSON.stringify({ ok: false, error: 'Unknown CMS endpoint.' }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Internal server error' }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localPortfolioCmsPlugin()],
});
