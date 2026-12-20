'use strict';

const MAX_BODY_SIZE = 1024 * 1024; // 1 MB safety limit

class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Send a JSON response with a consistent Content-Type header.
 */
function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
    ...extraHeaders
  });
  res.end(body);
}

/**
 * Send a standardized error JSON response.
 * The `details` array is included only for validation errors.
 */
function sendError(res, statusCode, message, details = null, extraHeaders = {}) {
  const errorObj = {
    status: statusCode,
    message
  };

  if (Array.isArray(details) && details.length > 0) {
    errorObj.details = details;
  }

  sendJson(res, statusCode, { error: errorObj }, extraHeaders);
}

/**
 * Send a 204 No Content response with an empty body.
 */
function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

/**
 * Read the incoming request stream, enforce a size limit,
 * parse it as JSON, and verify it is a plain JSON object.
 */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;

      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_SIZE) {
        settled = true;
        reject(new HttpError(400, 'Request body is too large (max 1 MB)'));
        req.destroy();
        return;
      }

      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;

      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw.length === 0) {
        reject(new HttpError(400, 'Request body is required and must be valid JSON'));
        return;
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        reject(new HttpError(400, 'Invalid JSON in request body'));
        return;
      }

      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new HttpError(400, 'Request body must be a JSON object'));
        return;
      }

      resolve(parsed);
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

module.exports = {
  HttpError,
  sendJson,
  sendError,
  sendNoContent,
  parseBody
};
