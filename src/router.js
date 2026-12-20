'use strict';

const { URL } = require('url');
const handlers = require('./handlers');
const { HttpError, sendError } = require('./utils');

const SONG_ID_PATTERN = /^\/api\/songs\/([^/]+)$/;

const ROUTES = {
  '/': {
    GET: handlers.getInfo
  },
  '/api/songs': {
    GET: handlers.listSongs,
    POST: handlers.createSong
  }
};

const ITEM_METHODS = {
  GET: handlers.getSongById,
  PUT: handlers.replaceSong,
  PATCH: handlers.updateSong,
  DELETE: handlers.deleteSong
};

/**
 * Match request method and pathname to a handler.
 * Returns 405 with an Allow header when the path exists but the method is unsupported.
 * Returns 404 when the path does not match any known route.
 */
async function route(req, res) {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    throw new HttpError(400, 'Invalid request URL');
  }

  const { pathname } = url;
  const method = req.method;

  // Exact static routes: "/" and "/api/songs"
  if (Object.prototype.hasOwnProperty.call(ROUTES, pathname)) {
    const methodMap = ROUTES[pathname];
    if (Object.prototype.hasOwnProperty.call(methodMap, method)) {
      await methodMap[method](req, res, { url });
      return;
    }

    const allowed = Object.keys(methodMap).join(', ');
    sendError(res, 405, `Method ${method} not allowed`, null, { Allow: allowed });
    return;
  }

  // Dynamic item route: "/api/songs/:id"
  const match = SONG_ID_PATTERN.exec(pathname);
  if (match) {
    let id;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      throw new HttpError(400, 'Invalid URL encoding in song id');
    }

    if (Object.prototype.hasOwnProperty.call(ITEM_METHODS, method)) {
      await ITEM_METHODS[method](req, res, { url, id });
      return;
    }

    const allowed = Object.keys(ITEM_METHODS).join(', ');
    sendError(res, 405, `Method ${method} not allowed`, null, { Allow: allowed });
    return;
  }

  sendError(res, 404, 'Route not found');
}

module.exports = {
  route
};
