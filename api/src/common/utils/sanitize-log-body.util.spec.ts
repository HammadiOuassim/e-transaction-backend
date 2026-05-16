import { sanitizeLogBody } from './sanitize-log-body.util';

describe('sanitizeLogBody', () => {
  it('redacts password fields', () => {
    expect(
      sanitizeLogBody({ email: 'a@b.com', password: 'secret123' }),
    ).toEqual({ email: 'a@b.com', password: '[REDACTED]' });
  });

  it('leaves non-sensitive fields unchanged', () => {
    expect(sanitizeLogBody({ amount: 10, type: 'deposit' })).toEqual({
      amount: 10,
      type: 'deposit',
    });
  });
});
