import { db } from "./db";
import { machinery as machineryTable, categoriesTable } from "@shared/schema";
import { eq, isNull, sql } from "drizzle-orm";

/**
 * Legacy category name mappings to hierarchical categoryId
 * This explicit mapping covers all common legacy category values
 */
const LEGACY_CATEGORY_MAPPING: Record<string, string> = {
  // ЦСТ categories
  'форматно-раскроечный': 'cst-format',
  'форматно-раскроечные': 'cst-format',
  'форматно-раскроечные станки': 'cst-format',
  'форматно-раскроечные станки и центры': 'cst-format',
  'кромкооблицовочный': 'cst-kromka',
  'кромкооблицовочные': 'cst-kromka',
  'кромкооблицовочные станки': 'cst-kromka',
  'сверлильно-присадочный': 'cst-sverlenie',
  'сверлильно-присадочные станки': 'cst-sverlenie',
  'обрабатывающие центры': 'cst-center',
  
  // Цеховик categories
  'станки для производства мебели': 'cehovik-mebel',
  'мебельные станки': 'cehovik-mebel',
  'деревообрабатывающие станки': 'cehovik-derevo',
  'деревообработка': 'cehovik-derevo',
  'металлообработка': 'cehovik-metal',
  'станки для металлообработки': 'cehovik-metal',
  'лазерные станки': 'cehovik-laser',
  'лазерный': 'cehovik-laser',
  'станки по камню': 'cehovik-stone',
  'станки по камню с чпу': 'cehovik-stone',
  'плазменная резка': 'cehovik-plasma',
  'станки для плазменной резки': 'cehovik-plasma',
  'компрессоры': 'cehovik-compressor',
  'вилочные погрузчики': 'cehovik-pogruzchik',
  'погрузчик': 'cehovik-pogruzchik',
  'покрасочные камеры': 'cehovik-paint',
  'покраска': 'cehovik-paint',
  
  // WoodTec categories
  'для производства мебели': 'woodtec-mebel',
  'для деревообработки': 'woodtec-derevo',
  'круглопильные станки': 'woodtec-derevo-kruglopil',
  'токарные станки по дереву': 'woodtec-derevo-tokar',
  'рейсмусовые станки': 'woodtec-derevo-reysmus',
  'рейсмус': 'woodtec-derevo-reysmus',
  'фуговальные станки': 'woodtec-derevo-fuga',
  'фуга': 'woodtec-derevo-fuga',
  'шлифовальные станки': 'woodtec-derevo-shlifoval',
  'фрезерные станки': 'woodtec-derevo-frezer',
  'ленточнопильные станки': 'woodtec-derevo-lentochka',
  
  // MetalTec categories
  'фрезерные обрабатывающие центры': 'metaltec-frezer',
  'фрезерный с чпу': 'metaltec-frezer',
  'токарные станки с чпу': 'metaltec-tokar',
  'токарный с чпу': 'metaltec-tokar',
  'оптоволоконные лазеры': 'metaltec-laser',
  'волоконный лазер': 'metaltec-laser',
  
  // IRONMAC categories
  'винтовые компрессоры': 'ironmac-kompressor',
  'винтовой компрессор': 'ironmac-kompressor',
  'ресиверы': 'ironmac-resiver',
  'ресивер': 'ironmac-resiver',
  'осушители': 'ironmac-osushitel',
  'осушитель': 'ironmac-osushitel'
};

/**
 * Migration: Update existing machinery records to set categoryId based on category name
 * This ensures backward compatibility after adding hierarchical categories
 */
export async function migrateCategoryIds() {
  try {
    console.log("🔄 Checking for machinery records without categoryId...");
    
    // Get all categories
    const categories = await db.select().from(categoriesTable);
    console.log(`📋 Found ${categories.length} categories`);
    
    // Get all machinery without categoryId (NULL or empty string)
    const machineryWithoutCategoryId = await db
      .select()
      .from(machineryTable)
      .where(
        sql`${machineryTable.categoryId} IS NULL OR ${machineryTable.categoryId} = ''`
      );
    
    console.log(`📊 Total machinery in database: ${(await db.select().from(machineryTable)).length}`);
    
    if (machineryWithoutCategoryId.length === 0) {
      console.log("✅ All machinery records already have categoryId");
      return;
    }
    
    console.log(`🔧 Found ${machineryWithoutCategoryId.length} machinery records to migrate`);
    
    let updated = 0;
    let skipped = 0;
    
    for (const machine of machineryWithoutCategoryId) {
      const categoryLower = machine.category.toLowerCase().trim();
      let matchedCategoryId: string | null = null;
      
      // Step 1: Try explicit legacy mapping first
      if (LEGACY_CATEGORY_MAPPING[categoryLower]) {
        matchedCategoryId = LEGACY_CATEGORY_MAPPING[categoryLower];
        console.log(`  🔗 Explicit mapping: "${machine.category}" → ID: "${matchedCategoryId}"`);
      }
      
      // Step 2: Try fuzzy matching if no explicit mapping found
      if (!matchedCategoryId) {
        const matchingCategory = categories.find(cat => 
          cat.name.toLowerCase() === categoryLower ||
          cat.name.toLowerCase().includes(categoryLower) ||
          categoryLower.includes(cat.name.toLowerCase())
        );
        
        if (matchingCategory) {
          matchedCategoryId = matchingCategory.id;
          console.log(`  🔍 Fuzzy match: "${machine.category}" → "${matchingCategory.name}"`);
        }
      }
      
      // Step 3: Update if match found
      if (matchedCategoryId) {
        await db
          .update(machineryTable)
          .set({ categoryId: matchedCategoryId })
          .where(eq(machineryTable.id, machine.id));
        
        console.log(`  ✓ Updated "${machine.name}" → categoryId: "${matchedCategoryId}"`);
        updated++;
      } else {
        console.log(`  ⚠ No match for "${machine.name}" (category: "${machine.category}")`);
        skipped++;
      }
    }
    
    console.log(`✅ Migration complete: ${updated} updated, ${skipped} skipped`);
    
    if (skipped > 0) {
      console.log(`⚠️  WARNING: ${skipped} machinery items could not be migrated.`);
      console.log(`   Please review their category values and add explicit mappings if needed.`);
    }
  } catch (error) {
    console.error("❌ Migration failed:", error);
  }
}
