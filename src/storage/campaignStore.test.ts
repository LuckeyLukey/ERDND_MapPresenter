import { describe, expect, it } from 'vitest';
import { mergeById } from './campaignStore';

describe('mergeById', () => {
  it('ergänzt neue Einträge und ersetzt gleichnamige IDs', () => {
    expect(mergeById([{ id: 'a', value: 1 }], [{ id: 'a', value: 2 }, { id: 'b', value: 3 }])).toEqual([
      { id: 'a', value: 2 }, { id: 'b', value: 3 },
    ]);
  });
});
