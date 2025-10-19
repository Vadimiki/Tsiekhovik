import { neon } from '@neondatabase/serverless';

const PRODUCTION_DATABASE_URL = process.env.DATABASE_URL;

if (!PRODUCTION_DATABASE_URL) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const sql = neon(PRODUCTION_DATABASE_URL);

async function migrateProduction() {
  try {
    console.log('Starting production database migration...');
    
    // Step 1: Add sort_order column if it doesn't exist
    console.log('Adding sort_order column...');
    await sql`
      ALTER TABLE categories 
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
    `;
    
    // Step 2: Update main categories with correct sort order
    console.log('Setting sort order for main categories...');
    await sql`UPDATE categories SET sort_order = 1 WHERE id = 'cehovik'`;
    await sql`UPDATE categories SET sort_order = 2 WHERE id = 'cst'`;
    await sql`UPDATE categories SET sort_order = 3 WHERE id = 'woodtec'`;
    await sql`UPDATE categories SET sort_order = 4 WHERE id = 'metaltec'`;
    await sql`UPDATE categories SET sort_order = 5 WHERE id = 'ironmac'`;
    
    // Step 3: Verify categories exist
    console.log('Verifying categories...');
    const categories = await sql`
      SELECT id, name, parent_id, sort_order 
      FROM categories 
      WHERE parent_id IS NULL 
      ORDER BY sort_order
    `;
    
    console.log('\nMain categories in production:');
    categories.forEach((cat: any) => {
      console.log(`  ${cat.sort_order}. ${cat.name} (${cat.id})`);
    });
    
    const totalCount = await sql`SELECT COUNT(*) as count FROM categories`;
    console.log(`\nTotal categories: ${totalCount[0].count}`);
    
    if (Number(totalCount[0].count) < 69) {
      console.warn('\n⚠️  WARNING: Expected 69 categories but found only ' + totalCount[0].count);
      console.warn('You may need to run the seed script to populate all categories.');
    } else {
      console.log('\n✅ Migration completed successfully!');
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateProduction();
