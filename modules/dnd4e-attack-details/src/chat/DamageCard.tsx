import { Fragment } from "react";
import { createPortal } from "react-dom";
import { MODULE_ID } from "../constants.js";
import { localize } from "@sigiller/foundry-kit/i18n";
import { attackDetailsTheme } from "../styles/theme.js";
import { Modifiers } from "./AttackCard.js";
import { OutcomeText, ResultLabel, ResultLine, TypeTotal, TypeTotals } from "./AttackCard.styles.js";
import type { DamageCardView, DamageTotalView } from "./damage-view.js";

/** Where the details of a damage roll go inside the system's markup for it. */
export interface DamageHosts {
  /** Among the parts of the roll that open when it is clicked; null when the roll shows no modifiers. */
  modifiers: HTMLElement | null;
  /** For each modifier, the number or dice it stands for in the roll formula, or null. */
  highlights: readonly (HTMLElement | null)[];
  /** Under the total; null when the damage is of one kind. */
  totals: HTMLElement | null;
}

export interface DamageCardProps {
  view: DamageCardView;
  hosts: DamageHosts;
}

/** The share of one damage type: its number and the icons of its types, as pf2e draws a damage instance. */
function Total({ total }: { total: DamageTotalView }): JSX.Element {
  return (
    <TypeTotal $type={total.keys[0] ?? "physical"} data-tooltip={total.label} data-damage-type={total.keys.join(",")}>
      {total.total}
      {total.keys.map((key) => {
        const icon = attackDetailsTheme.damage[key]?.icon;
        return icon ? <i key={key} className={`fa-solid fa-${icon}`} aria-hidden /> : null;
      })}
    </TypeTotal>
  );
}

/**
 * The module's additions to one damage message. The hit line renders where the root is mounted (above the roll);
 * the modifiers and the totals by damage type are portalled into the roll's own markup. The blocks of the formula
 * line are made of the system's own elements, so the mount builds them.
 */
export function DamageCard({ view, hosts }: DamageCardProps): JSX.Element {
  return (
    <>
      {view.hit && (
        <ResultLine>
          <ResultLabel>{localize(`${MODULE_ID}.damage.label`)}:</ResultLabel>
          <OutcomeText $outcome={view.hit.outcome}>{view.hit.label}</OutcomeText>
        </ResultLine>
      )}
      <span hidden>
        {hosts.modifiers
          && view.modifiers.length > 0
          && createPortal(<Modifiers modifiers={view.modifiers} gmOnly={view.modifiersGmOnly} highlights={hosts.highlights} />, hosts.modifiers)}
        {hosts.totals
          && view.totals.length > 0
          && createPortal(
            <TypeTotals>
              (
              {view.totals.map((total, index) => (
                <Fragment key={index}>
                  {index > 0 && "+"}
                  <Total total={total} />
                </Fragment>
              ))}
              )
            </TypeTotals>,
            hosts.totals
          )}
      </span>
    </>
  );
}
