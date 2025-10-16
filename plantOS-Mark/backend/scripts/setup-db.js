// Database setup script
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '../../.env' });

const dbConfig = {
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    password: process.env.DB_PASSWORD || 'password',
    port: process.env.DB_PORT || 5432,
};

async function setupDatabase() {
    const pool = new Pool(dbConfig);
    
    try {
        console.log('Setting up database...');
        
        // Create database if it doesn't exist
        const dbName = process.env.DB_NAME || 'plantos_db';
        await pool.query(`CREATE DATABASE ${dbName}`);
        console.log(`Database '${dbName}' created successfully`);
        
    } catch (error) {
        if (error.code === '42P04') {
            console.log(`Database '${process.env.DB_NAME || 'plantos_db'}' already exists`);
        } else {
            console.error('Error creating database:', error.message);
            throw error;
        }
    } finally {
        await pool.end();
    }
    
    // Now connect to the created database and run schema
    const dbPool = new Pool({
        ...dbConfig,
        database: process.env.DB_NAME || 'plantos_db'
    });
    
    try {
        console.log('Running schema...');
        const schemaPath = path.join(__dirname, '..', 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');
        
        await dbPool.query(schema);
        console.log('Schema applied successfully');
        
    } catch (error) {
        console.error('Error applying schema:', error.message);
        throw error;
    } finally {
        await dbPool.end();
    }
    
    console.log('Database setup completed!');
}

// Run setup if this file is executed directly
if (require.main === module) {
    setupDatabase().catch(console.error);
}

module.exports = { setupDatabase };
