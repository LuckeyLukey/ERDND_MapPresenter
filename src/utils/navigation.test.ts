import { describe, expect, it } from 'vitest';
import { clampSlideIndex } from './navigation';

describe('clampSlideIndex', () => {
  it('bleibt am ersten Bild', () => expect(clampSlideIndex(-1, 5)).toBe(0));
  it('bleibt am letzten Bild', () => expect(clampSlideIndex(5, 5)).toBe(4));
  it('behält einen gültigen Index', () => expect(clampSlideIndex(2, 5)).toBe(2));
});
