import {cx} from './cx';

// A node row's compact summary: the protocol, its latency and the address families it reaches.
export type NodeMetaData = {
  protocol?: string | null;
  latency?: string;
  tone?: 'ok' | 'warn' | 'err';
  ip?: string | null;
};

export function NodeMeta({meta, className}: {meta: NodeMetaData; className?: string}) {
  const {protocol, latency, tone, ip} = meta;
  if (!protocol && !latency && !ip) return null;
  return (
    <span className={cx('rp-node-meta', className)}>
      {protocol && <span className="rp-node-meta-item proto">{protocol}</span>}
      {latency && <span className={cx('rp-node-meta-item latency', tone)}>{latency}</span>}
      {ip && <span className="rp-node-meta-item ip">{ip}</span>}
    </span>
  );
}
