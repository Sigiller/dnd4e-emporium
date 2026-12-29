import type { ReactElement } from "react";
import { ApplyAll, Bar, Header, NoPortrait, Portrait, Remove, Tab, TabItem, Tabs, Title, Total } from "./TargetTabs.styles.js";

export interface TargetTabView {
  name: string;
  /** The token's image; null when it has none. */
  image: string | null;
  /** What the target's ticked modifiers add up to, signed: "+2", "−5", "0". */
  total: string;
  sign: "good" | "bad" | "none";
}

export interface TargetTabsLabels {
  targets: string;
  applyToAll: string;
  removeTarget: string;
}

interface TargetTabsProps {
  targets: readonly TargetTabView[];
  active: number;
  /** The line under the tabs that names the shown target: "Target: Killmoulis". */
  title: string;
  labels: TargetTabsLabels;
  onSelect: (index: number) => void;
  onApplyToAll: () => void;
  /** Stop targeting the shown target. */
  onRemove: () => void;
  /** The tab the pointer or the keyboard focus is on; null when it left. */
  onHover: (index: number | null, event: Event) => void;
}

/**
 * The targets of an attack as a row of tabs: each shows the token's portrait and what its modifiers add up to,
 * with the full name as its tooltip. The shown target is named on a line of its own, so the tabs keep their
 * places, and the fields under them do not move, when another target is chosen. The small cross on the corner of the
 * shown target's tab takes that target out of the attack.
 */
export function TargetTabs({ targets, active, title, labels, onSelect, onApplyToAll, onRemove, onHover }: TargetTabsProps): ReactElement {
  return (
    <Header>
      <Bar>
        <Tabs role="tablist" aria-label={labels.targets}>
          {targets.map((target, index) => (
            <TabItem
              key={index}
              onPointerEnter={(event) => {
                onHover(index, event.nativeEvent);
              }}
              onPointerLeave={(event) => {
                onHover(null, event.nativeEvent);
              }}
            >
              <Tab
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`${target.name} ${target.total}`}
                data-tooltip={target.name}
                data-tooltip-direction="UP"
                $active={index === active}
                onClick={() => {
                  onSelect(index);
                }}
                onFocus={(event) => {
                  onHover(index, event.nativeEvent);
                }}
                onBlur={(event) => {
                  onHover(null, event.nativeEvent);
                }}
              >
                {target.image ? (
                  <Portrait src={target.image} alt="" />
                ) : (
                  <NoPortrait aria-hidden="true">
                    <i className="fa-solid fa-user" />
                  </NoPortrait>
                )}
                <Total $sign={target.sign}>{target.total}</Total>
              </Tab>
              {index === active && (
                <Remove type="button" aria-label={labels.removeTarget} data-tooltip={labels.removeTarget} data-tooltip-direction="UP" onClick={onRemove}>
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                </Remove>
              )}
            </TabItem>
          ))}
        </Tabs>
        <ApplyAll type="button" aria-label={labels.applyToAll} data-tooltip={labels.applyToAll} data-tooltip-direction="UP" onClick={onApplyToAll}>
          <i className="fa-solid fa-copy" aria-hidden="true" />
        </ApplyAll>
      </Bar>
      <Title>{title}</Title>
    </Header>
  );
}
