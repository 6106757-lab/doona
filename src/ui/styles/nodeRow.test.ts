import {transform} from 'lightningcss';
import {expect, it} from 'vitest';
import buttonsMenusCss from './buttons-menus.css?raw';

// Compiled the same way the bundle ships and whitespace-normalized, so the checks read the cascade rather than the
// source's layout.
const compiled = new TextDecoder()
  .decode(transform({filename: 'buttons-menus.css', code: new TextEncoder().encode(buttonsMenusCss)}).code)
  .replace(/\s+/g, ' ')
  .replace(/\(\s+/g, '(')
  .replace(/\s+\)/g, ')');
const phoneStart = compiled.indexOf('@media (width <= 599.98px)');
const phone = phoneStart < 0 ? '' : compiled.slice(phoneStart);

const block = (selector: string, source = compiled) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[{}])\\s*${escaped} \\{([^}]*)\\}`).exec(source)?.[1] ?? '';
};

// On a wide screen a node picker row keeps the name and its three-column summary on one line, so the columns line up
// down the list.
it('keeps a node picker row on one line with its aligned summary on wide screens', () => {
  expect(block('.rp-item-text:has(> .aside)')).toContain('flex-direction: row');
  expect(block('.rp-item-text > .desc.aside .rp-node-meta-cols')).toContain('grid-template-columns: 5.5em 4.5em 4em');
});

// A phone leaves the popover a narrow row; the name takes a line of its own and the summary sits compactly below it,
// rather than taking most of the line and squeezing the name away.
it('stacks the node name above its summary on a phone', () => {
  expect(phone).not.toBe('');
  const row = block('.rp-item:has(.rp-node-meta) .rp-item-text:has(> .desc.aside)', phone);
  expect(row).toContain('flex-direction: column');
  expect(row).toContain('align-items: stretch');
  expect(row).toContain('justify-content: flex-start');
  expect(row).toContain('row-gap: var(--rp-space-half)');
  const label = block('.rp-item:has(.rp-node-meta) .rp-item-text:has(> .desc.aside) .rp-il', phone);
  expect(label).toContain('flex: none');
  expect(label).toContain('width: 100%');
  const summary = block('.rp-item:has(.rp-node-meta) .rp-item-text > .desc.aside', phone);
  expect(summary).toContain('margin-inline-start: 0');
  expect(block('.rp-item:has(.rp-node-meta) .rp-item-text > .desc.aside .rp-node-meta-cols', phone)).toContain('grid-template-columns: 5.2em 4.2em 3.8em');
  expect(
    block('.rp-item:has(.rp-node-meta) .rp-item-text > .desc.aside .rp-node-meta-cols :is(.rp-node-meta-item.latency, .rp-node-meta-item.ip)', phone)
  ).toContain('text-align: start');
});
