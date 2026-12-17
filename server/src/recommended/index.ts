import { readFile } from 'node:fs/promises';

import { connect } from '../db.ts';
import { parseRecommended, seedRecommended } from './seed.ts';

// npm run recommended -- seed <file.json>   (needs DATABASE_URL)
const [command, file] = process.argv.slice(2);

if (command !== 'seed' || !file) {
  console.error('Usage: npm run recommended -- seed <file.json>');
  process.exit(1);
}
const sql = connect(process.env.DATABASE_URL);
try {
  const picks = parseRecommended(JSON.parse(await readFile(file, 'utf8')));
  if (!picks)
    throw new Error(
      `${file}: expected { "areaId", "places": [...] } (see server/recommended/README.md)`,
    );
  for (const line of await seedRecommended(sql, picks)) console.log(line);
} finally {
  await sql.end();
}
