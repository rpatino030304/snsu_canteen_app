import { getPool } from './db.js';

async function deleteStudentsTable() {
  try {
    const pool = await getPool();
    
    console.log('Deleting students table...');
    
    // Drop the students table
    await pool.query('DROP TABLE IF EXISTS students');
    
    console.log('✓ Students table deleted successfully!');
    
    // Verify it's gone
    try {
      await pool.query('DESCRIBE students');
      console.log('⚠ Students table still exists');
    } catch (error) {
      console.log('✓ Students table has been removed');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

deleteStudentsTable();
