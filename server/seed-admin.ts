import { db } from './db';
import { users as usersTable } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { hashPassword } from './auth';

/**
 * Ensures admin user exists in production database
 * Uses environment variables for credentials
 */
export async function ensureAdminUser() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'pmtindustry@yandex.ru';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Asd123polo';
    
    console.log(`🔐 Checking admin user: ${adminEmail}`);
    
    // Check if admin user exists
    const [existingAdmin] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, adminEmail));
    
    const hashedPassword = await hashPassword(adminPassword);
    
    if (existingAdmin) {
      // Update existing admin password
      await db
        .update(usersTable)
        .set({ 
          password: hashedPassword,
          role: 'admin', // Ensure role is admin
          blocked: false // Ensure not blocked
        })
        .where(eq(usersTable.username, adminEmail));
      
      console.log(`✅ Admin user updated: ${adminEmail}`);
    } else {
      // Create new admin user
      await db.insert(usersTable).values({
        username: adminEmail,
        password: hashedPassword,
        email: adminEmail,
        role: 'admin',
        blocked: false,
      });
      
      console.log(`✅ Admin user created: ${adminEmail}`);
    }
    
    console.log(`🔑 Admin credentials ready for login`);
  } catch (error) {
    console.error('❌ Failed to ensure admin user:', error);
    throw error;
  }
}
