import { db } from '../server/db';
import { machinery } from '../shared/schema';

async function main() {
  await db.update(machinery).set({ rating: 0 });
  const count = await db.select().from(machinery);
  console.log(`Done. Reset ratings for ${count.length} machines.`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
