import { describe, expect, it } from 'vite-plus/test';
import { toJsonSafe } from '../../src/functions/serialize';

describe('toJsonSafe', () => {
  it('serializes dates, nested values, and omitted fields', () => {
    const result = toJsonSafe({
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      tags: ['a', undefined, 'b'],
      skip: undefined,
      run: () => 'nope',
      token: Symbol('secret'),
      nested: { ok: true },
      count: Number.NaN,
      infinite: Number.POSITIVE_INFINITY,
    });

    expect(result).toEqual({
      createdAt: '2026-01-01T00:00:00.000Z',
      tags: ['a', null, 'b'],
      nested: { ok: true },
      count: null,
      infinite: null,
    });
  });
});
