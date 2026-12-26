import { mkdir, writeFile } from 'node:fs/promises';
import { DatabaseSync, backup } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { literal } from './sql-literal.mjs';
import { uploadPendingUpdates } from './upload-updates.mjs';


const apiUrl = process.env.CATALOG_API_URL;
const token = process.env.CATALOG_API_TOKEN;
if (!apiUrl || !token) {
  throw new Error('Set CATALOG_API_URL and CATALOG_API_TOKEN in .env.');
}

const isDryRun = process.argv.includes('--dry-run');
const isFullScan = process.argv.includes('--full');
const shouldUpload = process.argv.includes('--upload');
const isLocalUpload = process.argv.includes('--local');
const batchSize = isFullScan ? 4 : 1;
const pageSize = 500;
const fallbackPageSize = 50;
const maxAttempts = 3;
// Entries can appear with a slightly older activate_time, so read past the newest known date.
const overlapDays = 7;

const root = new URL('../', import.meta.url);
const databasePath = fileURLToPath(new URL('data/movies.sqlite', root));
const outputDirectory = new URL('.data/', root);

async function fetchPage(page, limit = pageSize) {
  const url = new URL(apiUrl);
  url.searchParams.set('token', token);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('page', String(page));

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data.results)) {
        throw new Error('Unexpected response format');
      }
      return data;
    }
    catch (error) {
      if (attempt === maxAttempts) {
        if (limit > fallbackPageSize) {
          return fetchInParts(page);
        }
        throw new Error(`Page ${page} (limit ${limit}) failed: ${error.message}`);
      }
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  }
}

// The API consistently returns HTTP 500 for some large pages but serves the same rows in smaller ones.
async function fetchInParts(page) {
  const partCount = pageSize / fallbackPageSize;
  const results = [];
  let nextPage = null;
  for (let part = 1; part <= partCount; part++) {
    const data = await fetchPage((page - 1) * partCount + part, fallbackPageSize);
    results.push(...data.results);
    nextPage = data.next_page;
  }
  return { results, next_page: nextPage };
}

function insert(table, row) {
  return `INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(',')}) VALUES (${Object.values(row).map(literal).join(',')});`;
}

function toStatements(item) {
  const names = values => Object.values(values ?? {}).join(', ') || null;
  const seasons = item.seasons ?? [];
  const movie = {
    id: item.id,
    name: item.name ?? null,
    origin_name: item.origin_name ?? null,
    year: item.year ?? null,
    type: item.type ?? null,
    age: item.age ?? null,
    quality: item.quality ?? null,
    poster: item.poster ?? null,
    iframe_url: item.iframe_url ?? null,
    trailer: item.trailer ?? null,
    imdb: item.imdb ?? null,
    imdb_id: item.imdb_id ?? null,
    kinopoisk: item.kinopoisk ?? null,
    kinopoisk_id: item.kinopoisk_id ?? null,
    world_art: item.world_art ?? null,
    world_art_id: item.world_art_id ?? null,
    activate_time: item.activate_time ?? null,
    serial_status: item.serial_status ?? null,
    genre_text: names(item.genre),
    country_text: names(item.country),
    collection_text: names(item.collection),
    seasons_count: seasons.length,
    episodes_count: seasons.reduce((count, season) => count + (season.episodes?.length ?? 0), 0),
  };
  const searchValues = [movie.id, movie.name, movie.origin_name, movie.genre_text, movie.country_text];

  return [
    // Must run before the movies insert: the check keeps a repeated import from duplicating FTS rows.
    `INSERT INTO movies_fts (rowid,name,origin_name,genre_text,country_text) SELECT ${searchValues.map(literal).join(',')} WHERE NOT EXISTS (SELECT 1 FROM movies WHERE id = ${literal(movie.id)});`,
    insert('movies', movie),
    ...['genre', 'country', 'collection'].flatMap((kind) => {
      const table = { genre: 'movie_genres', country: 'movie_countries', collection: 'movie_collections' }[kind];
      return Object.entries(item[kind] ?? {}).map(([id, name]) => insert(table, {
        movie_id: movie.id,
        [`${kind}_id`]: id,
        [kind]: name,
      }));
    }),
  ];
}

const database = new DatabaseSync(databasePath);
try {
  const knownIds = new Set(database.prepare('SELECT id FROM movies').all().map(row => row.id));
  const { latest, cutoff } = database.prepare(
    'SELECT max(activate_time) AS latest, datetime(max(activate_time), ?) AS cutoff FROM movies',
  ).get(`-${overlapDays} days`);
  if (!cutoff) {
    throw new Error('The local catalogue is empty.');
  }

  const newItems = new Map();
  const changedIds = new Set();
  for (let firstPage = 1; ; firstPage += batchSize) {
    const pages = await Promise.all(Array.from({ length: batchSize }, (_, offset) => fetchPage(firstPage + offset)));
    const items = pages.flatMap(page => page.results);
    for (const item of items) {
      if (!Number.isSafeInteger(item.id)) {
        throw new Error(`Unexpected id near page ${firstPage}`);
      }
      if (!knownIds.has(item.id)) {
        newItems.set(item.id, item);
      }
      else if (item.activate_time > latest) {
        changedIds.add(item.id);
      }
    }
    const oldest = items.at(-1)?.activate_time;
    console.log(`Page ${firstPage + batchSize - 1}: read down to ${oldest ?? 'the end'}, ${newItems.size} new so far`);
    if (pages.some(page => !page.next_page || !page.results.length) || (!isFullScan && oldest < cutoff)) {
      break;
    }
  }

  console.log(`New: ${newItems.size}. Already known but updated at the source: ${changedIds.size}.`);
  if (newItems.size && !isDryRun) {
    const sql = [...newItems.values()].sort((left, right) => left.id - right.id).flatMap(toStatements).join('\n');
    const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    const backupPath = fileURLToPath(new URL(`movies-backup-${stamp}.sqlite`, outputDirectory));
    const deltaPath = fileURLToPath(new URL(`d1-update-${stamp}.sql`, outputDirectory));

    await mkdir(outputDirectory, { recursive: true });
    await backup(database, backupPath);
    await writeFile(deltaPath, `${sql}\n`);
    database.exec('BEGIN');
    try {
      database.exec(sql);
      database.exec('COMMIT');
    }
    catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
    console.log(`Backup: ${backupPath}\nD1 update: ${deltaPath}`);
  }
}
finally {
  database.close();
}

if (shouldUpload && !isDryRun) {
  await uploadPendingUpdates({ isLocal: isLocalUpload });
}
