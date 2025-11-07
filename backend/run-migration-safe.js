import fs from 'fs';
import path from 'path';
import { getPool } from './db.js';

async function runMigration() {
  try {
    const pool = await getPool();
    const migrationSQL = fs.readFileSync(path.join(process.cwd(), 'migrate-users-safe.sql'), 'utf8');
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log('Running safe migration...');
    
    for (const statement of statements) {
      if (statement.trim()) {
        console.log('Executing:', statement.substring(0, 50) + '...');
        try {
          await pool.query(statement);
          console.log('✓ Success');
        } catch (error) {
          console.log('⚠ Warning:', error.message);
          // Continue with next statement
        }
      }
    }
    
    console.log('Migration completed!');
    
    // Verify the migration worked
    console.log('\nVerifying migration...');
    const [users] = await pool.query('SELECT COUNT(*) as count FROM users');
    const [adminUsers] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = "ADMIN"');
    
    console.log(`Total users: ${users[0].count}`);
    console.log(`Admin users: ${adminUsers[0].count}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
