'use strict';

/**
 * Validation rules for Variant 7 — Songs (/api/songs)
 *
 * Fields:
 *   - title (required): non-empty string
 *   - artist (required): non-empty string
 *   - genre (optional): non-empty string when provided
 *   - durationSec (optional): positive integer (> 0) when provided
 *
 * Server-managed fields (id, createdAt, updatedAt) and any unknown fields
 * sent by the client are ignored and never included in the sanitized output.
 */

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

/**
 * Validate a song payload for POST/PUT (isPartial = false)
 * or PATCH (isPartial = true).
 *
 * Returns { errors: string[], data: object }.
 * Collects every validation error found, not only the first.
 */
function validateSong(body, { isPartial = false } = {}) {
  const errors = [];
  const data = {};

  // title (required for POST/PUT; validated if present for PATCH)
  if (hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('title must be a non-empty string');
    } else {
      data.title = body.title.trim();
    }
  } else if (!isPartial) {
    errors.push('title is required');
  }

  // artist (required for POST/PUT; validated if present for PATCH)
  if (hasOwn(body, 'artist')) {
    if (typeof body.artist !== 'string' || body.artist.trim().length === 0) {
      errors.push('artist must be a non-empty string');
    } else {
      data.artist = body.artist.trim();
    }
  } else if (!isPartial) {
    errors.push('artist is required');
  }

  // genre (optional; validated only if provided in the body)
  if (hasOwn(body, 'genre')) {
    if (typeof body.genre !== 'string' || body.genre.trim().length === 0) {
      errors.push('genre must be a non-empty string');
    } else {
      data.genre = body.genre.trim();
    }
  }

  // durationSec (optional; must be an integer > 0 if provided)
  if (hasOwn(body, 'durationSec')) {
    if (
      typeof body.durationSec !== 'number' ||
      !Number.isInteger(body.durationSec) ||
      body.durationSec <= 0
    ) {
      errors.push('durationSec must be an integer greater than 0');
    } else {
      data.durationSec = body.durationSec;
    }
  }

  return { errors, data };
}

module.exports = {
  validateSong
};
