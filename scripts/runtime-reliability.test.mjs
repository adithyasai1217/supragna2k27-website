import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bounded } from '../src/runtime/loading.ts';
import { routeLocation } from '../src/runtime/location.ts';
import { publicUrl, siteUrl } from '../config/site.mjs';
test('route identity preserves search/hash and strips only the deployment prefix', () => {
  for (const base of ['/', '/supragna2k27-website/']) {
    assert.equal(routeLocation(base + 'register/?school=engineering#form', base).href, '/register?school=engineering#form');
    assert.equal(routeLocation('/register', base).search, '');
    assert.equal(routeLocation('/register?school=science', base).search, '?school=science');
    assert.equal(routeLocation('/register#form', base).hash, '#form');
    assert.equal(routeLocation('/register/', base).pathname, '/register');
  }
  assert.equal(routeLocation('/festival-other/events','/festival/').pathname,'/festival-other/events');
  assert.throws(() => routeLocation('https://example.com/events'));
});
test('a stalled load times out and late results cannot resettle it', async () => {
  await assert.rejects(bounded(new Promise(() => {}), 10), /timed out/);
  assert.equal(await bounded(Promise.resolve('ready'), 100), 'ready');
  await assert.rejects(bounded(Promise.reject(new Error('offline')),100), /offline/);
});
test('aborted and already-aborted transactions stop immediately', async () => {
  const controller = new AbortController();
  const work = bounded(new Promise(() => {}), 1000, controller.signal);
  controller.abort();
  await assert.rejects(work, {name:'AbortError'});
  await assert.rejects(bounded(Promise.resolve('stale'), 1000, controller.signal), {name:'AbortError'});
});
test('site configuration supports official, custom and repository URLs without double prefixes', () => {
  assert.equal(publicUrl('events'), 'https://supragna2k27.in/events');
  assert.equal(publicUrl('/events/', 'https://adithyasai1217.github.io/supragna2k27-website/'), 'https://adithyasai1217.github.io/supragna2k27-website/events');
  assert.equal(publicUrl('/', 'https://example.com/'), 'https://example.com/');
  for(const value of ['javascript:alert(1)', 'https://name:secret@example.com', 'https://example.com/?key=x']) assert.throws(()=>siteUrl(value));
});
