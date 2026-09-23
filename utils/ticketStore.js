const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'ticketCounter.json');

function read() {
  try {
    return JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
  } catch {
    return { counter: 0 };
  }
}

function write(data) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2));
}

function getNextTicketNumber() {
  const data = read();
  data.counter += 1;
  write(data);
  return data.counter;
}

module.exports = { getNextTicketNumber };
