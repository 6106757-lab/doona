import type {ConfigSource, Group, HealthObservation, Node, Provider} from '../../api/model';
import {isWritableName, nestedIn, readGroupEntries, type GroupEntry} from '../../dae/groups';
import {unquote} from '../../dae/text';
import {builtinOutboundNames, isBuiltinOutbound} from '../../dae/vocab';
import {formatLatency} from '../../i18n/format';
import type {Key, Translator} from '../../i18n';
import {latencyTone, type NodeStatus} from '../../ui/ui';
import type {SearchItem, SearchSection} from '../../ui/SearchSelect';
import type {NodeMetaData} from '../../ui/NodeMeta';
import {manualPolicy} from './policyText';
import {errorText} from '../../api/error';
import {healthMillis, ipSupport, preferredObservation, type IpSupport} from '../../api/selectors';
export const groupConfigLabels = {
  default_member_id: 'policy.cfg.defaultMember',
  final_outbound: 'policy.cfg.finalOutbound',
  detour: 'policy.cfg.detour',
  check_url: 'policy.cfg.checkUrl',
  check_interval: 'policy.cfg.checkInterval',
  tolerance: 'policy.cfg.tolerance',
  idle_timeout: 'policy.cfg.idleTimeout',
  interrupt_connections: 'policy.cfg.interruptConnections'
} as const satisfies Record<string, Key>;
// The default member and final outbound, which the edit dialog offers under the filters when the backend lists them as
// writable. The file names both by tag: a member's name, and a node, group, direct or block. honk reads the default
// member only under manual selection, so it follows `policy`, the one the dialog has selected.
const routeFieldOrder = ['default_member_id', 'final_outbound', 'detour'] as const;
export type RouteField = (typeof routeFieldOrder)[number];
export const routeFields = (g: Group | undefined, policy: string | null): RouteField[] =>
  g ? routeFieldOrder.filter(field => g.capabilities.mutable_config.includes(field) && (field !== 'default_member_id' || manualPolicy(policy))) : [];
// Picker ids carry the value behind a prefix, so None cannot collide with a name.
export const routeChoiceId = (value: string | null) => (value === null ? 'none' : `=${value}`);
export const routeChoiceValue = (id: string) => (id.startsWith('=') ? id.slice(1) : null);
// A value as the file writes it, read back without its quotes.
export const routeValue = (written: string | null) => (written === null ? null : unquote(written));
// A changed name must be one the file can hold; one read from the file is written back as it was.
export const routeWritable = (value: string | null, written: string | null) => value === null || value === routeValue(written) || isWritableName(value);

// What a final outbound can name, from what the page already reads: every group, every node with its latency, protocol,
// address families and provider source, and the groups each declared group points at through `group(...)` filters and
// its own `final`.
export type OutboundNode = {
  name: string;
  tcp?: number;
  alive?: boolean;
  protocol?: string | null;
  ip?: IpSupport;
  sourceId?: string;
  sourceTitle?: string;
  builtin?: boolean;
};
export type OutboundCatalogue = {groups: string[]; nodes: OutboundNode[]; links: ReadonlyMap<string, string[]>};
export function outboundLinks(owners: ReadonlyMap<string, GroupOwner>): Map<string, string[]> {
  const links = new Map<string, string[]>();
  for (const [name, owner] of owners) {
    if (owner === 'ambiguous') continue;
    const final = routeValue(owner.entry.final);
    links.set(name, [...nestedIn(owner.entry), ...(final ? [final] : [])]);
  }
  return links;
}
// The groups a final outbound of `name` must not name: the group itself, and every group that leads back to it through
// nesting or finals, which honk would resolve in a cycle and fail closed.
export function finalExcluded(name: string, links: ReadonlyMap<string, string[]>): Set<string> {
  const back = new Map<string, string[]>();
  for (const [from, targets] of links)
    for (const to of targets) {
      const parents = back.get(to);
      if (parents) parents.push(from);
      else back.set(to, [from]);
    }
  const excluded = new Set([name]);
  const queue = [name];
  while (queue.length) {
    for (const from of back.get(queue.pop()!) ?? []) {
      if (excluded.has(from)) continue;
      excluded.add(from);
      queue.push(from);
    }
  }
  return excluded;
}

const noneFirst = (values: SearchItem[], held: Array<string | null>, t: Translator): SearchSection => ({
  id: 'none',
  // A value outside the lists, such as a tag the file names that is gone, stays choosable after None.
  items: [
    {id: routeChoiceId(null), label: t('ui.none')},
    ...[...new Set(held)]
      .filter((value): value is string => value !== null && !values.some(item => item.id === routeChoiceId(value)))
      .map(value => ({id: routeChoiceId(value), label: value}))
  ]
});
// Keeps the first of each name: the picker's ids are names, and honk resolves a repeated name to its first declaration.
function firstOfEach<T>(items: T[], name: (item: T) => string, taken = new Set<string>()): T[] {
  return items.filter(item => {
    const key = name(item);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  });
}
const nodeTone = (node: {tcp?: number; alive?: boolean}) => (node.alive === false ? 'err' : node.tcp === undefined ? undefined : latencyTone(node.tcp));

// The source a node belongs to for a picker's sections: its built-in outbound, its provider, or unattributed.
export type NodeSource = {sourceId: string; sourceTitle: string; builtin?: boolean};
export function nodeSourceOf(node: Pick<Node, 'provider_id' | 'protocol' | 'subscription_tag'>, providers: readonly Provider[], t: Translator): NodeSource {
  if (!node.provider_id && isBuiltinOutbound(node.protocol)) return {sourceId: 'builtin', sourceTitle: t('policy.pickBuiltin'), builtin: true};
  const provider = node.provider_id ? providers.find(item => item.id === node.provider_id) : undefined;
  if (provider) return {sourceId: provider.id, sourceTitle: provider.name};
  if (node.provider_id) return {sourceId: node.provider_id, sourceTitle: node.subscription_tag ?? node.provider_id};
  return {sourceId: 'unattributed', sourceTitle: t('nodes.kind.unattributed')};
}
// A node row's compact summary, as the group's tile and every node picker show it.
export function nodeMeta(node: Pick<Node, 'protocol' | 'health'>, t: Translator): NodeMetaData {
  const status = healthStatus(preferredObservation(node.health), t);
  return {protocol: node.protocol, latency: status.text, tone: status.tone, ip: ipSupport(node.health)};
}
export type Sourced = {sourceId?: string; sourceTitle?: string; builtin?: boolean};
export type SourceGroup<T> = {id: string; title: string; items: T[]};
// Group picker rows by where they come from, keeping the order they arrived in: built-ins first, then each provider's
// section, then unattributed nodes last.
export function groupBySource<T extends Sourced>(items: readonly T[], t: Translator): SourceGroup<T>[] {
  const groups = new Map<string, SourceGroup<T>>();
  for (const item of items) {
    const id = item.builtin ? 'builtin' : (item.sourceId ?? 'unattributed');
    const title = item.builtin ? t('policy.pickBuiltin') : (item.sourceTitle ?? t('nodes.kind.unattributed'));
    const group = groups.get(id);
    if (group) group.items.push(item);
    else groups.set(id, {id, title, items: [item]});
  }
  const rank = (id: string) => (id === 'builtin' ? 0 : id === 'unattributed' ? 2 : 1);
  return [...groups.values()].sort((a, b) => rank(a.id) - rank(b.id));
}
export function nodeGroupTitle(group: Pick<SourceGroup<unknown>, 'id' | 'title'>, t: Translator): string {
  if (group.id === 'builtin') return t('policy.pickBuiltin');
  if (group.id === 'unattributed') return t('nodes.kind.unattributed');
  return t('policy.pickNodesFrom', {name: group.title});
}

// The final outbound's choices in sections: None, then direct and block, the groups that close no cycle, and the nodes
// with their protocol, latency and address families, grouped by the subscription or provider they come from.
// `held`: the values the dialog opened with and holds now.
export function finalSections(name: string, catalogue: OutboundCatalogue, held: Array<string | null>, t: Translator): SearchSection[] {
  const excluded = finalExcluded(name, catalogue.links);
  const taken = new Set([...builtinOutboundNames, ...catalogue.groups]);
  const builtin = builtinOutboundNames.map(value => ({id: routeChoiceId(value), label: value}));
  const groups = catalogue.groups.filter(group => !excluded.has(group)).map(group => ({id: routeChoiceId(group), label: group}));
  const nodeChoice = (node: OutboundNode): SearchItem => {
    const latency = node.alive === false ? t('ui.unavailable') : node.tcp === undefined ? '—' : formatLatency(node.tcp, t);
    return {
      id: routeChoiceId(node.name),
      label: node.name,
      nodeName: true,
      meta: {protocol: node.protocol, latency, tone: nodeTone(node), ip: node.ip},
      keywords: [node.protocol, latency, node.ip].filter(Boolean).join(' ')
    };
  };
  const nodeSections = groupBySource(
    firstOfEach(catalogue.nodes, node => node.name, taken),
    t
  ).map(group => ({
    id: `nodes-${group.id}`,
    title: nodeGroupTitle(group, t),
    items: group.items.map(nodeChoice)
  }));
  const all = [...builtin, ...groups, ...nodeSections.flatMap(section => section.items)];
  return [
    noneFirst(all, held, t),
    {id: 'builtin', title: t('policy.pickBuiltin'), items: builtin},
    {id: 'groups', title: t('policy.pickGroups'), items: groups},
    ...nodeSections
  ].filter(section => section.items.length);
}
// The default member's choices: None, then the group's direct groups and its nodes, each in its own section, with the
// nodes grouped by provider and carrying the status their tiles show.
export function memberSections(
  members: Array<{
    name: string;
    nodeName?: boolean;
    status: NodeStatus;
    protocol?: string | null;
    ip?: IpSupport;
    sourceId?: string;
    sourceTitle?: string;
    builtin?: boolean;
  }>,
  held: Array<string | null>,
  t: Translator
): SearchSection[] {
  const groups = firstOfEach(
    members.filter(member => !member.nodeName),
    member => member.name
  ).map(member => ({
    id: routeChoiceId(member.name),
    label: member.name,
    nodeName: false,
    desc:
      member.status.badge && member.status.text
        ? t('ui.valuePair', {label: member.status.badge, value: member.status.text})
        : member.status.text || member.status.badge,
    tone: member.status.tone
  }));
  const nodeChoice = (member: (typeof members)[number]): SearchItem => {
    const latency =
      member.status.badge && member.status.text
        ? t('ui.valuePair', {label: member.status.badge, value: member.status.text})
        : member.status.text || member.status.badge;
    return {
      id: routeChoiceId(member.name),
      label: member.name,
      nodeName: true,
      meta: {protocol: member.protocol, latency, tone: member.status.tone, ip: member.ip},
      keywords: [member.protocol, latency, member.ip].filter(Boolean).join(' ')
    };
  };
  const nodes = firstOfEach(
    members.filter(member => member.nodeName),
    member => member.name
  );
  const nodeSections = groupBySource(nodes, t).map(group => ({
    id: `members-${group.id}`,
    title: nodeGroupTitle(group, t),
    items: group.items.map(nodeChoice)
  }));
  const all = [...groups, ...nodeSections.flatMap(section => section.items)];
  return [noneFirst(all, held, t), ...(groups.length ? [{id: 'groups', title: t('policy.pickGroups'), items: groups}] : []), ...nodeSections].filter(
    section => section.items.length
  );
}

export function healthStatus(health: Pick<HealthObservation, 'state' | 'latency_ms'> | undefined, t: Translator): NodeStatus {
  const ms = healthMillis(health);
  if (ms !== undefined) return {text: formatLatency(ms, t), tone: latencyTone(ms)};
  return health?.state === 'unavailable' ? {text: t('ui.unavailable'), tone: 'err'} : {text: '—'};
}

// Where a group is declared: its entry and the source whose group section holds it. 'ambiguous' when more than one
// entry declares the name, since editing one would leave the other in force.
export type GroupOwner = {entry: GroupEntry; origin: ConfigSource} | 'ambiguous';
export function groupOwners(sources: ConfigSource[]): Map<string, GroupOwner> {
  const owners = new Map<string, GroupOwner>();
  for (const origin of sources) {
    for (const entry of readGroupEntries(origin.content)) owners.set(entry.name, owners.has(entry.name) ? 'ambiguous' : {entry, origin});
  }
  return owners;
}

// Why a group's Edit is disabled, or null when it can open: the configuration is read, the group is declared once, and
// the declaring source is writable and complete. `complete` is undefined while its digest is being checked. A failed
// fetch explains a missing declaration better than its absence does.
export function editBlocked(
  owner: GroupOwner | undefined,
  state: {loaded: boolean; complete: boolean | undefined; error: Error | null},
  t: Translator
): string | null {
  if (state.error) return errorText(state.error, t);
  if (!state.loaded) return t('policy.editNoConfig');
  if (!owner) return t('policy.editNoEntry');
  if (owner === 'ambiguous') return t('policy.editAmbiguous');
  if (!owner.origin.writable) return t('policy.editReadOnly', {file: owner.origin.path});
  if (state.complete === undefined) return t('policy.editNoConfig');
  return state.complete ? null : t('config.incomplete');
}
