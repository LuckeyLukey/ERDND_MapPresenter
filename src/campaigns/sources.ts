import { createContext, useContext } from 'react';
import { z } from 'zod';
import { campaignBase, CONTENT_PREFIX, fetchCampaigns, isExternalPath, resolveContentPath, type CampaignSummary } from './campaigns';
import { toSegments, type LocalFolder } from './localFolder';
import { toSlug } from '../utils/slug';

/**
 * Woher die Kampagnen kommen:
 * - server: lokaler Vite-Server bzw. statischer Webserver mit dist/campaign-files (npm run dev, npm run preview)
 * - folder: ein Ordner auf dem eigenen Rechner, im Browser ausgewählt (z. B. bei Betrieb auf Cloudflare Pages)
 */
export interface ContentSource {
  readonly kind: 'server' | 'folder';
  /** Anzeigename des gewählten Ordners (nur bei folder). */
  readonly folderName?: string;
  listCampaigns(): Promise<CampaignSummary[]>;
  /** Liest eine JSON-Datei der Kampagne; fehlt sie, ist das Ergebnis undefined. */
  readJson(campaignId: string, path: string): Promise<unknown>;
  /** Wandelt einen Bildpfad aus den JSON-Dateien in eine im Browser ladbare URL um. */
  resolveAsset(campaignId: string, value: string): Promise<string>;
  /** Gibt URLs frei, die resolveAsset erzeugt hat. */
  release(urls: string[]): void;
  /** Schreibt eine JSON-Datei in den Ordner der Kampagne. Fehlt, wenn die Quelle nicht schreiben kann. */
  saveJson?(campaignId: string, path: string, data: unknown): Promise<void>;
}

const toJsonText = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`;

/** Ob die App ohne Server-Kampagnen gebaut wurde (npm run build:cloudflare, npm run dev:folder). */
export const folderModeOnly = import.meta.env.VITE_CONTENT_SOURCE === 'folder';

export const serverSource: ContentSource = {
  kind: 'server',
  listCampaigns: fetchCampaigns,
  async readJson(campaignId, path) {
    const url = `${campaignBase(campaignId)}${path}`;
    const response = await fetch(url);
    if (response.status === 404) return undefined;
    if (!response.ok) throw new Error(`${url} (${response.status})`);
    try { return await response.json(); }
    catch { throw new Error(`${url} ist kein gültiges JSON.`); }
  },
  async resolveAsset(campaignId, value) { return resolveContentPath(campaignId, value); },
  release() { /* nichts zu tun */ },
  // Nur der lokale Entwicklungsserver (npm run dev) nimmt Änderungen an, siehe vite/campaignsPlugin.ts.
  ...(import.meta.env.DEV ? {
    async saveJson(campaignId: string, path: string, data: unknown) {
      const response = await fetch(`${campaignBase(campaignId)}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: toJsonText(data) });
      if (!response.ok) throw new Error(`Speichern fehlgeschlagen (${response.status}): ${await response.text()}`);
    },
  } : {}),
};

const CAMPAIGN_ID = /^[a-z0-9][a-z0-9-]*$/u;
const RESERVED_IDS = new Set(['assets', 'campaign-files', 'src', 'node_modules', 'public']);
const campaignMetaSchema = z.object({ name: z.string().optional(), description: z.string().optional() }).passthrough();

type FolderSourceOptions = { createUrl?: (file: File) => string; revokeUrl?: (url: string) => void };

/**
 * Kampagnen aus einem lokalen Ordner. Erkannt werden zwei Fälle:
 * - der Kampagnen-Ordner mit einem Unterordner pro Kampagne (wie bei npm run dev)
 * - ein einzelner Kampagnenordner (enthält campaign.json oder data/)
 */
export function createFolderSource(folder: LocalFolder, options: FolderSourceOptions = {}): ContentSource {
  const createUrl = options.createUrl ?? ((file: File) => URL.createObjectURL(file));
  const revokeUrl = options.revokeUrl ?? ((url: string) => URL.revokeObjectURL(url));
  const prefixes = new Map<string, string[]>();
  let campaignsPromise: Promise<CampaignSummary[]> | undefined;

  const readText = async (path: string[]) => (await folder.getFile(path))?.text();
  const summarize = async (id: string, prefix: string[], fallbackName: string): Promise<CampaignSummary> => {
    let meta: z.infer<typeof campaignMetaSchema> = {};
    try { meta = campaignMetaSchema.parse(JSON.parse((await readText([...prefix, 'campaign.json'])) ?? '{}')); }
    catch { /* campaign.json ist optional */ }
    prefixes.set(id, prefix);
    return {
      id,
      name: meta.name?.trim() || fallbackName,
      ...(meta.description?.trim() ? { description: meta.description.trim() } : {}),
    };
  };
  const findCampaign = (campaignId: string) => {
    const prefix = prefixes.get(campaignId);
    if (!prefix) throw new Error(`Kampagne „${campaignId}“ ist im Ordner „${folder.name}“ nicht vorhanden.`);
    return prefix;
  };

  const listCampaigns = async () => {
    const isSingleCampaign = Boolean(await folder.getFile(['campaign.json'])) || (await folder.listDirectories([])).some((name) => name.toLowerCase() === 'data');
    if (isSingleCampaign) {
      const id = toSlug(folder.name) || 'kampagne';
      return [await summarize(RESERVED_IDS.has(id) ? `${id}-kampagne` : id, [], folder.name)];
    }
    const directories = (await folder.listDirectories([])).filter((name) => CAMPAIGN_ID.test(name) && !RESERVED_IDS.has(name));
    const campaigns = await Promise.all(directories.map((name) => summarize(name, [name], name)));
    return campaigns.sort((left, right) => left.name.localeCompare(right.name, 'de'));
  };

  return {
    kind: 'folder',
    folderName: folder.name,
    listCampaigns() {
      campaignsPromise ??= listCampaigns();
      return campaignsPromise;
    },
    async readJson(campaignId, path) {
      const segments = toSegments(path);
      const text = segments && await readText([...findCampaign(campaignId), ...segments]);
      if (text === undefined) return undefined;
      try { return JSON.parse(text); }
      catch { throw new Error(`${folder.name}/${[...findCampaign(campaignId), path].join('/')} ist kein gültiges JSON.`); }
    },
    async resolveAsset(campaignId, value) {
      if (isExternalPath(value)) return value;
      const prefix = findCampaign(campaignId);
      const withoutPrefix = value.startsWith(`${CONTENT_PREFIX}${campaignId}/`) ? value.slice(CONTENT_PREFIX.length + campaignId.length + 1) : value;
      const candidates = [withoutPrefix];
      try { const decoded = decodeURI(withoutPrefix); if (decoded !== withoutPrefix) candidates.push(decoded); } catch { /* ungültige %-Folge */ }
      for (const candidate of candidates) {
        const segments = toSegments(candidate);
        const file = segments && await folder.getFile([...prefix, ...segments]);
        if (file) return createUrl(file);
      }
      // Fehlende Datei: Pfad unverändert zurückgeben, das Bild erscheint dann als nicht geladen.
      return `${folder.name}/${[...prefix, withoutPrefix].join('/')}`;
    },
    release(urls) { urls.filter((url) => url.startsWith('blob:')).forEach(revokeUrl); },
    ...(folder.writeFile ? {
      async saveJson(campaignId: string, path: string, data: unknown) {
        const segments = toSegments(path);
        if (!segments) throw new Error(`Ungültiger Pfad: ${path}`);
        await folder.writeFile!([...findCampaign(campaignId), ...segments], toJsonText(data));
      },
    } : {}),
  };
}

export const ContentSourceContext = createContext<ContentSource>(serverSource);
export const useContentSource = () => useContext(ContentSourceContext);
