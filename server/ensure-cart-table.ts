import { db } from "./db";
import { sql } from "drizzle-orm";

export async function ensureCartItemsTable() {
  try {
    // Check if cart_items table exists
    const result = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'cart_items'
      );
    `);
    
    const tableExists = result.rows[0]?.exists;
    
    if (!tableExists) {
      console.log("🛒 Creating cart_items table...");
      
      // Create cart_items table with all constraints
      await db.execute(sql`
        CREATE TABLE cart_items (
          id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
          user_id varchar NOT NULL,
          machinery_id varchar NOT NULL,
          quantity integer DEFAULT 1 NOT NULL,
          created_at timestamp DEFAULT now()
        );
        
        ALTER TABLE cart_items 
        ADD CONSTRAINT cart_items_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
        
        ALTER TABLE cart_items 
        ADD CONSTRAINT cart_items_machinery_id_fkey 
        FOREIGN KEY (machinery_id) REFERENCES machinery(id) ON DELETE CASCADE;
        
        CREATE UNIQUE INDEX cart_items_user_machinery_idx 
        ON cart_items(user_id, machinery_id);
      `);
      
      console.log("✅ cart_items table created successfully");
    }
  } catch (error) {
    console.error("❌ Failed to ensure cart_items table:", error);
    // Don't throw - allow app to continue even if table creation fails
  }
}
