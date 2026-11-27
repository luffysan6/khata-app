import { monotonicFactory, type PRNG } from 'ulidx';

const safePrng: PRNG = () => {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buffer = new Uint8Array(1);
    cryptoObj.getRandomValues(buffer);
    return buffer[0] / 256;
  }
  return Math.random();
};

const generateMonotonicUlid = monotonicFactory(safePrng);

/**
 * Generates a sortable ULID string for database primary keys.
 */
export function createId(seedTime?: number): string {
  return generateMonotonicUlid(seedTime);
}
