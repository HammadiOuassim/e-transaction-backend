import { randomUUID } from 'node:crypto';

/** @nestjs/typeorm calls globalThis.crypto.randomUUID() (available globally in Node 19+). */
if (typeof globalThis.crypto?.randomUUID !== 'function') {
  const prev = (globalThis as unknown as { crypto?: object }).crypto;
  (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto = {
    ...prev,
    randomUUID: () => randomUUID(),
  };
}
