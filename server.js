import http from 'node:http';
import { handleRequest } from './index.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const server = http.createServer(async (req, res) => {
  try {
    const protocol = 'http';
    const requestUrl = `${protocol}://${req.headers.host || `${host}:${port}`}${req.url || '/'}`;
    const bodyChunks = [];

    for await (const chunk of req) {
      bodyChunks.push(chunk);
    }

    const body = bodyChunks.length > 0 ? Buffer.concat(bodyChunks) : undefined;
    const request = new Request(requestUrl, {
      method: req.method,
      headers: req.headers,
      body,
      duplex: 'half'
    });

    const response = await handleRequest(request);

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });

    if (!response.body) {
      res.end();
      return;
    }

    const arrayBuffer = await response.arrayBuffer();
    res.end(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error('Server error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({
      error: {
        message: error.message,
        type: 'server_error'
      }
    }));
  }
});

server.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});
