import { describe, expect, it } from 'vitest';
import { cleanPastedSong } from '../src/core/paste-cleaner';
import type { CleanResult } from '../src/core/paste-cleaner';
import { describeCleaning, planAutofill } from '../src/ui/paste-fill';
import type { FillState } from '../src/ui/paste-fill';

const fresh: FillState = { title: '', artist: '', isNew: true, keyTouched: false, keyFromText: false };
const page = (key: string, chords: string): CleanResult =>
  cleanPastedSong(`Chord Lagu Pagi - Band Contoh\n${key}\nCapo 2\n\n${chords}\nLirik lagu ini`);

describe('planAutofill', () => {
  it('mengisi judul, artis, kunci tertulis, dan capo', () => {
    expect(planAutofill(page('Do = C', 'C  Am  F  G7  C'), fresh)).toEqual({
      title: 'Lagu Pagi',
      artist: 'Band Contoh',
      key: { name: 'C', label: 'dari teks (Do = C)', fromText: true },
      suggestion: null,
      capo: 2,
    });
  });

  it('tidak menimpa judul dan artis yang sudah diisi', () => {
    const plan = planAutofill(page('Do = C', 'C  F  G  C'), { ...fresh, title: 'Punyaku', artist: 'Aku' });
    expect(plan.title).toBeNull();
    expect(plan.artist).toBeNull();
  });

  it('menebak dari chord kalau tidak ada kunci tertulis', () => {
    expect(planAutofill(page('', 'C  Am  F  G7  C'), fresh).key).toEqual({
      name: 'C', label: 'ditebak dari chord · yakin', fromText: false,
    });
    expect(planAutofill(page('', 'C  G  Am  F'), fresh).key?.label).toBe('ditebak dari chord · kurang yakin');
  });

  it('menyarankan kunci tebakan yang yakin kalau berbeda dari teks', () => {
    const plan = planAutofill(page('Do = C', 'G  C  D  G'), fresh);
    expect(plan.key?.name).toBe('C');
    expect(plan.suggestion).toBe('G');
  });

  it('tidak menyarankan kalau tebakan kurang yakin', () => {
    expect(planAutofill(page('Do = F', 'C  G  Am  F'), fresh).suggestion).toBeNull();
  });

  it.each([
    ['lagu lama', { isNew: false }],
    ['kunci sudah dipilih pengguna', { keyTouched: true }],
  ])('tidak mengubah kunci: %s', (_name, patch) => {
    const plan = planAutofill(page('Do = C', 'C  F  G  C'), { ...fresh, ...patch });
    expect(plan.key).toBeNull();
    expect(plan.suggestion).toBeNull();
  });

  it('tebakan tidak menimpa kunci dari teks saat dibersihkan ulang', () => {
    const plan = planAutofill(cleanPastedSong('G  C  D  G\nLirik lagu ini'), { ...fresh, keyFromText: true });
    expect(plan.key).toBeNull();
  });
});

describe('describeCleaning', () => {
  const result = (removedBefore: number, removedAfter: number, removedInside: number): CleanResult => ({
    ok: true, content: '', header: [], removedBefore, removedAfter, removedInside,
  });

  it('menyebut jumlah baris yang dibuang', () => {
    expect(describeCleaning(result(6, 13, 2))).toBe(
      'Teks dibersihkan: 6 baris di awal, 13 di akhir, 2 di tengah dibuang.',
    );
    expect(describeCleaning(result(0, 3, 0))).toBe('Teks dibersihkan: 3 baris di akhir dibuang.');
    expect(describeCleaning(result(0, 0, 0))).toBe('Teks dibersihkan.');
  });
});
