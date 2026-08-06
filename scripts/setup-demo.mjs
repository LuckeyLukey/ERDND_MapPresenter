import { cp, mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(projectRoot, 'examples', 'demo-project', 'public');
const targetRoot = path.join(projectRoot, 'public');

await copyMissing(sourceRoot, targetRoot);

async function copyMissing(source, target) {
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      await copyMissing(sourcePath, targetPath);
    } else if (!(await exists(targetPath))) {
      await cp(sourcePath, targetPath, { errorOnExist: true });
      process.stdout.write(`Demo-Datei angelegt: ${path.relative(projectRoot, targetPath)}\n`);
    }
  }
}

async function exists(target) {
  try { await stat(target); return true; }
  catch (error) { if (error?.code === 'ENOENT') return false; throw error; }
}
