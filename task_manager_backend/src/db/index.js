import pkg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pkg;

const pool = new Pool({
    user: env.DB_USER,
    host: env.DB_HOST,
    database: env.DB_NAME,
    password: env.DB_PASSWORD,
    port: parseInt(env.DB_PORT),
    // Production Optimizations
    max: 20, 
    idleTimeoutMillis: 30000, 
    connectionTimeoutMillis: 2000, 
});

// Database Connection Test with Retry
const connectWithRetry = async (retries = 5, delay = 5000) => {
    while (retries > 0) {
        try {
            await pool.query('SELECT 1');
            console.log('✅ PostgreSQL connected successfully');
            return;
        } catch (err) {
            retries--;
            console.error(`❌ DB Connection failed. Retries left: ${retries}. Error: ${err.message}`);
            if (retries === 0) {
                console.error('Final DB connection attempt failed. Exiting...');
                process.exit(1);
            }
            await new Promise(res => setTimeout(res, delay));
        }
    }
};

connectWithRetry();

export default pool;
