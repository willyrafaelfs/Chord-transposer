import { describe, expect, it } from 'vitest';

// Test contoh (Fase 0): memastikan Vitest terpasang dan `npm test` jalan.
// Test sungguhan untuk src/core/ ditambahkan mulai Fase 1.
describe('setup', () => {
  it('menjalankan Vitest', () => {
    expect(1 + 1).toBe(2);
  });
});
