import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dataFile = process.env.DATA_FILE || path.resolve(process.cwd(), '.data', 'park.json');

function readData() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  } catch {
    return { users: [], slots: [], bookings: [] };
  }
}

function writeData(data) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

export function createId() {
  return crypto.randomBytes(12).toString('hex');
}

export function jsonDb() {
  return {
    read: readData,
    write: writeData
  };
}
