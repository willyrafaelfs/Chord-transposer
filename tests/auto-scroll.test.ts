import { describe, expect, it } from 'vitest';
import { MAX_FRAME_MS, scrollStep } from '../src/ui/platform/auto-scroll';

describe('scrollStep', () => {
  it('kecepatan px/detik × waktu frame', () => {
    expect(scrollStep(20, 50)).toBe(1);
    expect(scrollStep(80, 100)).toBe(8);
    expect(scrollStep(30, 16)).toBeCloseTo(0.48);
  });

  it('frame panjang (tab tersembunyi, HP sibuk) dibatasi supaya tidak melompat', () => {
    expect(scrollStep(20, 5000)).toBe(scrollStep(20, MAX_FRAME_MS));
  });

  it('waktu negatif / kecepatan 0 → tidak bergerak', () => {
    expect(scrollStep(20, -5)).toBe(0);
    expect(scrollStep(0, 16)).toBe(0);
  });
});
