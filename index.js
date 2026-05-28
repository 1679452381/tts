import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleSpeechRequest, handleVoicesRequest } from './tts.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
const STATIC_FILES = {
  '/': 'test-tts.html',
  '/test-tts': 'test-tts.html',
  '/test-tts.html': 'test-tts.html'
};

function makeCORSHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,HEAD,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
    'Access-Control-Max-Age': '86400'
  };
}

function withCors(response) {
  const headers = new Headers(response.headers);
  const corsHeaders = makeCORSHeaders();
  Object.entries(corsHeaders).forEach(([key, value]) => headers.set(key, value));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function getContentType(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js') return 'text/javascript; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  return 'text/plain; charset=utf-8';
}

async function serveStaticFile(pathname) {
  const relativePath = STATIC_FILES[pathname];
  if (!relativePath) {
    return null;
  }

  const filePath = join(__dirname, relativePath);
  const content = await readFile(filePath);
  return new Response(content, {
    headers: {
      'Content-Type': getContentType(filePath)
    }
  });
}

export async function handleRequest(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...makeCORSHeaders(),
        'Access-Control-Allow-Headers': request.headers.get('Access-Control-Request-Headers') || 'Authorization'
      }
    });
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/v1/audio/voices') {
    return withCors(handleVoicesRequest());
  }

  if (path === '/v1/audio/speech') {
    return withCors(await handleSpeechRequest(request));
  }

  const staticResponse = await serveStaticFile(path);
  if (staticResponse) {
    return withCors(staticResponse);
  }

  return withCors(new Response('Not Found', { status: 404 }));
}

export default {
  fetch: handleRequest
};
