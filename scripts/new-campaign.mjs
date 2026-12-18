// Legt eine neue, leere Kampagne an: npm run new:campaign -- "PR Dungeon"
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { RESERVED_IDS, isDirectory, resolveCampaignsDir, toSlug } from './campaign-library.mjs';

const name = process.argv.slice(2).join(' ').trim();
if (!name) throw new Error('Bitte einen Namen angeben, z. B.: npm run new:campaign -- "PR Dungeon"');
const id = toSlug(name);
if (!id || RESERVED_IDS.has(id)) throw new Error(`Aus „${name}“ lässt sich keine gültige Kampagnen-ID bilden.`);
const target = path.join(resolveCampaignsDir(), id);
if (await isDirectory(target)) throw new Error(`Kampagne existiert bereits: ${target}`);

for (const folder of ['data', 'assets/maps', 'assets/presentations']) await mkdir(path.join(target, folder), { recursive: true });
await writeFile(path.join(target, 'campaign.json'), `${JSON.stringify({ name }, null, 2)}\n`);
for (const file of ['regions', 'locations', 'presentations']) await writeFile(path.join(target, 'data', `${file}.json`), '[]\n');

process.stdout.write(`Kampagne „${name}“ angelegt: ${target}\n`);
process.stdout.write('Lege Karten unter assets/maps und Slides unter assets/presentations ab oder lade sie in der App über „Inhalte“ hoch.\n');
