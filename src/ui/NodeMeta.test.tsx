import {expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {NodeMeta} from './NodeMeta';

// The tile's inline form keeps only the facts it has, as badges joined by dots.
it('inlines only the facts a tile has', () => {
  const markup = renderToStaticMarkup(<NodeMeta meta={{protocol: 'vless', latency: '18 ms', tone: 'ok', ip: 'IPv4/6'}} />);
  expect(markup).toBe(
    '<span class="rp-node-meta"><span class="rp-node-meta-item proto">vless</span><span class="rp-node-meta-item latency ok">18 ms</span><span class="rp-node-meta-item ip">IPv4/6</span></span>'
  );
  const partial = renderToStaticMarkup(<NodeMeta meta={{protocol: 'anytls', latency: '不可用', tone: 'err'}} />);
  expect(partial).toBe(
    '<span class="rp-node-meta"><span class="rp-node-meta-item proto">anytls</span><span class="rp-node-meta-item latency err">不可用</span></span>'
  );
});

// A picker row keeps all three columns, so a row with no address family still leaves its placeholder cell in place and
// the protocol and latency columns line up with the rows above and below.
it('keeps three fixed columns in a picker row and fills an absent address family with a placeholder', () => {
  const markup = renderToStaticMarkup(<NodeMeta meta={{protocol: 'anytls', latency: '不可用', tone: 'err'}} columns />);
  expect(markup).toContain('class="rp-node-meta rp-node-meta-cols"');
  expect(markup).toContain('<span class="rp-node-meta-item proto">anytls</span>');
  expect(markup).toContain('<span class="rp-node-meta-item latency err">不可用</span>');
  expect(markup).toContain('<span class="rp-node-meta-item ip empty" aria-hidden="true">—</span>');
});

it('fills any missing column of a picker row so the grid never shifts', () => {
  const markup = renderToStaticMarkup(<NodeMeta meta={{ip: 'IPv6'}} columns />);
  expect(markup).toContain('<span class="rp-node-meta-item proto empty" aria-hidden="true">—</span>');
  expect(markup).toContain('<span class="rp-node-meta-item latency empty" aria-hidden="true">—</span>');
  expect(markup).toContain('<span class="rp-node-meta-item ip">IPv6</span>');
});

it('renders nothing when the node has no summary at all', () => {
  expect(renderToStaticMarkup(<NodeMeta meta={{}} columns />)).toBe('');
  expect(renderToStaticMarkup(<NodeMeta meta={{protocol: null, ip: null}} />)).toBe('');
});
