import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  signAuthToken,
  verifyAuthToken
} from '../src/services/authService.js';

test('hashes and verifies passwords using salted scrypt', () => {
  const hash = hashPassword('nexus-secret-123');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('nexus-secret-123', hash), true);
  assert.equal(verifyPassword('wrong-password', hash), false);
});

test('signs and verifies auth tokens and rejects tampered or expired tokens', () => {
  const token = signAuthToken({
    userId: 'u-1',
    email: 'manager@nexusflow.io',
    name: 'Floor Manager',
    role: 'Floor Manager'
  });

  const claims = verifyAuthToken(token);
  assert.equal(claims.userId, 'u-1');
  assert.equal(claims.email, 'manager@nexusflow.io');

  const tampered = `${token.slice(0, -2)}xx`;
  assert.throws(() => verifyAuthToken(tampered), /Invalid authentication token signature/);

  const expired = signAuthToken({ userId: 'u-1' }, -10);
  assert.throws(() => verifyAuthToken(expired), /expired/);
});
