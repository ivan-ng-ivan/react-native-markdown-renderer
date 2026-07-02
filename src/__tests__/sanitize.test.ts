/* eslint-disable no-script-url -- intentional unsafe URLs under test */
import { describe, expect, it } from '@jest/globals';
import { isSafeUri } from '../sanitize';

describe('isSafeUri', () => {
  it('allows safe absolute schemes', () => {
    expect(isSafeUri('http://example.com')).toBe(true);
    expect(isSafeUri('https://example.com')).toBe(true);
    expect(isSafeUri('mailto:hi@example.com')).toBe(true);
    expect(isSafeUri('tel:+15550000')).toBe(true);
  });

  it('is case-insensitive for the scheme', () => {
    expect(isSafeUri('HTTPS://Example.com')).toBe(true);
  });

  it('allows relative URLs (no scheme)', () => {
    expect(isSafeUri('/path/to/page')).toBe(true);
    expect(isSafeUri('page.html')).toBe(true);
    expect(isSafeUri('#anchor')).toBe(true);
  });

  it('blocks javascript: and data: schemes', () => {
    expect(isSafeUri('javascript:alert(1)')).toBe(false);
    expect(isSafeUri('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafeUri('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUri('file:///etc/passwd')).toBe(false);
  });

  it('blocks obfuscated schemes with embedded control characters', () => {
    expect(isSafeUri('java\nscript:alert(1)')).toBe(false);
    expect(isSafeUri('  javascript:alert(1)')).toBe(false);
    expect(isSafeUri('java\tscript:alert(1)')).toBe(false);
  });

  it('handles null, undefined, and empty input', () => {
    expect(isSafeUri(null)).toBe(false);
    expect(isSafeUri(undefined)).toBe(false);
    expect(isSafeUri('')).toBe(false);
    expect(isSafeUri('   ')).toBe(false);
  });
});
