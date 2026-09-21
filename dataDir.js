const fs = require('node:fs');
const path = require('node:path');

// Every *Store.js file writes its JSON into this folder. On a fresh git
// clone (data/ is gitignored, so nothing's there yet) or a fresh Railway
// volume mount (empty until something writes to it), this folder won't
// exist until we make it - without this, the first writeFileSync in any
// store throws ENOENT because the parent directory is missing.
const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

module.exports = { DATA_DIR };