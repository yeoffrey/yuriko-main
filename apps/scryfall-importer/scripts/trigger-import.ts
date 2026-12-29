import { config } from 'dotenv';

// pnpm runs this workspace script from apps/scryfall-importer.
config({ path: '.dev.vars' });

const importerUrl = process.env.IMPORTER_URL;
const secret = process.env.IMPORT_TRIGGER_SECRET;

if (!importerUrl) {
  throw new Error('Set IMPORTER_URL to the deployed importer Worker URL.');
}

if (!secret) {
  throw new Error('Set IMPORT_TRIGGER_SECRET in the environment or .dev.vars.');
}

const response = await fetch(new URL('/imports', importerUrl), {
  method: 'POST',
  headers: {
    authorization: `Bearer ${secret}`
  }
});

const body = await response.text();

if (!response.ok) {
  throw new Error(`Import trigger failed (${response.status}): ${body}`);
}

console.log(body);
