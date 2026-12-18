import { createReadStream } from 'node:fs';
import { cp, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Connect, Plugin, ResolvedConfig } from 'vite';
import { CONTENT_PREFIX, listCampaigns, resolveCampaignFile, resolveCampaignsDir } from '../scripts/campaign-library.mjs';

const MIME_TYPES: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

/**
 * Liefert die Kampagnen aus einem frei wählbaren Ordner außerhalb des App-Codes aus:
 * - GET /campaign-files/index.json  → Liste aller Kampagnen
 * - GET /campaign-files/<id>/...    → Dateien einer Kampagne
 * Beim Build wird der Kampagnen-Ordner nach dist/campaign-files kopiert, außer bei
 * VITE_CONTENT_SOURCE=folder (npm run build:cloudflare): Dann bleiben alle Bilder auf dem eigenen Rechner.
 */
export function campaignsPlugin(): Plugin {
  const campaignsDir = resolveCampaignsDir();
  let config: ResolvedConfig;

  const middleware: Connect.NextHandleFunction = (request, response, next) => {
    const url = request.url?.split('?')[0] ?? '';
    if (!url.startsWith(CONTENT_PREFIX)) return next();
    const relative = url.slice(CONTENT_PREFIX.length);
    if (relative === 'index.json') {
      listCampaigns(campaignsDir)
        .then((campaigns) => {
          response.setHeader('Content-Type', MIME_TYPES['.json']);
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(campaigns));
        })
        .catch(next);
      return;
    }
    const file = resolveCampaignFile(campaignsDir, relative);
    if (!file) { response.statusCode = 404; response.end(); return; }
    stat(file)
      .then((details) => {
        if (!details.isFile()) throw Object.assign(new Error('not a file'), { code: 'ENOENT' });
        response.setHeader('Content-Type', MIME_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
        response.setHeader('Content-Length', details.size);
        response.setHeader('Cache-Control', 'no-cache');
        createReadStream(file).pipe(response);
      })
      .catch(() => { response.statusCode = 404; response.end(); });
  };

  /**
   * Nur im Entwicklungsserver: PUT /campaign-files/<id>/data/<name>.json speichert eine Datendatei
   * der Kampagne (z. B. die im Marker-Editor gesetzten Koordinaten).
   */
  const saveMiddleware: Connect.NextHandleFunction = (request, response, next) => {
    const url = request.url?.split('?')[0] ?? '';
    if (request.method !== 'PUT' || !url.startsWith(CONTENT_PREFIX)) return next();
    const relative = url.slice(CONTENT_PREFIX.length);
    const file = resolveCampaignFile(campaignsDir, relative);
    const fail = (status: number, message: string) => { response.statusCode = status; response.end(message); };
    if (!file || !/^[a-z0-9][a-z0-9-]*\/data\/[a-z0-9-]+\.json$/u.test(decodeURIComponent(relative))) return fail(400, 'Nur data/*.json einer Kampagne kann gespeichert werden.');
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      try { JSON.parse(body); } catch { return fail(400, 'Kein gültiges JSON.'); }
      const campaignDir = path.join(campaignsDir, relative.split('/')[0]);
      isCampaign(campaignDir)
        .then(async (exists) => {
          if (!exists) return fail(404, 'Kampagne nicht gefunden.');
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(`${file}.tmp`, body);
          await rename(`${file}.tmp`, file);
          response.statusCode = 204;
          response.end();
        })
        .catch((error: unknown) => fail(500, error instanceof Error ? error.message : String(error)));
    });
  };

  return {
    name: 'map-presenter-campaigns',
    configResolved(resolved) { config = resolved; },
    configureServer(server) {
      server.config.logger.info(`  Kampagnen-Ordner: ${campaignsDir}`);
      server.middlewares.use(saveMiddleware);
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
    async closeBundle() {
      if (config.command !== 'build' || process.env.VITEST) return;
      if (config.env.VITE_CONTENT_SOURCE === 'folder') {
        config.logger.info('Kampagnen werden nicht mitgebaut: Die App liest sie im Browser aus einem lokalen Ordner.');
        return;
      }
      const target = path.resolve(config.root, config.build.outDir, CONTENT_PREFIX.slice(1));
      const campaigns = await listCampaigns(campaignsDir);
      await mkdir(target, { recursive: true });
      for (const campaign of campaigns) await cp(path.join(campaignsDir, campaign.id), path.join(target, campaign.id), { recursive: true });
      await writeFile(path.join(target, 'index.json'), JSON.stringify(campaigns));
      config.logger.info(`${campaigns.length} Kampagne(n) aus ${campaignsDir} nach ${target} kopiert.`);
    },
  };
}

async function isCampaign(directory: string) {
  return (await stat(directory).catch(() => undefined))?.isDirectory() ?? false;
}
