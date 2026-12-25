import { describe, expect, it } from 'vitest';
import { contentForRegion } from './regions';

describe('contentForRegion', () => {
  it('ordnet Marker und Präsentationen ausschließlich ihrer Region zu', () => {
    const locations = [
      { id: 'a', name: 'A', region: 'north', x: 10, y: 20, presentationId: 'a', visible: true },
      { id: 'b', name: 'B', region: 'south', x: 30, y: 40, presentationId: 'b', visible: true },
    ];
    const presentations = [
      { id: 'a', title: 'A', region: 'north', slides: ['/a.webp'] },
      { id: 'b', title: 'B', region: 'south', slides: ['/b.webp'] },
    ];
    const result = contentForRegion('south', locations, presentations);
    expect(result.locations.map((item) => item.id)).toEqual(['b']);
    expect(result.presentations.map((item) => item.id)).toEqual(['b']);
  });

  it('zeigt keine Marker, deren Präsentation es nicht gibt', () => {
    const orphan = { id: 'alt-a', name: 'A', region: 'north', x: 10, y: 20, presentationId: 'alt-a', visible: true };
    expect(contentForRegion('north', [orphan], []).locations).toEqual([]);
  });
});
