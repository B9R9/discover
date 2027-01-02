import { readFile, writeFile } from 'node:fs/promises';

import { connect } from '../db.ts';
import { fetchLinkedEvents, selectEvents, toDetourEvent } from './linkedEvents.ts';
import { fetchParisEvents } from './parisEvents.ts';
import { saveCollectedEvents } from './saveCollected.ts';
import { parseEvents, seedEvent } from './seed.ts';

// npm run events -- collect                          (needs DATABASE_URL)
// npm run events -- collect --dry-run                prints what would be saved, no database
// npm run events -- helsinki                         refreshes the fallback events of Helsinki inside the app
// npm run events -- paris                            refreshes the events of Paris inside the app
// npm run events -- seed <file.json> [more files]    (needs DATABASE_URL)
const [command, ...files] = process.argv.slice(2);
const dryRun = files[0] === '--dry-run';

const HELSINKI_FILE = new URL(
  '../../../app/src/features/events/helsinkiEvents.json',
  import.meta.url,
);
const PARIS_FILE = new URL('../../../app/src/features/events/parisEvents.json', import.meta.url);

if (command === 'helsinki') {
  const events = selectEvents(await fetchLinkedEvents(new Date())).map(toDetourEvent);
  if (events.length === 0) throw new Error('No event collected: nothing written');
  await writeFile(HELSINKI_FILE, `${JSON.stringify(events, null, 2)}\n`);
  console.log(`${events.length} Helsinki event(s) written`);
  process.exit(0);
}
if (command === 'paris') {
  const events = await fetchParisEvents(new Date());
  if (events.length === 0) throw new Error('No event collected: nothing written');
  await writeFile(PARIS_FILE, `${JSON.stringify(events, null, 2)}\n`);
  console.log(`${events.length} event(s) written`);
  process.exit(0);
}
if (command !== 'collect' && (command !== 'seed' || files.length === 0)) {
  console.error(
    'Usage: npm run events -- collect [--dry-run] | helsinki | paris | seed <file.json> [more files]',
  );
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
