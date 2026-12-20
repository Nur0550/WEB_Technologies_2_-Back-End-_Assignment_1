'use strict';

const crypto = require('crypto');
const { readAll, writeAll } = require('./storage');
const { validateSong } = require('./validate');
const { sendJson, sendError, sendNoContent, parseBody } = require('./utils');

const API_INFO = {
  fullName: 'Nurmuhammadjon Abdurahmonov',
  group: 'SE-2531',
  variant: 7,
  resource: 'Songs',
  endpoints: [
    { method: 'GET', path: '/', description: 'API info' },
    { method: 'GET', path: '/api/songs', description: 'List all songs (optional ?artist=<value> filter)' },
    { method: 'GET', path: '/api/songs/:id', description: 'Get a single song by ID' },
    { method: 'POST', path: '/api/songs', description: 'Create a new song' },
    { method: 'PUT', path: '/api/songs/:id', description: 'Replace an existing song (all required fields)' },
    { method: 'PATCH', path: '/api/songs/:id', description: 'Partially update an existing song' },
    { method: 'DELETE', path: '/api/songs/:id', description: 'Delete a song by ID' }
  ]
};

/**
 * GET /
 */
async function getInfo(req, res) {
  sendJson(res, 200, { data: API_INFO });
}

/**
 * GET /api/songs
 * Supports optional case-insensitive exact match filter: ?artist=<value>
 */
async function listSongs(req, res, { url }) {
  const songs = await readAll();
  const artistParam = url.searchParams.get('artist');

  let result = songs;
  if (artistParam !== null && artistParam.trim().length > 0) {
    const targetArtist = artistParam.trim().toLowerCase();
    result = songs.filter(
      (song) => typeof song.artist === 'string' && song.artist.toLowerCase() === targetArtist
    );
  }

  sendJson(res, 200, { count: result.length, data: result });
}

/**
 * GET /api/songs/:id
 */
async function getSongById(req, res, { id }) {
  const songs = await readAll();
  const song = songs.find((item) => item.id === id);

  if (!song) {
    sendError(res, 404, 'Song not found');
    return;
  }

  sendJson(res, 200, { data: song });
}

/**
 * POST /api/songs
 */
async function createSong(req, res) {
  const body = await parseBody(req);
  const { errors, data } = validateSong(body, { isPartial: false });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const now = new Date().toISOString();
  const newSong = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: now,
    updatedAt: now
  };

  const songs = await readAll();
  songs.push(newSong);
  await writeAll(songs);

  sendJson(res, 201, { data: newSong }, { Location: `/api/songs/${newSong.id}` });
}

/**
 * PUT /api/songs/:id
 * Full replace: check existence first (404), then parse and validate body (400).
 */
async function replaceSong(req, res, { id }) {
  const songs = await readAll();
  const index = songs.findIndex((item) => item.id === id);

  if (index === -1) {
    req.resume();
    sendError(res, 404, 'Song not found');
    return;
  }

  const body = await parseBody(req);
  const { errors, data } = validateSong(body, { isPartial: false });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const existing = songs[index];
  const updatedSong = {
    id: existing.id,
    ...data,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString()
  };

  songs[index] = updatedSong;
  await writeAll(songs);

  sendJson(res, 200, { data: updatedSong });
}

/**
 * PATCH /api/songs/:id
 * Partial update: check existence first (404), then validate only sent fields (400).
 */
async function updateSong(req, res, { id }) {
  const songs = await readAll();
  const index = songs.findIndex((item) => item.id === id);

  if (index === -1) {
    req.resume();
    sendError(res, 404, 'Song not found');
    return;
  }

  const body = await parseBody(req);
  const { errors, data } = validateSong(body, { isPartial: true });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const existing = songs[index];
  const updatedSong = {
    ...existing,
    ...data,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString()
  };

  songs[index] = updatedSong;
  await writeAll(songs);

  sendJson(res, 200, { data: updatedSong });
}

/**
 * DELETE /api/songs/:id
 */
async function deleteSong(req, res, { id }) {
  const songs = await readAll();
  const index = songs.findIndex((item) => item.id === id);

  if (index === -1) {
    sendError(res, 404, 'Song not found');
    return;
  }

  songs.splice(index, 1);
  await writeAll(songs);

  sendNoContent(res);
}

module.exports = {
  getInfo,
  listSongs,
  getSongById,
  createSong,
  replaceSong,
  updateSong,
  deleteSong
};
