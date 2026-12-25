import { describe, expect, it } from 'vitest';
import { createFolderSource } from './sources';
import { fromFileEntries } from './localFolder';

const file = (content: string, name = 'f') => new File([content], name);
const urls = () => {
  const created: string[] = [];
  return { created, options: { createUrl: (item: File) => { created.push(item.name); return `blob:test/${item.name}`; }, revokeUrl: () => {} } };
};

describe('createFolderSource', () => {
  it('erkennt einen Kampagnen-Ordner mit mehreren Kampagnen', async () => {
    const folder = fromFileEntries('Kampagnen', [
      { path: 'erdnd/campaign.json', file: file('{"name":"ERDND","description":"Zwischenland"}') },
      { path: 'erdnd/data/regions.json', file: file('[]') },
      { path: 'pr-dungeon/data/regions.json', file: file('[]') },
      { path: 'Notizen mit Leerzeichen/readme.md', file: file('x') },
    ]);
    const campaigns = await createFolderSource(folder).listCampaigns();
    expect(campaigns).toEqual([{ id: 'erdnd', name: 'ERDND', description: 'Zwischenland' }, { id: 'pr-dungeon', name: 'pr-dungeon' }]);
  });

  it('erkennt einen einzelnen Kampagnenordner', async () => {
    const folder = fromFileEntries('PR Dungeon', [{ path: 'data/regions.json', file: file('[]') }]);
    expect(await createFolderSource(folder).listCampaigns()).toEqual([{ id: 'pr-dungeon', name: 'PR Dungeon' }]);
  });

  it('liest JSON und behandelt fehlende Dateien als leer', async () => {
    const folder = fromFileEntries('Kampagnen', [{ path: 'erdnd/data/regions.json', file: file('[{"id":"a"}]') }, { path: 'erdnd/data/locations.json', file: file('{kaputt') }]);
    const source = createFolderSource(folder);
    await source.listCampaigns();
    expect(await source.readJson('erdnd', 'data/regions.json')).toEqual([{ id: 'a' }]);
    expect(await source.readJson('erdnd', 'data/presentations.json')).toBeUndefined();
    await expect(source.readJson('erdnd', 'data/locations.json')).rejects.toThrow('kein gültiges JSON');
  });

  it('macht Bildpfade aus dem lokalen Ordner ladbar, ohne Dateien hochzuladen', async () => {
    const folder = fromFileEntries('Kampagnen', [
      { path: 'erdnd/assets/maps/limgrave.webp', file: file('img', 'limgrave.webp') },
      { path: 'erdnd/assets/presentations/Alte Ruinen/001.webp', file: file('img', '001.webp') },
    ]);
    const { created, options } = urls();
    const source = createFolderSource(folder, options);
    await source.listCampaigns();
    expect(await source.resolveAsset('erdnd', 'assets/maps/limgrave.webp')).toBe('blob:test/limgrave.webp');
    expect(await source.resolveAsset('erdnd', '/assets/maps/limgrave.webp')).toBe('blob:test/limgrave.webp');
    expect(await source.resolveAsset('erdnd', 'Assets/Maps/Limgrave.webp')).toBe('blob:test/limgrave.webp');
    expect(await source.resolveAsset('erdnd', 'assets/presentations/Alte%20Ruinen/001.webp')).toBe('blob:test/001.webp');
    expect(await source.resolveAsset('erdnd', 'https://example.com/a.webp')).toBe('https://example.com/a.webp');
    expect(await source.resolveAsset('erdnd', '../../geheim.txt')).not.toMatch(/^blob:/u);
    expect(created).toHaveLength(4);
  });

  it('speichert JSON in den Ordner der Kampagne, wenn der Ordner beschreibbar ist', async () => {
    const readOnly = createFolderSource(fromFileEntries('Kampagnen', [{ path: 'erdnd/data/regions.json', file: file('[]') }]));
    expect(readOnly.saveJson).toBeUndefined();
    const source = createFolderSource(fromFileEntries('Kampagnen', [{ path: 'erdnd/data/regions.json', file: file('[]') }], { writable: true }));
    await source.listCampaigns();
    await source.saveJson!('erdnd', 'data/locations.json', [{ id: 'a', x: 12.5 }]);
    expect(await source.readJson('erdnd', 'data/locations.json')).toEqual([{ id: 'a', x: 12.5 }]);
    await expect(source.saveJson!('erdnd', '../x.json', [])).rejects.toThrow();
  });
});
