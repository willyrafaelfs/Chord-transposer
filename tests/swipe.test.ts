import { describe, expect, it } from 'vitest';
import { SWIPE_MIN_PX, shouldBlockBrowserSwipe, swipeDirection } from '../src/ui/swipe';

const edges = { atLeftEdge: true, atRightEdge: true };

describe('swipeDirection (geser > 80px pindah lagu, 05-UI-UX §4)', () => {
  it('geser ke kiri → lagu berikutnya, ke kanan → sebelumnya', () => {
    expect(swipeDirection(-120, 10, edges)).toBe('next');
    expect(swipeDirection(120, -10, edges)).toBe('prev');
  });

  it('harus lebih dari 80px', () => {
    expect(SWIPE_MIN_PX).toBe(80);
    expect(swipeDirection(-80, 0, edges)).toBeNull();
    expect(swipeDirection(-81, 0, edges)).toBe('next');
  });

  it('gerakan yang lebih banyak vertikal (scroll lagu) bukan swipe', () => {
    expect(swipeDirection(-120, 70, edges)).toBeNull();
    expect(swipeDirection(-120, 50, edges)).toBe('next');
  });

  it('baris panjang yang masih bisa digeser horizontal didahulukan', () => {
    expect(swipeDirection(-120, 0, { atLeftEdge: true, atRightEdge: false })).toBeNull();
    expect(swipeDirection(120, 0, { atLeftEdge: false, atRightEdge: true })).toBeNull();
    expect(swipeDirection(120, 0, { atLeftEdge: true, atRightEdge: false })).toBe('prev');
  });
});

describe('shouldBlockBrowserSwipe (cegah gestur "kembali" browser)', () => {
  it('gerakan horizontal di tepi → ditahan', () => {
    expect(shouldBlockBrowserSwipe(30, 2, edges)).toBe(true);
    expect(shouldBlockBrowserSwipe(-30, 2, edges)).toBe(true);
  });

  it('gerakan kecil atau vertikal (scroll lagu) → tidak ditahan', () => {
    expect(shouldBlockBrowserSwipe(8, 0, edges)).toBe(false);
    expect(shouldBlockBrowserSwipe(30, 40, edges)).toBe(false);
  });

  it('baris panjang masih bisa digeser ke arah itu → tidak ditahan', () => {
    expect(shouldBlockBrowserSwipe(30, 0, { atLeftEdge: false, atRightEdge: true })).toBe(false);
    expect(shouldBlockBrowserSwipe(-30, 0, { atLeftEdge: true, atRightEdge: false })).toBe(false);
  });
});
