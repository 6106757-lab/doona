import {Button, Dialog, DialogTrigger, Header, ListBox, ListBoxItem, ListBoxSection, Popover, Text} from 'react-aria-components';
import {useId, useState, type ReactNode} from 'react';
import {SearchList} from './SearchList';
import {Check} from './Check';
import {ItemText} from './ItemText';
import {NodeMeta} from './NodeMeta';
import ChevronDown from './icons/ChevronDown';
import type {CheckboxChoice} from './CheckboxSet';
import {useControlSize, type ControlSize} from './controlSize';
import {usePopoverBoundary} from './hooks';

export type CheckboxSection = {id: string; title?: string; items: CheckboxChoice[]};
export function SearchMultiSelect({
  label,
  searchLabel,
  summary,
  items = [],
  sections,
  value,
  onChange,
  isDisabled,
  description,
  action,
  size
}: {
  label: string;
  searchLabel: string;
  summary: string;
  items?: CheckboxChoice[];
  sections?: CheckboxSection[];
  value: string[];
  onChange: (value: string[]) => void;
  isDisabled?: boolean;
  description?: string;
  action?: ReactNode;
  size?: ControlSize;
}) {
  const [open, setOpen] = useState(false);
  const heading = useId();
  const summaryId = useId();
  const helpId = useId();
  const controlSize = useControlSize(size);
  const boundary = usePopoverBoundary();
  const all = sections ? sections.flatMap(section => section.items) : items;
  const option = (item: CheckboxChoice) => (
    <ListBoxItem key={item.id} id={item.id} textValue={item.keywords ? `${item.label} ${item.keywords}` : item.label} className="rp-item">
      <Check />
      <ItemText i={{id: item.id, label: item.label, nodeName: item.nodeName}}>
        {item.meta ? (
          <Text slot="description" className="desc aside">
            <NodeMeta meta={item.meta} columns />
          </Text>
        ) : item.description ? (
          <Text slot="description" className="desc">
            {item.description}
          </Text>
        ) : undefined}
      </ItemText>
    </ListBoxItem>
  );
  return (
    <div className="rp-field">
      <span id={heading} className="lbl">
        {label}
      </span>
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Button
          className="rp-selectbtn"
          data-size={controlSize}
          aria-labelledby={heading}
          aria-describedby={[summaryId, description && helpId].filter(Boolean).join(' ')}
          isDisabled={isDisabled}
        >
          <span id={summaryId}>{summary}</span>
          <ChevronDown />
        </Button>
        <Popover className="rp-popover rp-search-popover rp-list-popover" placement="bottom start" boundaryElement={boundary}>
          <Dialog
            aria-label={label}
            render={props => (
              <section
                {...props}
                onKeyDownCapture={event => {
                  // Autocomplete consumes Escape before the popover can dismiss.
                  if (event.key !== 'Escape') return;
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                }}
              />
            )}
          >
            <SearchList label={searchLabel}>
              <ListBox
                className="rp-menu-scroll rp-overlay-scroll"
                aria-label={label}
                selectionMode="multiple"
                selectionBehavior="toggle"
                selectedKeys={value}
                disabledKeys={all.filter(item => item.isDisabled).map(item => item.id)}
                onSelectionChange={keys => onChange(keys === 'all' ? all.filter(item => !item.isDisabled).map(item => item.id) : [...keys].map(String))}
              >
                {sections
                  ? sections.map(section =>
                      section.title ? (
                        <ListBoxSection key={section.id} id={section.id}>
                          <Header className="rp-sec-h">{section.title}</Header>
                          {section.items.map(option)}
                        </ListBoxSection>
                      ) : (
                        section.items.map(option)
                      )
                    )
                  : items.map(option)}
              </ListBox>
            </SearchList>
          </Dialog>
        </Popover>
      </DialogTrigger>
      {(description || action) && (
        <div className="rp-field-help">
          {description && (
            <span id={helpId} className="rp-label" role="status">
              {description}
            </span>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
