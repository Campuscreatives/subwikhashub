// A quick smoke test for the feedback API's routing and token rules.
//
// It does NOT need Firebase: the checks below are the ones that decide what
// a visitor can and cannot do, and they are all pure functions.
//
//   node scripts/feedback-check.mjs
import handler from '../api/feedback.js';
import {
  checkRequest,
  generateFeedbackToken,
  hashFeedbackToken,
} from '../src/lib/server/feedbackRequests.js';
import { FEEDBACK_REQUEST_STATUS } from '../src/lib/feedback.js';

let failures = 0;
function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures++;
    console.log(`  FAIL ${label}${detail ? ` - ${detail}` : ''}`);
  }
}

function mockRes() {
  const res = {
    statusCode: 0,
    body: null,
    headers: {},
    status(code) { res.statusCode = code; return res; },
    json(payload) { res.body = payload; return res; },
    send(payload) { res.body = payload; return res; },
    setHeader(name, value) { res.headers[name] = value; },
  };
  return res;
}

// ── 1. The routing table ──────────────────────────────────────────────────
console.log('\nRouting');
{
  const res = mockRes();
  await handler({ method: 'GET', query: { action: 'nonsense' }, headers: {} }, res);
  check('an unknown action returns 404', res.statusCode === 404, `got ${res.statusCode}`);
  check('the 404 body is JSON with ok:false', res.body && res.body.ok === false);
}
{
  const res = mockRes();
  await handler({ method: 'GET', query: {}, headers: {} }, res);
  check('a missing action returns 404', res.statusCode === 404, `got ${res.statusCode}`);
}
{
  const res = mockRes();
  await handler({ method: 'GET', query: { action: 'admin.list' }, headers: {} }, res);
  check('an admin action without a token returns 401', res.statusCode === 401, `got ${res.statusCode}`);
}
{
  const res = mockRes();
  await handler({ method: 'POST', query: { action: 'admin.request' }, headers: {} }, res);
  check('an admin POST without a token returns 401', res.statusCode === 401, `got ${res.statusCode}`);
}
{
  const res = mockRes();
  await handler({ method: 'PATCH', query: { action: 'admin.status', ref: 'FB-ABC123' }, headers: {} }, res);
  check('an admin PATCH without a token returns 401', res.statusCode === 401, `got ${res.statusCode}`);
}
{
  const res = mockRes();
  await handler({ method: 'DELETE', query: { action: 'admin.delete', ref: 'FB-ABC123' }, headers: {} }, res);
  check('an admin DELETE without a token returns 401', res.statusCode === 401, `got ${res.statusCode}`);
}

// ── 2. The token rules ────────────────────────────────────────────────────
console.log('\nTokens');
{
  const token = generateFeedbackToken();
  check('a token is long and unguessable', token.length >= 40, `length ${token.length}`);
  check('two tokens differ', token !== generateFeedbackToken());
  check('the hash is not the token', hashFeedbackToken(token) !== token);
  check('the hash is stable', hashFeedbackToken(token) === hashFeedbackToken(token));
  check('the hash is 64 hex characters', /^[0-9a-f]{64}$/.test(hashFeedbackToken(token)));
  check('a different token hashes differently', hashFeedbackToken(token) !== hashFeedbackToken(`${token}x`));
}

console.log('\nA token that may be used');
{
  const request = {
    orderId: 'SUB-1',
    status: FEEDBACK_REQUEST_STATUS.SENT,
    expiresAt: new Date(Date.now() + 86400000),
  };
  check('a sent, unexpired token is valid', checkRequest(request).valid === true);
}

console.log('\nA token that may NOT be used');
{
  check('a missing request is invalid', checkRequest(null).valid === false);
  check(
    'a revoked request is invalid',
    checkRequest({ status: FEEDBACK_REQUEST_STATUS.REVOKED, expiresAt: new Date(Date.now() + 86400000) }).valid === false,
  );
  check(
    'an already-submitted request is invalid',
    checkRequest({ status: FEEDBACK_REQUEST_STATUS.SUBMITTED, expiresAt: new Date(Date.now() + 86400000) }).valid === false,
  );
  const expired = checkRequest({ status: FEEDBACK_REQUEST_STATUS.SENT, expiresAt: new Date(Date.now() - 1000) });
  check('an expired request is invalid', expired.valid === false);
  check('the expiry says why', /expired/i.test(expired.reason || ''), expired.reason);
}

console.log(failures === 0 ? '\nAll feedback checks passed.\n' : `\n${failures} check(s) FAILED.\n`);
process.exit(failures === 0 ? 0 : 1);
