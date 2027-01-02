import type { DatabaseSync } from 'node:sqlite';

export interface DemoRequest {
  method: string;
  pathname: string;
  ifNoneMatch?: string;
}

export interface DemoReply {
  status: number;
  body: unknown;
  headers: Record<string, string>;
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

const BUNDLE_PATH = /^\/cities\/([a-z0-9-]+)\/bundle$/;

interface CityPackRow {
  etag: string;
  payload_json: string;
}

function error(status: number, code: string): DemoReply {
  return { status, body: { error: code }, headers: JSON_HEADERS };
}

// Read-only HTTP contract used by the local Android demo. The database connection is read-only.
export function handleDemoRequest(db: DatabaseSync, request: DemoRequest): DemoReply {
  if (request.pathname === '/health') {
    return request.method === 'GET'
      ? { status: 200, body: { status: 'ok' }, headers: JSON_HEADERS }
      : error(405, 'method_not_allowed');
  }

  const match = BUNDLE_PATH.exec(request.pathname);
  const cityId = match?.[1];
  if (!cityId) return error(404, 'not_found');
  if (request.method !== 'GET') return error(405, 'method_not_allowed');

  const row = db
    .prepare('SELECT etag, payload_json FROM city_packs WHERE city_id = ?')
    .get(cityId) as CityPackRow | undefined;
  if (!row) return error(404, 'not_found');

  const etag = `"${row.etag}"`;
  const headers = { ...JSON_HEADERS, etag };
  if (request.ifNoneMatch === etag) return { status: 304, body: null, headers };
  return {
    status: 200,
    body: { etag, data: JSON.parse(row.payload_json) as unknown },
    headers,
  };
}
