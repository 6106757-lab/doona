import {cx} from './cx';

// A node row's compact summary: the protocol, its latency and the address families it reaches.
export type NodeMetaData = {
  protocol?: string | null;
  latency?: string;
  tone?: 'ok' | 'warn' | 'err';
  ip?: string | null;
};

// A cell with no value still keeps its place in the picker row's three columns, so the columns of every row line up.
const placeholder = '—';
export function NodeMeta({meta, className, columns = false}: {meta: NodeMetaData; className?: string; columns?: boolean}) {
  const {protocol, latency, tone, ip} = meta;
  if (!protocol && !latency && !ip) return null;
  if (!columns) {
    return (
      <span className={cx('rp-node-meta', className)}>
        {protocol && <span className="rp-node-meta-item proto">{protocol}</span>}
        {latency && <span className={cx('rp-node-meta-item latency', tone)}>{latency}</span>}
        {ip && <span className="rp-node-meta-item ip">{ip}</span>}
      </span>
    );
  }
  const cell = (kind: string, value: string | null | undefined, tone?: 'ok' | 'warn' | 'err') => {
    const empty = !value;
    return (
      <span className={cx('rp-node-meta-item', kind, tone, empty && 'empty')} aria-hidden={empty || undefined}>
        {value || placeholder}
      </span>
    );
  };
  return (
    <span className={cx('rp-node-meta', 'rp-node-meta-cols', className)}>
      {cell('proto', protocol)}
      {cell('latency', latency, tone)}
      {cell('ip', ip)}
    </span>
  );
}
