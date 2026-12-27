import { expect, it } from 'vitest';
import { isPhone } from '../src/ui/device';

it('ტელეფონი ტაბლეტისა და ლეპტოპისგან განსხვავდება', () => {
  for (const [w, h] of [[360, 800], [393, 852], [430, 932], [932, 430]]) expect(isPhone(true, w, h)).toBe(true);
  for (const [w, h] of [[600, 960], [744, 1133], [768, 1024], [1280, 800]]) expect(isPhone(true, w, h)).toBe(false);
  // ლეპტოპი მაუსით, მასშტაბი 150%
  expect(isPhone(false, 910, 512)).toBe(false);
});
