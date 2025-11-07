import { getPool } from './db.js';

async function checkMigration() {
  try {
    const pool = await getPool();
    
    console.log('Checking migration status...\n');
    
    // Check if users table exists
    try {
      const [users] = await pool.query('DESCRIBE users');
      console.log('✓ Users table exists');
      console.log('Columns:', users.map(col => col.Field).join(', '));
    } catch (error) {
      console.log('✗ Users table does not exist');
    }
    
    // Check if students table still exists
    try {
      const [students] = await pool.query('DESCRIBE students');
      console.log('⚠ Students table still exists');
    } catch (error) {
      console.log('✓ Students table has been removed');
    }
    
    // Check user count
    try {
      const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
      console.log(`\nTotal users: ${userCount[0].count}`);
      
      // Check admin users
      const [adminCount] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = "ADMIN"');
      console.log(`Admin users: ${adminCount[0].count}`);
      
      // List all users
      const [allUsers] = await pool.query('SELECT id, email, name, role FROM users LIMIT 10');
      console.log('\nUsers:');
      allUsers.forEach(user => {
        console.log(`- ${user.email} (${user.name}) - ${user.role}`);
      });
      
    } catch (error) {
      console.log('Error checking users:', error.message);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkMigration();
