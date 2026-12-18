// Kopiert Kampagnendaten aus dem alten Format (public/data, public/assets) in einen Kampagnen-Ordner.
// Die Originaldateien bleiben unverändert; ein vorhandener Zielordner wird nicht überschrieben.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { CAMPAIGN_ID, RESERVED_IDS, isDirectory, projectRoot, resolveCampaignsDir } from './campaign-library.mjs';

const args = parseArgs(process.argv.slice(2), ['id', 'name', 'from']);
if (!args.id || !CAMPAIGN_ID.test(args.id) || RESERVED_IDS.has(args.id)) {
  throw new Error('Bitte mit --id eine Kampagnen-ID aus Kleinbuchstaben, Ziffern und Bindestrichen angeben, z. B. --id erdnd');
}
const source = path.resolve(args.from ?? path.join(projectRoot, 'public'));
const target = path.join(resolveCampaignsDir(), args.id);
if (!(await isDirectory(path.join(source, 'data')))) throw new Error(`Kein data-Ordner gefunden: ${path.join(source, 'data')}`);
if (await isDirectory(target)) throw new Error(`Kampagne existiert bereits: ${target}`);

await mkdir(target, { recursive: true });
await cp(path.join(source, 'data'), path.join(target, 'data'), { recursive: true, errorOnExist: true });
if (await isDirectory(path.join(source, 'assets'))) {
  await cp(path.join(source, 'assets'), path.join(target, 'assets'), { recursive: true, errorOnExist: true });
}
await writeFile(path.join(target, 'campaign.json'), `${JSON.stringify({ name: args.name ?? args.id }, null, 2)}\n`);

// Pfade wie "/assets/maps/karte.webp" funktionieren weiter, werden aber auf die neue,
// relative Schreibweise "assets/maps/karte.webp" umgestellt.
for (const file of await readdir(path.join(target, 'data'))) {
  if (!file.endsWith('.json')) continue;
  const filePath = path.join(target, 'data', file);
  const content = await readFile(filePath, 'utf8');
  await writeFile(filePath, content.replaceAll('"/assets/', '"assets/'));
}

process.stdout.write(`Kampagne „${args.name ?? args.id}“ angelegt: ${target}\n`);
process.stdout.write('Die Dateien unter public/ wurden nicht verändert und können nach einer Kontrolle gelöscht werden.\n');

function parseArgs(values, allowed) {
  const parsed = {};
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index]?.replace(/^--/u, '');
    if (!allowed.includes(key)) throw new Error(`Unbekanntes Argument: ${values[index]}`);
    if (!values[index + 1]) throw new Error(`Wert fehlt für ${values[index]}`);
    parsed[key] = values[index + 1];
  }
  return parsed;
}
