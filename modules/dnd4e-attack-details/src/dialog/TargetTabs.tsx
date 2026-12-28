import type { ReactElement } from "react";
import { ApplyAll, Bar, Header, NoPortrait, Portrait, Tab, Tabs, Title, Total } from "./TargetTabs.styles.js";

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
}

interface TargetTabsProps {
  targets: readonly TargetTabView[];
  active: number;
  /** The line under the tabs that names the shown target: "Target: Killmoulis". */
  title: string;
  labels: TargetTabsLabels;
  onSelect: (index: number) => void;
  onApplyToAll: () => void;
  /** The tab the pointer or the keyboard focus is on; null when it left. */
  onHover: (index: number | null, event: Event) => void;
}

/**
 * The targets of an attack as a row of tabs: each shows the token's portrait and what its modifiers add up to,
 * with the full name as its tooltip. The shown target is named on a line of its own, so the tabs keep their
 * places, and the fields under them do not move, when another target is chosen.
 */
export function TargetTabs({ targets, active, title, labels, onSelect, onApplyToAll, onHover }: TargetTabsProps): ReactElement {
  return (
    <Header>
      <Bar>
        <Tabs role="tablist" aria-label={labels.targets}>
          {targets.map((target, index) => (
            <Tab
              key={index}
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
              onPointerEnter={(event) => {
                onHover(index, event.nativeEvent);
              }}
              onPointerLeave={(event) => {
                onHover(null, event.nativeEvent);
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
