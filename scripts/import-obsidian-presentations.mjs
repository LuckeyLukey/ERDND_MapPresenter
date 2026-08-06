import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const DEFAULT_SLIDES = 'Regions\\Limgrave\\Slides';
const SUPPORTED_EXTENSIONS = new Set(['.webp']);
const OBSIDIAN_EMBED = /!\[\[([^\]|]+\.(?:webp))(?:\|[^\]]+)?\]\]/giu;

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
if (!args.vault) throw new Error('Bitte den Obsidian-Vault mit --vault "PFAD" angeben.');
const vaultRoot = path.resolve(args.vault);
const slidesRoot = path.resolve(vaultRoot, args.slides ?? DEFAULT_SLIDES);
const destinationRoot = path.join(projectRoot, 'public', 'assets', 'presentations', 'limgrave');
const dataFile = path.join(projectRoot, 'public', 'data', 'presentations.json');
const stagingRoot = `${destinationRoot}.importing`;

await assertDirectory(vaultRoot, 'Obsidian-Vault');
await assertDirectory(slidesRoot, 'Slides-Ordner');

if (await exists(destinationRoot)) {
  throw new Error(
    `Zielordner existiert bereits: ${destinationRoot}\n` +
      'Zum Schutz vorhandener Projektdateien wird er nicht automatisch überschrieben.',
  );
}

await rm(stagingRoot, { recursive: true, force: true });
await mkdir(stagingRoot, { recursive: true });

try {
  const markdownFiles = (await readdir(slidesRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.md')
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, 'de', { numeric: true }));

  if (markdownFiles.length === 0) {
    throw new Error(`Keine Markdown-Dateien gefunden: ${slidesRoot}`);
  }

  const usedIds = new Map();
  const usedSources = new Map();
  const presentations = [];

  for (const markdownName of markdownFiles) {
    const markdownPath = path.join(slidesRoot, markdownName);
    const title = path.basename(markdownName, path.extname(markdownName));
    const id = toSlug(title);

    if (!id) {
      throw new Error(`Aus dem Dateinamen konnte keine ID erzeugt werden: ${markdownPath}`);
    }
    if (usedIds.has(id)) {
      throw new Error(`Doppelte Präsentations-ID "${id}": ${usedIds.get(id)} und ${markdownPath}`);
    }
    usedIds.set(id, markdownPath);

    const markdown = await readFile(markdownPath, 'utf8');
    const references = [...markdown.matchAll(OBSIDIAN_EMBED)].map((match) => match[1]);
    if (references.length === 0) {
      throw new Error(`Keine WebP-Referenzen gefunden: ${markdownPath}`);
    }

    const targetDirectory = path.join(stagingRoot, id);
    await mkdir(targetDirectory, { recursive: true });
    const slides = [];

    for (const [index, reference] of references.entries()) {
      const source = resolveVaultReference(reference, vaultRoot);
      if (!SUPPORTED_EXTENSIONS.has(path.extname(source).toLowerCase())) {
        throw new Error(`Nicht unterstütztes Bildformat in ${markdownPath}: ${reference}`);
      }
      await assertFile(source, `Referenziertes Bild in ${markdownPath}`);

      const canonicalSource = source.toLocaleLowerCase('de');
      const previousUse = usedSources.get(canonicalSource);
      if (previousUse) {
        throw new Error(`Bild wird mehrfach referenziert: ${source}\n- ${previousUse}\n- ${markdownPath}`);
      }
      usedSources.set(canonicalSource, markdownPath);

      const filename = `${String(index + 1).padStart(3, '0')}.webp`;
      await cp(source, path.join(targetDirectory, filename), { errorOnExist: true });
      slides.push(`/assets/presentations/limgrave/${id}/${filename}`);
    }

    presentations.push({
      id,
      title,
      region: 'limgrave',
      slides,
      source: path.relative(vaultRoot, markdownPath).replaceAll(path.sep, '/'),
    });
    process.stdout.write(`✓ ${title}: ${slides.length} Bilder\n`);
  }

  await mkdir(path.dirname(dataFile), { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(presentations, null, 2)}\n`, 'utf8');
  await mkdir(path.dirname(destinationRoot), { recursive: true });
  await rename(stagingRoot, destinationRoot);

  const slideCount = presentations.reduce((sum, presentation) => sum + presentation.slides.length, 0);
  process.stdout.write(`\nImport abgeschlossen: ${presentations.length} Präsentationen, ${slideCount} Bilder.\n`);
  process.stdout.write(`Assets: ${destinationRoot}\nDaten:  ${dataFile}\n`);
} catch (error) {
  await rm(stagingRoot, { recursive: true, force: true });
  throw error;
}

function parseArgs(values) {
  const parsed = {};
  for (let index = 0; index < values.length; index += 1) {
    const current = values[index];
    if (current !== '--vault' && current !== '--slides') {
      throw new Error(`Unbekanntes Argument: ${current}`);
    }
    const value = values[index + 1];
    if (!value) {
      throw new Error(`Wert fehlt für ${current}`);
    }
    parsed[current.slice(2)] = value;
    index += 1;
  }
  return parsed;
}

function resolveVaultReference(reference, root) {
  const normalized = reference.replaceAll('/', path.sep).replaceAll('\\', path.sep);
  const resolved = path.resolve(root, normalized);
  const relative = path.relative(root, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Bildreferenz liegt außerhalb des Vaults: ${reference}`);
  }
  return resolved;
}

function toSlug(value) {
  return value
    .normalize('NFKD')
    .replaceAll('ß', 'ss')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

async function assertDirectory(target, label) {
  const details = await stat(target).catch(() => undefined);
  if (!details?.isDirectory()) throw new Error(`${label} nicht gefunden: ${target}`);
}

async function assertFile(target, label) {
  const details = await stat(target).catch(() => undefined);
  if (!details?.isFile()) throw new Error(`${label} nicht gefunden: ${target}`);
}
