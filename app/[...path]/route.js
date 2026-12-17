import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function resolveStaticFile(requestPath) {
  const projectRoot = process.cwd();
  const publicDir = path.join(projectRoot, 'public');
  const safePath = path.normalize(path.join(publicDir, requestPath || 'index.html'));

  if (!safePath.startsWith(publicDir)) {
    return null;
  }

  if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    return safePath;
  }

  if (!path.extname(safePath) && fs.existsSync(`${safePath}.html`)) {
    return `${safePath}.html`;
  }

  if (requestPath === 'favicon.ico' && fs.existsSync(path.join(publicDir, 'logo.png'))) {
    return path.join(publicDir, 'logo.png');
  }

  return null;
}

export async function GET(request, { params }) {
  const resolvedParams = await params;
  const requestPath = Array.isArray(resolvedParams.path) ? resolvedParams.path.join('/') : '';
  const filePath = resolveStaticFile(requestPath);

  if (!filePath) {
    return new NextResponse('Not found', { status: 404 });
  }

  const fileBuffer = fs.readFileSync(filePath);
  const extension = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extension] || 'application/octet-stream';

  // CSS and HTML should not be cached aggressively
  const cacheControl = 
    extension === '.css' || extension === '.html' 
      ? 'public, max-age=0, must-revalidate'
      : 'public, max-age=3600, immutable';

  return new NextResponse(fileBuffer, {
    headers: {
      'content-type': contentType,
      'cache-control': cacheControl,
    },
  });
}