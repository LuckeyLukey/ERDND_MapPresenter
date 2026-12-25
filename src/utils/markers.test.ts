import { describe, expect, it } from 'vitest';
import { dropDuplicateMarkers } from './markers';

const marker = (id: string, presentationId: string, x: number, visible = true) => ({ id, name: id, region: 'r', x, y: 2, presentationId, visible });
const presentation = (id: string, region = 'r') => ({ id, title: id, region, slides: ['/1.webp'] });

describe('dropDuplicateMarkers', () => {
  it('behält an derselben Stelle nur den Marker, der in der Ortsliste steht', () => {
    const result = dropDuplicateMarkers([marker('fort', 'fort', 1, false), marker('alt-fort', 'alt-fort', 1)], [presentation('fort')]);
    expect(result).toEqual([marker('fort', 'fort', 1, false)]);
  });

  it('behält bei gleicher Präsentation den späteren Marker', () => {
    expect(dropDuplicateMarkers([marker('a', 'fort', 1), marker('b', 'fort', 1)], [presentation('fort')]).map((item) => item.id)).toEqual(['b']);
  });

  it('lässt verschiedene Orte und einzelne Marker ohne Präsentation unverändert', () => {
    const locations = [marker('a', 'a', 1), marker('b', 'b', 1), marker('c', 'fehlt', 5)];
    expect(dropDuplicateMarkers(locations, [presentation('a'), presentation('b')])).toEqual(locations);
  });
});
