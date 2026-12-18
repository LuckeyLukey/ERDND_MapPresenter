import { describe, expect, it } from 'vitest';
import { resolveContentPath } from './campaigns';

describe('resolveContentPath', () => {
  it('löst relative und alte absolute Pfade im Kampagnenordner auf', () => {
    expect(resolveContentPath('pr-dungeon', 'assets/maps/ebene-1.webp')).toBe('/campaign-files/pr-dungeon/assets/maps/ebene-1.webp');
    expect(resolveContentPath('pr-dungeon', '/assets/maps/ebene-1.webp')).toBe('/campaign-files/pr-dungeon/assets/maps/ebene-1.webp');
    expect(resolveContentPath('pr-dungeon', './assets/a.webp')).toBe('/campaign-files/pr-dungeon/assets/a.webp');
  });

  it('lässt vollständige URLs und bereits aufgelöste Pfade unverändert', () => {
    for (const value of ['https://example.com/a.webp', 'blob:http://localhost/123', 'local://maps/a.webp', 'data:image/png;base64,AA', '/campaign-files/erdnd/assets/a.webp']) {
      expect(resolveContentPath('pr-dungeon', value)).toBe(value);
    }
  });
});
