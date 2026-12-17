import { describe, expect, it } from 'vitest';
import { matchRoute, pathFromHash } from '../src/ui/router';

describe('pathFromHash', () => {
  it.each([
    ['', '/'],
    ['#', '/'],
    ['#/', '/'],
    ['#/song/new', '/song/new'],
    ['#/song/abc/edit', '/song/abc/edit'],
    ['#song/new', '/song/new'],
  ])('%j → %s', (hash, path) => {
    expect(pathFromHash(hash)).toBe(path);
  });
});

describe('matchRoute', () => {
  it('rute tanpa parameter', () => {
    expect(matchRoute('/', '/')).toEqual({});
    expect(matchRoute('/song/new', '/song/new')).toEqual({});
    expect(matchRoute('/settings', '/setlists')).toBeNull();
  });

  it('parameter :nama diambil dan di-decode', () => {
    expect(matchRoute('/song/:id', '/song/abc-123')).toEqual({ id: 'abc-123' });
    expect(matchRoute('/song/:id', '/song/a%20b')).toEqual({ id: 'a b' });
    expect(matchRoute('/setlist/:id/play/:index', '/setlist/s1/play/2')).toEqual({ id: 's1', index: '2' });
  });

  it('jumlah segmen harus sama', () => {
    expect(matchRoute('/song/:id', '/song/abc/edit')).toBeNull();
    expect(matchRoute('/song/:id/edit', '/song/abc')).toBeNull();
    expect(matchRoute('/', '/song')).toBeNull();
  });

  it('garis miring di akhir diabaikan', () => {
    expect(matchRoute('/song/:id', '/song/abc/')).toEqual({ id: 'abc' });
  });

  it('parameter kosong atau encoding rusak tidak cocok', () => {
    expect(matchRoute('/song/:id', '/song/%E0%A4%A')).toBeNull();
  });
});
