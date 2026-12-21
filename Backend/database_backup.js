const Database = require('better-sqlite3');

const db = new Database('jobs.db');

db.prepare(`
    CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        company TEXT NOT NULL,
        location TEXT NOT NULL,
        salary INTEGER NOT NULL,
        type TEXT NOT NULL
    )
`).run();

module.exports = db;
