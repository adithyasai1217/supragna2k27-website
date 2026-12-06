import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeHref } from '../src/site/routeHref.ts';

test('new-tab route URLs retain the deployment base and payment parameters', () => {
  for (const base of ['/supragna2k27-website/', 'supragna2k27-website']) {
    assert.equal(routeHref('/', base), '/supragna2k27-website/');
    assert.equal(routeHref('/events', base), '/supragna2k27-website/events');
    assert.equal(routeHref('/register?pass=1-day#form', base), '/supragna2k27-website/register?pass=1-day#form');
    assert.equal(routeHref('/supragna2k27-website/aboutus', base), '/supragna2k27-website/aboutus');
  }
});

test('root deployments, external assets and non-HTTP links remain intact', () => {
  for (const href of ['/events', '/register?pass=2-days', 'https://example.com', '//example.com', 'mailto:a@example.com', 'tel:123', 'upi://pay?am=300', '#section']) {
    assert.equal(routeHref(href, '/'), href);
    if (!href.startsWith('/') || href.startsWith('//')) assert.equal(routeHref(href, '/festival/'), href);
  }
});
