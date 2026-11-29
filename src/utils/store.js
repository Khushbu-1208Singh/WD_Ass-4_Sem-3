const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

function readCollection(name) {
  const file = path.join(dataDir, `${name}.json`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]', 'utf8');
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(value) ? value : [];
  } catch {
    throw new Error(`Could not read ${name}.json. Check that it contains valid JSON.`);
  }
}

function writeCollection(name, records) {
  const file = path.join(dataDir, `${name}.json`);
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(temp, file);
}

module.exports = { readCollection, writeCollection };
