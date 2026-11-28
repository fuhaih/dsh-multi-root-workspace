/** Owner-only guard for the directory authority. */
import assert from 'node:assert/strict';
const { ensureOwner } = await import('../operations.js');

const failures = [];
const check = (name, fn) => { try { fn(); } catch (error) { failures.push(`${name}: ${error.message}`); } };

check('owner calls carry no principal and pass', () => {
  assert.equal(ensureOwner(undefined), undefined);
});
check('an agent principal is refused', () => {
  assert.throws(() => ensureOwner({ kind: 'agent', id: 'a1' }), /只有本机用户/);
});
check('a remote peer principal is refused', () => {
  assert.throws(() => ensureOwner({ kind: 'remote', id: 'r1' }), /只有本机用户/);
});
check('the refusal carries a stable code', () => {
  try { ensureOwner({ kind: 'agent' }); } catch (error) { assert.equal(error.code, 'multi-root/owner-only'); }
});

console.log(JSON.stringify({ checks: 4, failures }, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
