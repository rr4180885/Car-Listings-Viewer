const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Create table if it doesn't exist
const initDb = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS test_items (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("Database initialized");
  } catch (err) {
    console.error("Error initializing database:", err);
  }
};
initDb();

app.get('/items', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM test_items ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/items', async (req, res) => {
  try {
    const { name } = req.body;
    const result = await pool.query('INSERT INTO test_items (name) VALUES ($1) RETURNING *', [name]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Database Test</title>
        <style>
          body { font-family: sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
          #items { margin-top: 20px; }
          .item { border-bottom: 1px solid #ccc; padding: 10px 0; }
          input { padding: 8px; width: 70%; }
          button { padding: 8px 15px; cursor: pointer; }
        </style>
      </head>
      <body>
        <h1>Database Persistence Test</h1>
        <p>This data is stored in a real PostgreSQL database. It will stay here even if you refresh or restart.</p>
        <input type="text" id="nameInput" placeholder="Enter a name...">
        <button onclick="addItem()">Add to DB</button>
        <div id="items">Loading...</div>

        <script>
          async function fetchItems() {
            const res = await fetch('/items');
            const items = await res.json();
            const container = document.getElementById('items');
            container.innerHTML = items.map(item => \`
              <div class="item">
                <strong>\${item.name}</strong> <br>
                <small>\${new Date(item.created_at).toLocaleString()}</small>
              </div>
            \`).join('');
          }

          async function addItem() {
            const nameInput = document.getElementById('nameInput');
            const name = nameInput.value.trim();
            if (!name) return;
            await fetch('/items', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name })
            });
            nameInput.value = '';
            fetchItems();
          }

          fetchItems();
        </script>
      </body>
    </html>
  `);
});

const PORT = 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
