import { Throttle } from '@nestjs/throttler';

/** Stricter limit for login / register: 10 requests per 60 seconds per IP. */
export const AuthThrottle = () =>
  Throttle({ default: { limit: 10, ttl: 60_000 } });
