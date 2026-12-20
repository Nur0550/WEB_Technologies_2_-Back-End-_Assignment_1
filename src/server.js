'use strict';

const http = require('http');
const { route } = require('./router');
const { HttpError, sendError } = require('./utils');

const PORT =
  process.env.PORT !== undefined && process.env.PORT !== ''
    ? Number(process.env.PORT)
    : 3000;

/**
 * Top-level HTTP request listener with request logging and error boundary.
 */
async function handleRequest(req, res) {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
  });

  try {
    await route(req, res);
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }

    if (err instanceof HttpError) {
      sendError(res, err.status, err.message, err.details);
      return;
    }

    console.error('Unexpected server error:', err);
    sendError(res, 500, 'Internal server error');
  }
}

const server = http.createServer(handleRequest);

server.on('error', (err) => {
  console.error('Server failed to start:', err.message);
  process.exit(1);
});

server.listen(PORT, () => {
  const address = server.address();
  const actualPort = typeof address === 'object' && address !== null ? address.port : PORT;
  console.log(`Songs API server listening on http://localhost:${actualPort}`);
});

module.exports = server;
