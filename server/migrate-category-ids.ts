import { db } from "./db";
import { machinery as machineryTable, categoriesTable } from "@shared/schema";
import { eq, isNull, sql } from "drizzle-orm";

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
      // Try to find matching category by name (exact match or contains)
      const matchingCategory = categories.find(cat => 
        cat.name.toLowerCase() === machine.category.toLowerCase() ||
        cat.name.toLowerCase().includes(machine.category.toLowerCase()) ||
        machine.category.toLowerCase().includes(cat.name.toLowerCase())
      );
      
      if (matchingCategory) {
        await db
          .update(machineryTable)
          .set({ categoryId: matchingCategory.id })
          .where(eq(machineryTable.id, machine.id));
        
        console.log(`  ✓ Updated "${machine.name}" → "${matchingCategory.name}"`);
        updated++;
      } else {
        console.log(`  ⚠ No category match for "${machine.name}" (category: "${machine.category}")`);
        skipped++;
      }
    }
    
    console.log(`✅ Migration complete: ${updated} updated, ${skipped} skipped`);
  } catch (error) {
    console.error("❌ Migration failed:", error);
  }
}
