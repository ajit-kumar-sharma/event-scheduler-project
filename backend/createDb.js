const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: 'Ajit',
  database: 'postgres' // Connect to default database first to create the new one
});

async function create() {
  try {
    await client.connect();
    console.log('Connecting to PostgreSQL to create "event-scheduler"...');
    // Using double quotes is required because the database name contains a hyphen ('-')
    await client.query('CREATE DATABASE "event-scheduler"');
    console.log('✅ Database "event-scheduler" created successfully.');
  } catch (error) {
    if (error.code === '42P04') {
      console.log('ℹ️ Database "event-scheduler" already exists.');
    } else {
      console.error('❌ Error creating database:', error.message);
    }
  } finally {
    await client.end();
  }
}

create();
