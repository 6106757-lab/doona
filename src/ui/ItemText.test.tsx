import {expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ListBox, ListBoxItem, Text} from 'react-aria-components';
import {ItemText} from './ItemText';
import {NodeMeta} from './NodeMeta';

// The option is named by its label alone; the description is announced as the description, not twice.
it('names an option with a description by its label slot', () => {
  const markup = renderToStaticMarkup(
    <ListBox aria-label="Choices">
      <ListBoxItem id="a" textValue="Alpha">
        <ItemText i={{id: 'a', label: 'Alpha', desc: 'First letter'}} />
      </ListBoxItem>
    </ListBox>
  );
  const option = markup.match(/<div[^>]*role="option"[^>]*>/)![0];
  const labelled = option.match(/aria-labelledby="([^"]+)"/)![1];
  const described = option.match(/aria-describedby="([^"]+)"/)![1];
  expect(markup).toMatch(new RegExp(`id="${labelled}"[^>]*><span class="rp-il">.*Alpha.*</span></span>`));
  expect(markup).toContain(`id="${described}"`);
  expect(labelled).not.toBe(described);
});

// A node option keeps its protocol, latency and address families on the label's row, at its end.
it('puts a node summary aside on the label row and announces it as the description', () => {
  const markup = renderToStaticMarkup(
    <ListBox aria-label="Nodes">
      <ListBoxItem id="hk" textValue="hk-01 vless 18 ms IPv4/6">
        <ItemText i={{id: 'hk', label: 'hk-01', nodeName: true}}>
          <Text slot="description" className="desc aside">
            <NodeMeta meta={{protocol: 'vless', latency: '18 ms', tone: 'ok', ip: 'IPv4/6'}} />
          </Text>
        </ItemText>
      </ListBoxItem>
    </ListBox>
  );
  expect(markup).toContain('class="rp-item-text"');
  expect(markup).toMatch(/class="desc aside"[^>]*>.*rp-node-meta/);
  expect(markup).toContain('rp-node-meta-item proto">vless');
  expect(markup).toContain('rp-node-meta-item latency ok">18 ms');
  expect(markup).toContain('rp-node-meta-item ip">IPv4/6');
});

// A picker row without an address family keeps the third column as a placeholder so the other columns stay lined up.
it('keeps the picker row columns when a node has no address family', () => {
  const markup = renderToStaticMarkup(
    <ListBox aria-label="Nodes">
      <ListBoxItem id="jp" textValue="jp-01 anytls 不可用">
        <ItemText i={{id: 'jp', label: 'jp-01', nodeName: true}}>
          <Text slot="description" className="desc aside">
            <NodeMeta meta={{protocol: 'anytls', latency: '不可用', tone: 'err'}} columns />
          </Text>
        </ItemText>
      </ListBoxItem>
    </ListBox>
  );
  expect(markup).toContain('rp-node-meta-cols');
  expect(markup).toContain('rp-node-meta-item proto">anytls');
  expect(markup).toContain('rp-node-meta-item latency err">不可用');
  expect(markup).toContain('rp-node-meta-item ip empty" aria-hidden="true">—');
});
