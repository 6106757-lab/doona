import {expect, it} from 'vitest';
import {translate, type Translator} from '../../i18n';
import {nodeFixtures} from '../../../mock/fixtures';
import type {Node, Provider} from '../../api/model';
import {groupBySource, healthStatus, memberSections, nodeGroupTitle, nodeMeta, nodeSourceOf} from './groupText';

const t: Translator = (key, params) => translate('en', key, params);
it.each([
  ['healthy', {state: 'healthy', latency_ms: 84}, {text: '84 ms', tone: 'ok'}],
  ['unavailable', {state: 'unavailable', latency_ms: null}, {text: 'Unavailable', tone: 'err'}],
  ['unknown', {state: 'unknown', latency_ms: null}, {text: '—'}],
  ['undefined', undefined, {text: '—'}]
] as const)('shows the health status for %s', (_, health, expected) => {
  expect(healthStatus(health, t)).toEqual(expected);
});

const provider = (id: string, name: string, kind: Provider['kind']): Provider => ({
  id,
  name,
  kind,
  url_redacted: null,
  node_count: 0,
  updated_at: null,
  expires_at: null,
  traffic: null,
  status: 'ok',
  last_error: null
});
const node = (name: string, provider_id: string | null, protocol: Node['protocol'], subscription_tag: string | null = null): Node => ({
  id: name,
  name,
  protocol,
  provider_id,
  subscription_tag,
  group_ids: [],
  health: []
});

it('classifies node rows into built-in, provider and unattributed sections and keeps provider order', () => {
  const providers = [provider('sub', 'harbor', 'subscription'), provider('inline', 'config.dae', 'inline')];
  const items = [
    {name: 'a', ...nodeSourceOf(node('a', 'sub', 'vless', 'harbor'), providers, t)},
    {name: 'x', ...nodeSourceOf(node('x', null, 'direct'), providers, t)},
    {name: 'i', ...nodeSourceOf(node('i', 'inline', 'trojan'), providers, t)},
    {name: 'u', ...nodeSourceOf(node('u', null, 'vless'), providers, t)},
    {name: 'b', ...nodeSourceOf(node('b', 'sub', 'anytls', 'harbor'), providers, t)}
  ];
  const groups = groupBySource(items, t);
  expect(groups.map(group => [group.id, nodeGroupTitle(group, t), group.items.map(item => item.name)])).toEqual([
    ['builtin', 'Built-in', ['x']],
    ['sub', 'Nodes from harbor', ['a', 'b']],
    ['inline', 'Nodes from config.dae', ['i']],
    ['unattributed', 'Unattributed', ['u']]
  ]);
  // A node whose provider is not in the list keeps its provider id and subscription tag as its section.
  expect(nodeSourceOf(node('gone', 'missing', 'vless', 'old-tag'), providers, t)).toEqual({sourceId: 'missing', sourceTitle: 'old-tag'});
  expect(nodeSourceOf(node('gone', 'missing', 'vless'), providers, t)).toEqual({sourceId: 'missing', sourceTitle: 'missing'});
});

it('summarizes a node with its protocol, latency and address families for picker rows', () => {
  const {nodes} = nodeFixtures(0);
  const hk = nodes.find(item => item.name === 'hk-01')!;
  expect(nodeMeta(hk, t)).toEqual({protocol: 'vless', latency: '84 ms', tone: 'ok', ip: 'IPv4/6'});
  const v4 = nodes.find(item => item.name === 'sg-01')!;
  expect(nodeMeta(v4, t)).toMatchObject({protocol: 'trojan', tone: 'ok', ip: 'IPv4'});
});

it('splits default members into groups and provider sections with each node row meta', () => {
  const members = [
    {name: 'relay', nodeName: false, status: {text: '', badge: t('ui.group')}},
    {
      name: 'a',
      nodeName: true,
      status: {text: '18 ms', tone: 'ok' as const},
      protocol: 'vless',
      ip: 'IPv4/6' as const,
      sourceId: 'sub',
      sourceTitle: 'harbor'
    },
    {
      name: 'c',
      nodeName: true,
      status: {text: t('ui.unavailable'), tone: 'err' as const},
      protocol: 'anytls',
      sourceId: 'inline',
      sourceTitle: 'config.dae'
    }
  ];
  const sections = memberSections(members, [], t);
  expect(sections.map(section => [section.title, section.items.map(item => item.label)])).toEqual([
    [undefined, ['None']],
    ['Groups', ['relay']],
    ['Nodes from harbor', ['a']],
    ['Nodes from config.dae', ['c']]
  ]);
  const harbor = sections.find(section => section.title === 'Nodes from harbor')!;
  expect(harbor.items[0]).toMatchObject({
    nodeName: true,
    meta: {protocol: 'vless', latency: '18 ms', tone: 'ok', ip: 'IPv4/6'}
  });
  expect(harbor.items[0].keywords).toContain('vless');
  expect(harbor.items[0].keywords).toContain('IPv4/6');
});
