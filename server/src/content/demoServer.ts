import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { readHost, readPort } from '../config.ts';
import { handleDemoRequest } from './cityPackApi.ts';

const defaultDatabase = fileURLToPath(new URL('../../data/city-packs.db', import.meta.url));
const databasePath = process.env.CITY_PACKS_DB
  ? resolve(process.env.CITY_PACKS_DB)
  : defaultDatabase;
if (!existsSync(databasePath)) {
  throw new Error(
    `City pack database not found: ${databasePath}. Run npm run import:sqlite first.`,
  );
}

const db = new DatabaseSync(databasePath, { readOnly: true });
const port = readPort(process.env.PORT);
const host = readHost(process.env.HOST);

const server = createServer((req, res) => {
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const ifNoneMatch = req.headers['if-none-match'];
    const reply = handleDemoRequest(db, {
      method: req.method ?? 'GET',
      pathname,
      ifNoneMatch: typeof ifNoneMatch === 'string' ? ifNoneMatch : undefined,
    });
    res.writeHead(reply.status, reply.headers);
    res.end(reply.body === null ? undefined : JSON.stringify(reply.body));
  } catch (error) {
    console.error('Demo API request failed', error);
    res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'internal' }));
  }
});

server.listen(port, host, () => {
  console.log(`Demo city-pack API listening on http://${host}:${port}`);
  console.log(`SQLite source: ${databasePath}`);
});
