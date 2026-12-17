import { describe, expect, it } from 'vitest';
import { analyzeQuality } from '../src/core/quality';

describe('analyzeQuality — contoh §7.1 (03-ATURAN-MUSIK.md)', () => {
  it.each([
    ['m7', 'minor', 'perfect', 'm'],
    ['maj7', 'major', 'perfect', ''],
    ['m7b5', 'minor', 'dim', 'dim'],
    ['7(#9)', 'major', 'perfect', ''],
    ['add9', 'major', 'perfect', ''],
    ['sus4', 'sus4', 'perfect', 'sus4'],
  ])('%s → %s / %s / core "%s"', (quality, third, fifth, core) => {
    const info = analyzeQuality(quality);
    expect(info.third).toBe(third);
    expect(info.fifth).toBe(fifth);
    expect(info.coreQuality).toBe(core);
  });
});

describe('analyzeQuality — third', () => {
  it.each([
    ['', 'major'],
    ['sus2', 'sus2'],
    ['7sus2', 'sus2'],
    ['sus4', 'sus4'],
    ['sus', 'sus4'],
    ['7sus4', 'sus4'],
    ['5', 'none'],
    ['dim', 'minor'],
    ['dim7', 'minor'],
    ['°', 'minor'],
    ['ø', 'minor'],
    ['ø7', 'minor'],
    ['m', 'minor'],
    ['min7', 'minor'],
    ['mmaj7', 'minor'],
    ['maj7', 'major'],
    ['M7', 'major'],
    ['-', 'minor'],
    ['-7', 'minor'],
    ['7-9', 'major'],
    ['7', 'major'],
    ['aug', 'major'],
    ['+', 'major'],
  ])('"%s" → %s', (quality, third) => {
    expect(analyzeQuality(quality).third).toBe(third);
  });
});

describe('analyzeQuality — fifth', () => {
  it.each([
    ['', 'perfect'],
    ['dim', 'dim'],
    ['°7', 'dim'],
    ['7b5', 'dim'],
    ['m7b5', 'dim'],
    ['ø', 'dim'],
    ['aug', 'aug'],
    ['+', 'aug'],
    ['7#5', 'aug'],
    ['7(#9)', 'perfect'],
    ['7b9', 'perfect'],
    ['-7', 'perfect'],
  ])('"%s" → %s', (quality, fifth) => {
    expect(analyzeQuality(quality).fifth).toBe(fifth);
  });
});

describe('analyzeQuality — coreQuality', () => {
  it.each([
    ['', ''],
    ['7', ''],
    ['M7', ''],
    ['m', 'm'],
    ['min', 'm'],
    ['m7', 'm'],
    ['-7', 'm'],
    ['dim', 'dim'],
    ['dim7', 'dim'],
    ['°', 'dim'],
    ['ø7', 'dim'],
    ['aug', 'aug'],
    ['+', 'aug'],
    ['7#5', 'aug'],
    ['sus2', 'sus2'],
    ['sus', 'sus4'],
    ['7sus4', 'sus4'],
    ['5', '5'],
    // kombinasi lain → kualitas asli apa adanya
    ['7b5', '7b5'],
    ['m#5', 'm#5'],
  ])('"%s" → "%s"', (quality, core) => {
    expect(analyzeQuality(quality).coreQuality).toBe(core);
  });
});

describe('analyzeQuality — extensions', () => {
  it.each<[string, string[]]>([
    // contoh di §7.1
    ['m7', ['7']],
    ['maj7', ['maj7']],
    ['m7b5', ['7', 'b5']],
    ['7(#9)', ['7', '#9']],
    ['add9', ['add9']],
    ['6', ['6']],
    ['7sus4', ['7']],
    ['sus4', []],
    ['5', []],
    ['dim7', ['7']],
    // lainnya
    ['', []],
    ['m', []],
    ['M7', ['M7']],
    ['Δ7', ['Δ7']],
    ['Δ', ['Δ']],
    ['^7', ['^7']],
    ['mmaj7', ['maj7']],
    ['min7', ['7']],
    ['-7', ['7']],
    ['7-9', ['7', '9']],
    ['aug', []],
    ['+7', ['7']],
    ['ø7', ['7']],
    ['7(b9,#11)', ['7', 'b9', '#11']],
    ['9sus4', ['9']],
    ['add9(no3)', ['add9']],
    ['7omit5', ['7']],
    ['m11', ['11']],
  ])('"%s" → %j', (quality, extensions) => {
    expect(analyzeQuality(quality).extensions).toEqual(extensions);
  });
});
