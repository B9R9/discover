import { readFile } from 'node:fs/promises';

import { connect } from '../db.ts';
import { fetchLinkedEvents, selectEvents } from './linkedEvents.ts';
import { saveCollectedEvents } from './saveCollected.ts';
import { parseEvents, seedEvent } from './seed.ts';

// npm run events -- collect                          (needs DATABASE_URL)
// npm run events -- collect --dry-run                prints what would be saved, no database
// npm run events -- seed <file.json> [more files]    (needs DATABASE_URL)
const [command, ...files] = process.argv.slice(2);
const dryRun = files[0] === '--dry-run';

if (command !== 'collect' && (command !== 'seed' || files.length === 0)) {
  console.error('Usage: npm run events -- collect [--dry-run] | seed <file.json> [more files]');
  process.exit(1);
}
const collected = command === 'collect' ? selectEvents(await fetchLinkedEvents(new Date())) : null;
if (collected && dryRun) {
  for (const e of collected) {
    console.log([e.kind, e.startsAt, e.endsAt, e.placeName, e.title].join(' | '));
  }
  console.log(`${collected.length} event(s)`);
  process.exit(0);
}
const sql = connect(process.env.DATABASE_URL);
try {
  if (collected) {
    const removed = await saveCollectedEvents(sql, collected);
    console.log(`${collected.length} event(s) saved, ${removed} removed`);
  }
  for (const file of collected ? [] : files) {
    const events = parseEvents(JSON.parse(await readFile(file, 'utf8')));
    if (!events)
      throw new Error(`${file}: expected an array of events (see server/events/README.md)`);
    for (const event of events) await seedEvent(sql, event);
    console.log(`${file}: ${events.length} event(s)`);
  }
} finally {
  await sql.end();
}
