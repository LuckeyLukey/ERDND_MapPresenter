import { describe, expect, it } from 'vitest';
import { markerVisibility, setMarkerVisibility } from './visibility';

const marker = (id: string, presentationId: string, visible: boolean) => ({ id, name: id, region: 'r', x: 1, y: 2, presentationId, visible });

describe('Sichtbarkeit von Orten', () => {
  it('gilt als sichtbar, sobald ein Marker sichtbar ist', () => {
    const visibility = markerVisibility([marker('a1', 'a', true), marker('a2', 'a', false), marker('b', 'b', false)]);
    expect([...visibility]).toEqual([['a', true], ['b', false]]);
  });

  it('ändert nur die Marker des gewählten Ortes', () => {
    const result = setMarkerVisibility([marker('a1', 'a', true), marker('a2', 'a', true), marker('b', 'b', true)], 'a', false);
    expect(result.map((item) => item.visible)).toEqual([false, false, true]);
  });
});
