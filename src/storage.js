'use strict';

const fs = require('fs/promises');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'songs.json');

/**
 * Read all song records from data/songs.json.
 * If the directory or file does not exist, create it initialized with [].
 */
async function readAll() {
  try {
    const content = await fs.readFile(DATA_FILE, 'utf8');
    const data = JSON.parse(content);
    if (!Array.isArray(data)) {
      throw new Error('Data file does not contain a JSON array');
    }
    return data;
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
      return [];
    }
    throw err;
  }
}

/**
 * Persist all song records to data/songs.json using async/await.
 */
async function writeAll(songs) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const json = JSON.stringify(songs, null, 2) + '\n';
  await fs.writeFile(DATA_FILE, json, 'utf8');
}

module.exports = {
  DATA_FILE,
  readAll,
  writeAll
};
