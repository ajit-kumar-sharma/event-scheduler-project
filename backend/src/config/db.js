const { Pool } = require('pg');
require('dotenv').config();

const dbHost = process.env.DB_HOST || 'localhost';
const needsSSL = dbHost !== 'localhost' && dbHost !== '127.0.0.1';

// Configuration object for PostgreSQL
const dbConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: needsSSL ? { rejectUnauthorized: false } : false
    }
  : {
      host: dbHost,
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'event_scheduler',
      ssl: needsSSL ? { rejectUnauthorized: false } : false
    };

const pool = new Pool(dbConfig);

pool.on('connect', () => {
  console.log('Connected to the PostgreSQL database.');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err);
});

// Function to initialize the database schema
const initDb = async () => {
  let client;
  try {
    console.log('Initializing database schema...');
    client = await pool.connect();
    
    // Start Transaction
    await client.query('BEGIN');

    // 1. Create Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Create Events Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        date DATE NOT NULL,
        time TIME NOT NULL,
        location VARCHAR(255),
        category VARCHAR(100),
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Create Meetings Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS meetings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
        meeting_link VARCHAR(255) NOT NULL,
        duration INTEGER NOT NULL, -- minutes
        status VARCHAR(50) DEFAULT 'scheduled', -- e.g. scheduled, cancelled, completed
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Create Participants Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS participants (
        id SERIAL PRIMARY KEY,
        meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL
      );
    `);

    // 5. Create Attachments Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS attachments (
        id SERIAL PRIMARY KEY,
        meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        s3_url VARCHAR(500) NOT NULL
      );
    `);

    await client.query('COMMIT');
    console.log('Database tables verified/created successfully.');
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK');
    }
    console.error('Error initializing database tables:', error.message);
    // Don't crash in local fallback dev if DB is not running yet, 
    // but log a clear warning to let the user know why
    console.warn('WARNING: Ensure PostgreSQL is installed, running, and the database matches your credentials in .env');
  } finally {
    if (client) {
      client.release();
    }
  }
};

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  initDb
};
