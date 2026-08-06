import { describe, expect, it } from 'vitest';
import { toNormalizedPosition } from './coordinates';

describe('toNormalizedPosition', () => {
  const bounds = { left: 100, top: 50, width: 800, height: 400 };
  it('berechnet die Kartenmitte', () => expect(toNormalizedPosition(500, 250, bounds)).toEqual({ x: 50, y: 50 }));
  it('begrenzt Werte auf die Karte', () => expect(toNormalizedPosition(0, 600, bounds)).toEqual({ x: 0, y: 100 }));
});
