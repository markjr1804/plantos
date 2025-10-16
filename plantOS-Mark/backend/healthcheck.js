// Health check script for Docker container
const { query } = require('./database');

async function healthCheck() {
    try {
        // Test database connection
        await query('SELECT 1');
        console.log('Health check passed');
        process.exit(0);
    } catch (error) {
        console.error('Health check failed:', error.message);
        process.exit(1);
    }
}

healthCheck();
