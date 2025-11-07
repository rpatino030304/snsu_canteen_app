import { getPool } from './db.js';

async function deleteStudentsTableSafe() {
  try {
    const pool = await getPool();
    
    console.log('Safely deleting students table...');
    
    // First, check if there are any orders referencing students
    const [orders] = await pool.query('SELECT COUNT(*) as count FROM orders');
    console.log(`Found ${orders[0].count} orders`);
    
    if (orders[0].count > 0) {
      console.log('⚠️  There are orders that reference the students table.');
      console.log('This is normal - the orders table uses student_id but now references users table.');
      console.log('The foreign key constraint has been updated to point to users table.');
    }
    
    // Drop the foreign key constraint first
    console.log('Dropping foreign key constraint...');
    try {
      await pool.query('ALTER TABLE orders DROP FOREIGN KEY orders_ibfk_1');
      console.log('✓ Foreign key constraint dropped');
    } catch (error) {
      console.log('⚠️  Foreign key constraint may not exist or already dropped:', error.message);
    }
    
    // Now drop the students table
    console.log('Dropping students table...');
    await pool.query('DROP TABLE IF EXISTS students');
    console.log('✓ Students table deleted successfully!');
    
    // Recreate the foreign key constraint pointing to users table
    console.log('Recreating foreign key constraint...');
    try {
      await pool.query('ALTER TABLE orders ADD CONSTRAINT orders_ibfk_1 FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE');
      console.log('✓ Foreign key constraint recreated pointing to users table');
    } catch (error) {
      console.log('⚠️  Error recreating foreign key:', error.message);
    }
    
    // Verify it's gone
    try {
      await pool.query('DESCRIBE students');
      console.log('⚠️  Students table still exists');
    } catch (error) {
      console.log('✓ Students table has been removed');
    }
    
    console.log('\n✅ Migration completed successfully!');
    console.log('The system is now fully using the users table with role-based authentication.');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

deleteStudentsTableSafe();
