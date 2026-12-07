import test from 'node:test';
import assert from 'node:assert/strict';
import { networkContext, networkEntry } from '../src/network.js';
import { parseHash } from '../src/router.js';

const read = href => networkContext(parseHash(href));

test('the Shenzhen pilot connects recorded end states to the next galaxy', () => {
  assert.equal(read(networkEntry).galaxy.people.length, 2);
  const rex = read(`${networkEntry}/rex/next`);
  assert.equal(rex.next, true);
  assert.equal(rex.href, `${networkEntry}/rex`);
  assert.deepEqual(rex.following.map(galaxy => galaxy.id), ['housing', 'schooling']);
  assert.deepEqual(read('#/network/shenzhen/zmpy/next').following, []);
  const housing = read('#/network/housing/xiafeng/next');
  assert.deepEqual(housing.following.map(galaxy => galaxy.id), ['commute']);
  const commute = read('#/network/commute/feima/next');
  assert.deepEqual(commute.following, []);
  assert.equal(commute.galaxy.people.length, 2);
  assert.equal(read('#/network/housing/unknown'), null);
});
