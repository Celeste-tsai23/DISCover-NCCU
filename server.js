import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(rootDir, 'dist');

const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
const envPort = process.env.PORT ? Number(process.env.PORT) : undefined;
const nginxPort = process.env.NGINX_PORT ? Number(process.env.NGINX_PORT) : undefined;

const primaryPort =
  envPort && (!nginxPort || envPort !== nginxPort) ? envPort : defaultAppPort;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function sendFile(res, filePath, method, cacheControl) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
  stream.pipe(res);
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  const rawUrl = req.url || '/';

  let pathname = '/';
  try {
    pathname = decodeURIComponent(new URL(rawUrl, 'http://localhost').pathname);
  } catch {
    pathname = '/';
  }

  if (pathname === '/health' || pathname === '/healthz' || pathname === '/_ah/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(method === 'HEAD' ? undefined : JSON.stringify({ status: 'ok' }));
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const normalized = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidatePath = path.join(distDir, normalized === '/' ? 'index.html' : normalized);

  if (candidatePath.startsWith(distDir) && fs.existsSync(candidatePath)) {
    try {
      const stat = fs.statSync(candidatePath);
      if (stat.isFile()) {
        const isHtml = path.extname(candidatePath).toLowerCase() === '.html';
        const cacheControl = isHtml
          ? 'no-cache'
          : pathname.startsWith('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600';
        sendFile(res, candidatePath, method, cacheControl);
        return;
      }
    } catch {
      // fall through to SPA index fallback
    }
  }

  const indexPath = path.join(distDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    sendFile(res, indexPath, method, 'no-cache');
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(method === 'HEAD' ? undefined : 'OK');
});

let activePort = primaryPort;
let fallbackAttempted = false;

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE' && !fallbackAttempted && activePort !== defaultAppPort) {
    fallbackAttempted = true;
    activePort = defaultAppPort;
    console.warn(
      `Port ${primaryPort} is already in use; falling back to port ${defaultAppPort}.`,
    );
    server.listen(activePort, '0.0.0.0');
    return;
  }
  console.error('Server failed to start:', err);
  process.exit(1);
});

server.on('listening', () => {
  console.log(`DISCover NCCU server listening on http://0.0.0.0:${activePort}`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(activePort, '0.0.0.0');
