import type {Node, Provider} from '../../../api/model';
import {ipSupport, preferredHealth} from '../../../api/selectors';
import {nestedIn} from '../../../dae/groups';
import {compileFilters} from '../../../dae/groupFilters';
import type {Translator} from '../../../i18n';
import type {NodeStatus} from '../../../ui/ui';
import type {IpSupport} from '../../../api/selectors';
import {healthStatus, nodeSourceOf} from '../../shared/groupText';

export type DraftMember = {
  name: string;
  nodeName: boolean;
  status: NodeStatus;
  protocol?: string | null;
  ip?: IpSupport;
  sourceId?: string;
  sourceTitle?: string;
  builtin?: boolean;
};
// Member choices follow the draft filters, including before a new group exists on the backend. Only the group dialog
// needs them, so they live apart from shared/groupText.ts: the nodes view pulls that module into the startup bundle,
// and the filter compiler with its regex converter stays out of it.
export function draftMembers(filters: string[], nodes: Node[], t: Translator, providers: readonly Provider[] = []): DraftMember[] {
  const admits = compileFilters(filters);
  return [
    ...nestedIn({filters}).map(name => ({name, nodeName: false, status: {text: '', badge: t('ui.group')}})),
    ...nodes.filter(admits).map(node => ({
      name: node.name,
      nodeName: true,
      status: healthStatus(preferredHealth(node), t),
      protocol: node.protocol,
      ...(ipSupport(node.health) ? {ip: ipSupport(node.health)} : {}),
      ...nodeSourceOf(node, providers, t)
    }))
  ];
}
