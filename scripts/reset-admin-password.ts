import { db } from "../server/db";
import { users as usersTable } from "../shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function resetAdminPassword() {
  const email = "pmtindustry@yandex.ru";
  const newPassword = "123456";

  console.log(`Resetting password for ${email}...`);

  // Generate new password hash
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Update password in database
  const result = await db
    .update(usersTable)
    .set({ password: hashedPassword })
    .where(eq(usersTable.username, email))
    .returning();

  if (result.length > 0) {
    console.log(`✅ Password successfully reset for ${email}`);
    console.log(`New password: ${newPassword}`);
    console.log(`User role: ${result[0].role}`);
  } else {
    console.log(`❌ User not found: ${email}`);
  }

  process.exit(0);
}

resetAdminPassword().catch((error) => {
  console.error("Error resetting password:", error);
  process.exit(1);
});
