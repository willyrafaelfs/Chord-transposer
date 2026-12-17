import { describe, expect, it } from 'vitest';
import { createId } from '../src/store/id';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createId', () => {
  it('memakai randomUUID kalau tersedia', () => {
    expect(createId({ randomUUID: () => 'dari-randomUUID', getRandomValues: (a) => a })).toBe('dari-randomUUID');
  });

  it('tanpa randomUUID (HTTP lewat IP jaringan, bukan secure context) → UUID v4 dari getRandomValues', () => {
    const id = createId({
      getRandomValues: (array) => array.fill(0xff),
    });
    expect(id).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    expect(id).toMatch(UUID_V4);
  });

  it('tanpa randomUUID, hasil acak sungguhan selalu unik & berformat UUID v4', () => {
    const source = { getRandomValues: crypto.getRandomValues.bind(crypto) };
    const ids = new Set(Array.from({ length: 200 }, () => createId(source)));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(UUID_V4);
  });

  it('default memakai crypto global', () => {
    expect(createId()).toMatch(UUID_V4);
  });
});
