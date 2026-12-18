// @vitest-environment node
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { listCampaigns, resolveCampaignFile, resolveCampaignsDir } from '../scripts/campaign-library.mjs';

describe('Kampagnen-Ordner', () => {
  it('nimmt die Umgebungsvariable vor dem Standardordner', () => {
    expect(resolveCampaignsDir('/app', {})).toBe(path.resolve('/app/campaigns'));
    expect(resolveCampaignsDir('/app', { MAP_PRESENTER_CAMPAIGNS: '/daten/kampagnen' })).toBe(path.resolve('/daten/kampagnen'));
  });

  it('listet Kampagnen mit Namen aus campaign.json und überspringt ungültige Ordner', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'campaigns-'));
    await mkdir(path.join(root, 'pr-dungeon'));
    await writeFile(path.join(root, 'pr-dungeon', 'campaign.json'), '{"name":"PR Dungeon"}');
    await mkdir(path.join(root, 'erdnd'));
    await mkdir(path.join(root, 'Ungültig Name'));
    await mkdir(path.join(root, 'assets'));
    expect(await listCampaigns(root)).toEqual([{ id: 'erdnd', name: 'erdnd' }, { id: 'pr-dungeon', name: 'PR Dungeon' }]);
    expect(await listCampaigns(path.join(root, 'fehlt'))).toEqual([]);
  });

  it('liefert keine Dateien außerhalb des Kampagnen-Ordners aus', () => {
    const root = path.resolve('/daten/kampagnen');
    expect(resolveCampaignFile(root, 'erdnd/assets/a.webp')).toBe(path.join(root, 'erdnd', 'assets', 'a.webp'));
    expect(resolveCampaignFile(root, '../geheim.txt')).toBe(path.join(root, 'geheim.txt'));
    expect(resolveCampaignFile(root, '%2e%2e/%2e%2e/etc/passwd')).toBe(path.join(root, 'etc', 'passwd'));
    expect(resolveCampaignFile(root, '')).toBeUndefined();
  });
});
