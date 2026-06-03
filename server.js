// Mini servidor estatico + proxy para evitar CORS contra micronauta.dnsalias.net
// Uso: node server.js  (sin dependencias externas)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = process.env.PORT || 5173;
const UPSTREAM = 'https://micronauta.dnsalias.net';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.ico':  'image/x-icon',
};

async function serveStatic(req, res) {
  let pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (pathname === '/') pathname = '/index.html';
  const filePath = join(__dirname, 'public', pathname);
  if (!filePath.startsWith(join(__dirname, 'public'))) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function proxy(req, res) {
  // /api/* -> https://micronauta.dnsalias.net/*
  const upstreamPath = req.url.replace(/^\/api/, '');
  const target = UPSTREAM + upstreamPath;
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await readBody(req);
  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (bondi-novia proxy)',
        'Referer': UPSTREAM + '/web/urbano/?conf=PehuencheNQN',
      },
      body,
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(buf);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'proxy_error', message: String(err) }));
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) return proxy(req, res);
  return serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`\n  bondi-novia listo: http://localhost:${PORT}\n`);
});
