import { neon } from '@neondatabase/serverless';

const PRODUCTION_DATABASE_URL = process.env.DATABASE_URL;

if (!PRODUCTION_DATABASE_URL) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const sql = neon(PRODUCTION_DATABASE_URL);

async function checkProductionDB() {
  try {
    console.log('Checking production database...\n');
    
    // Check if sort_order column exists
    const columns = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'categories'
      ORDER BY ordinal_position
    `;
    
    console.log('Categories table columns:');
    columns.forEach((col: any) => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    const hasSortOrder = columns.some((col: any) => col.column_name === 'sort_order');
    console.log(`\nsort_order column exists: ${hasSortOrder ? '✅ Yes' : '❌ No'}`);
    
    // Check total categories
    const totalCount = await sql`SELECT COUNT(*) as count FROM categories`;
    console.log(`\nTotal categories: ${totalCount[0].count}`);
    
    // Check main categories
    const mainCategories = await sql`
      SELECT id, name, parent_id, 
             ${hasSortOrder ? sql`sort_order` : sql`0 as sort_order`}
      FROM categories 
      WHERE parent_id IS NULL 
      ORDER BY ${hasSortOrder ? sql`sort_order` : sql`name`}
    `;
    
    console.log('\nMain categories:');
    if (mainCategories.length === 0) {
      console.log('  ❌ No main categories found!');
    } else {
      mainCategories.forEach((cat: any) => {
        console.log(`  ${cat.sort_order}. ${cat.name} (${cat.id})`);
      });
    }
    
    console.log('\n' + '='.repeat(50));
    if (Number(totalCount[0].count) === 0) {
      console.log('❌ PROBLEM: No categories in production database!');
      console.log('   You need to seed the database with categories.');
    } else if (!hasSortOrder) {
      console.log('❌ PROBLEM: sort_order column is missing!');
      console.log('   Run: tsx migrate-production.ts');
    } else if (Number(totalCount[0].count) < 69) {
      console.log(`⚠️  WARNING: Only ${totalCount[0].count} categories (expected 69)`);
    } else {
      console.log('✅ Production database looks good!');
    }
    
  } catch (error) {
    console.error('Check failed:', error);
    process.exit(1);
  }
}

checkProductionDB();
