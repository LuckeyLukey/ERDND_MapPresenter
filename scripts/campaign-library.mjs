// Gemeinsame Logik für den Kampagnen-Ordner. Wird vom Vite-Plugin und von den Node-Skripten verwendet.
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONFIG_FILE = 'map-presenter.config.json';
export const CAMPAIGN_ID = /^[a-z0-9][a-z0-9-]*$/u;
/** URL-Präfix, unter dem die Dateien der Kampagnen ausgeliefert werden. */
export const CONTENT_PREFIX = '/campaign-files/';
/** Ordnernamen, die mit URLs der Anwendung kollidieren würden. */
export const RESERVED_IDS = new Set(['assets', 'campaign-files', 'src', 'node_modules', 'public']);

/**
 * Ermittelt den Ordner, in dem die Kampagnen liegen. Reihenfolge:
 * 1. Umgebungsvariable MAP_PRESENTER_CAMPAIGNS
 * 2. "campaignsDir" in map-presenter.config.json (relativ zum Projektordner möglich)
 * 3. ./campaigns im Projektordner
 */
export function resolveCampaignsDir(root = projectRoot, env = process.env) {
  if (env.MAP_PRESENTER_CAMPAIGNS) return path.resolve(root, env.MAP_PRESENTER_CAMPAIGNS);
  const configPath = path.join(root, CONFIG_FILE);
  if (existsSync(configPath)) {
    let config;
    try { config = JSON.parse(readFileSync(configPath, 'utf8')); }
    catch (error) { throw new Error(`${CONFIG_FILE} ist kein gültiges JSON: ${error.message}`); }
    if (typeof config.campaignsDir === 'string' && config.campaignsDir.trim()) return path.resolve(root, config.campaignsDir);
  }
  return path.join(root, 'campaigns');
}

/** Listet alle Kampagnen (Unterordner mit gültiger ID) samt Anzeigename. */
export async function listCampaigns(campaignsDir) {
  const entries = await readdir(campaignsDir, { withFileTypes: true }).catch((error) => {
    if (error?.code === 'ENOENT') return [];
    throw error;
  });
  const campaigns = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !CAMPAIGN_ID.test(entry.name) || RESERVED_IDS.has(entry.name)) continue;
    let meta = {};
    try { meta = JSON.parse(await readFile(path.join(campaignsDir, entry.name, 'campaign.json'), 'utf8')); }
    catch { /* campaign.json ist optional */ }
    campaigns.push({
      id: entry.name,
      name: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : entry.name,
      ...(typeof meta.description === 'string' && meta.description.trim() ? { description: meta.description.trim() } : {}),
    });
  }
  return campaigns.sort((left, right) => left.name.localeCompare(right.name, 'de'));
}

/**
 * Löst einen URL-Pfad unterhalb von /campaigns/ in eine Datei im Kampagnen-Ordner auf.
 * Gibt undefined zurück, wenn der Pfad den Ordner verlassen würde.
 */
export function resolveCampaignFile(campaignsDir, urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return undefined; }
  const resolved = path.resolve(campaignsDir, `.${path.posix.normalize(`/${decoded}`)}`);
  const relative = path.relative(campaignsDir, resolved);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return undefined;
  return resolved;
}

export async function isDirectory(target) {
  return (await stat(target).catch(() => undefined))?.isDirectory() ?? false;
}

export function toSlug(value) {
  return value
    .normalize('NFKD')
    .replaceAll('ß', 'ss')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}
