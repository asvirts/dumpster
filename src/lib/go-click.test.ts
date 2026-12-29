import { describe, expect, test } from 'bun:test';
import { shouldPostGoClick } from './go-click';

const PAGE = 'https://findadumpster.net/guides';
const click = {
  isTrusted: true,
  defaultPrevented: false,
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};

describe('shouldPostGoClick', () => {
  test('posts a plain visitor click on a /go/ link', () => {
    expect(shouldPostGoClick(click, '/go/angi?src=guide', PAGE)).toBe(true);
    expect(shouldPostGoClick(click, new URL('/go/angi?src=guide', PAGE).href, PAGE)).toBe(true);
  });

  test('leaves scripted, handled, modified and non-primary clicks alone', () => {
    const others = [
      { isTrusted: false },
      { defaultPrevented: true },
      { button: 1 },
      { metaKey: true },
      { ctrlKey: true },
      { shiftKey: true },
      { altKey: true },
    ];
    for (const other of others) {
      expect(shouldPostGoClick({ ...click, ...other }, '/go/angi?src=guide', PAGE)).toBe(false);
    }
  });

  test('ignores links that are not same-origin /go/ links', () => {
    for (const href of [null, '', '/about', '/golf', 'https://example.com/go/angi', 'http://[']) {
      expect(shouldPostGoClick(click, href, PAGE)).toBe(false);
    }
  });
});
