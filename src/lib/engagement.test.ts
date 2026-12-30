import { expect, test } from 'bun:test';
import { describeExit, describeOffer } from './engagement';

const eq = (actual: unknown, expected: unknown) => expect(actual).toEqual(expected);

const PAGE = 'https://site.test/city/page';
const offer = (href: string, extra: object = {}) => describeOffer({ href, ...extra }, PAGE);

test('names the partner and placement of a paid link', () => {
  eq(offer('/go/angi?src=home_hero'), { partner: 'angi', placement: 'home_hero' });
  eq(offer('/go/Expedia?placement=top&src=other'), { partner: 'expedia', placement: 'top' });
  eq(offer('/go/angi?src=a', { data: { affiliatePlacement: 'card' } }), {
    partner: 'angi',
    placement: 'card',
  });
  eq(offer('https://www.amazon.com/dp/B0TEST?tag=site-20', { data: { amazonPlacement: 'gear' } }), {
    partner: 'amazon',
    placement: 'gear',
  });
  eq(offer('https://shop.test/item', { rel: 'sponsored noopener' }), {
    partner: 'shop.test',
    placement: 'direct',
  });
});

test('leaves ordinary links out of the offer counts', () => {
  eq(offer('/about'), null);
  eq(offer('/go/'), null);
  eq(offer('https://www.amazon.com/dp/B0TEST'), null);
  eq(offer('https://news.test/story', { rel: 'noopener' }), null);
  eq(offer('http://'), null);
});

test('reports contact taps without the number or address', () => {
  eq(describeExit({ href: 'tel:+14055550100' }, PAGE), {
    event: 'contact_click',
    properties: { method: 'phone' },
  });
  eq(describeExit({ href: 'mailto:someone@site.test' }, PAGE), {
    event: 'contact_click',
    properties: { method: 'email' },
  });
});

test('reports only unpaid links that leave the site as exits', () => {
  eq(describeExit({ href: 'https://www.hauler.test/quote?id=1' }, PAGE), {
    event: 'outbound_click',
    properties: { destination_host: 'hauler.test' },
  });
  eq(describeExit({ href: '/about' }, PAGE), null);
  eq(describeExit({ href: 'https://shop.test/item', rel: 'sponsored' }, PAGE), null);
  eq(describeExit({ href: 'javascript:void(0)' }, PAGE), null);
});
