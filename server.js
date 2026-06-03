// Mini servidor estatico + proxy para evitar CORS contra micronauta.dnsalias.net
// Uso: node server.js  (sin dependencias externas)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = process.env.PORT || 5173;
const UPSTREAM = 'https://micronauta.dnsalias.net';
const CONF_DEFAULT = 'nacional';
const INIT_URL = `${UPSTREAM}/usuario/urbano2.php?conf=${CONF_DEFAULT}`;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36';

// Sesion compartida con el upstream (PHPSESSID, etc.).
let cookieJar = '';
let cookieAt = 0;
const COOKIE_TTL_MS = 25 * 60_000; // refrescar cada ~25 minutos

async function initSession() {
  const r = await fetch(INIT_URL, {
    method: 'GET',
    headers: { 'User-Agent': UA, 'Accept': 'text/html' },
    signal: AbortSignal.timeout(15_000),
  });
  // node fetch expone los set-cookie via getSetCookie() o headers.raw().
  const setCookies = typeof r.headers.getSetCookie === 'function'
    ? r.headers.getSetCookie()
    : (r.headers.raw?.()['set-cookie'] || []);
  // Solo nos quedamos con name=value (sin atributos).
  const pares = setCookies
    .map(c => c.split(';')[0])
    .filter(Boolean);
  cookieJar = pares.join('; ');
  cookieAt = Date.now();
  console.log(`[proxy] sesion inicializada (${pares.length} cookies)`);
  if (!cookieJar) throw new Error('no se obtuvieron cookies del upstream');
  return cookieJar;
}

async function getCookies() {
  if (!cookieJar || Date.now() - cookieAt > COOKIE_TTL_MS) {
    await initSession();
  }
  return cookieJar;
}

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
  const t0 = Date.now();

  const doFetch = async () => {
    const cookies = await getCookies();
    return fetch(target, {
      method: req.method,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/x-www-form-urlencoded',
        'User-Agent': UA,
        'Referer': `${UPSTREAM}/usuario/urbano2.php?conf=${CONF_DEFAULT}`,
        'Origin': UPSTREAM,
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json, text/plain, */*',
        'Cookie': cookies,
      },
      body,
      signal: AbortSignal.timeout(20_000),
    });
  };

  try {
    let upstream = await doFetch();
    // Si el upstream nos vence la sesion, reintentamos una vez.
    if (upstream.status === 408 || upstream.status === 401 || upstream.status === 403) {
      console.warn(`[proxy] ${upstream.status} en ${upstreamPath}, reintento con sesion nueva`);
      cookieJar = '';
      upstream = await doFetch();
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    console.log(`[proxy] ${req.method} ${upstreamPath} -> ${upstream.status} (${Date.now() - t0}ms, ${buf.length}B)`);
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(buf);
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    console.error(`[proxy] ${req.method} ${upstreamPath} FAIL (${Date.now() - t0}ms): ${err?.name} ${err?.message}`);
    res.writeHead(isTimeout ? 504 : 502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: isTimeout ? 'upstream_timeout' : 'proxy_error',
      message: String(err?.message || err),
      target,
    }));
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) return proxy(req, res);
  return serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`\n  bondi-novia listo: http://localhost:${PORT}\n`);
});
