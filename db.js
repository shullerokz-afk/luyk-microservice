const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

const db = new Database(path.join(dataDir, 'db.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS houses (
    id TEXT PRIMARY KEY,
    address TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS apartments (
    id TEXT PRIMARY KEY,
    houseId TEXT NOT NULL,
    number INTEGER NOT NULL,
    FOREIGN KEY (houseId) REFERENCES houses(id)
  );

  CREATE TABLE IF NOT EXISTS persons (
    id TEXT PRIMARY KEY,
    apartmentId TEXT NOT NULL,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    middleName TEXT,
    FOREIGN KEY (apartmentId) REFERENCES apartments(id)
  );
`);

module.exports = db;
