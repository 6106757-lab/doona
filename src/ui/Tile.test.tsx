import {expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {NodeTile, ValueTile} from './Tile';

const body = (inner: string) => `<div class="rp-tile-body" data-pack="tile">${inner}</div>`;

it('shows the value and its sparkline, or the status in the sparkline’s place', () => {
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={<i />} />)).toBe(body('<span class="rp-tile-val">4%</span><span class="rp-spark"><i></i></span>'));
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={false} />)).toBe(body('<span class="rp-tile-val">4%</span>'));
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={<i />} status={<b />} />)).toBe(body('<span class="rp-tile-val">4%</span><b></b>'));
});

it('places the sparkline’s facts after it, and only with it', () => {
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={<i />} facts={<dl />} />)).toBe(
    body('<span class="rp-tile-val">4%</span><span class="rp-spark"><i></i></span><dl></dl>')
  );
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={false} facts={<dl />} />)).toBe(body('<span class="rp-tile-val">4%</span>'));
  expect(renderToStaticMarkup(<ValueTile value="4%" spark={<i />} facts={<dl />} status={<b />} />)).toBe(body('<span class="rp-tile-val">4%</span><b></b>'));
});

it('shows its children alone until the value is known', () => {
  expect(renderToStaticMarkup(<ValueTile value="4%">Loading</ValueTile>)).toBe(body('Loading'));
  expect(renderToStaticMarkup(<ValueTile value="4%">{false}</ValueTile>)).toBe(body('<span class="rp-tile-val">4%</span>'));
});

it('keeps a node tile compact while showing its protocol, IP families and member mark', () => {
  const markup = renderToStaticMarkup(
    <NodeTile name="hk-01" nodeName status={{text: '84 ms', tone: 'ok'}} description="harbor" protocol="vless" ip="IPv4/6" mark="TCP" />
  );
  expect(markup).toContain('rp-node-desc');
  expect(markup).toContain('>harbor</span>');
  expect(markup).toContain('rp-node-meta');
  expect(markup).toContain('rp-node-meta-item proto">vless');
  expect(markup).toContain('rp-node-meta-item ip">IPv4/6');
  expect(markup).toContain('class="cur">TCP</span>');
  expect(markup).toContain('class="ms ok">84 ms</span>');
  // A group member has neither protocol nor family and leaves the summary out.
  const group = renderToStaticMarkup(<NodeTile name="auto" nodeName={false} status={{text: '', badge: 'Group'}} description=" " />);
  expect(group).not.toContain('rp-node-meta');
});
