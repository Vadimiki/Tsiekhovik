-- Migration: Add cart_items table
-- This migration is safe to run multiple times (uses IF NOT EXISTS)

-- Create cart_items table
CREATE TABLE IF NOT EXISTS cart_items (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id varchar NOT NULL,
  machinery_id varchar NOT NULL,
  quantity integer DEFAULT 1 NOT NULL,
  created_at timestamp DEFAULT now()
);

-- Add foreign keys (will fail silently if already exist)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'cart_items_user_id_fkey'
  ) THEN
    ALTER TABLE cart_items 
    ADD CONSTRAINT cart_items_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'cart_items_machinery_id_fkey'
  ) THEN
    ALTER TABLE cart_items 
    ADD CONSTRAINT cart_items_machinery_id_fkey 
    FOREIGN KEY (machinery_id) REFERENCES machinery(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create unique index (will fail silently if already exists)
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_machinery_idx 
ON cart_items(user_id, machinery_id);
