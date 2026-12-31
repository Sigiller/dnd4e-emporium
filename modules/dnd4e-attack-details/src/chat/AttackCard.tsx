import { createPortal } from "react-dom";
import { MODULE_ID } from "../constants.js";
import { formatMessage, localize } from "@sigiller/foundry-kit/i18n";
import {
  AdjustedValue,
  BaseValue,
  DefenceText,
  HIGHLIGHT_CLASS,
  DamageChip,
  KeywordChip,
  MarginText,
  ModifierPill,
  ModifierRow,
  NoteText,
  OutcomeText,
  ResultLabel,
  ResultLine,
  TagRow,
} from "./AttackCard.styles.js";
import type { CardView, DefenceView, KeywordView, ModifierView, ResultView } from "./view.js";

/** Where one roll's details go inside the system's markup for that roll. */
export interface RollHosts {
  /** Inside the system's "Target: name" line; null when the roll has no such line. */
  defence: HTMLElement | null;
  /** Between the target line and the dice. */
  details: HTMLElement;
  /** Among the parts of the roll that open when it is clicked; null when the roll shows no modifiers. */
  modifiers: HTMLElement | null;
  /** For each modifier, the number it stands for in the roll formula, or null. */
  highlights: readonly (HTMLElement | null)[];
}

export interface AttackCardProps {
  view: CardView;
  /** One entry per roll of the message, in order. */
  hosts: readonly RollHosts[];
}

const gmOnlyTooltip = (): string => localize(`${MODULE_ID}.gmOnly`);

function Defence({ defence }: { defence: DefenceView }): JSX.Element {
  if (defence.value === null) return <>({defence.label})</>;
  const tooltip = defence.tooltip ?? (defence.gmOnly ? gmOnlyTooltip() : undefined);
  return (
    <DefenceText $gmOnly={defence.gmOnly} data-tooltip={tooltip}>
      ({defence.label}{" "}
      {defence.base === null ? (
        defence.value
      ) : (
        <>
          <BaseValue>{defence.base}</BaseValue>
          <AdjustedValue $raised={defence.value > defence.base}>{defence.value}</AdjustedValue>
        </>
      )}
      )
    </DefenceText>
  );
}

function Result({ result }: { result: ResultView }): JSX.Element {
  return (
    <ResultLine>
      <ResultLabel>{localize(`${MODULE_ID}.result`)}:</ResultLabel>
      <OutcomeText $outcome={result.outcome} data-tooltip={result.tooltip ?? undefined}>
        {result.label}
      </OutcomeText>
      {result.margin !== null && (
        <MarginText $gmOnly={result.marginGmOnly} data-tooltip={result.marginGmOnly ? gmOnlyTooltip() : undefined}>
          {formatMessage(`${MODULE_ID}.outcome.by`, { margin: result.margin })}
        </MarginText>
      )}
      {result.note !== null && <NoteText>({result.note})</NoteText>}
    </ResultLine>
  );
}

/** The modifiers of one roll; hovering one marks its number in the formula above. */
export function Modifiers({
  modifiers,
  gmOnly,
  highlights,
}: {
  modifiers: readonly ModifierView[];
  gmOnly: boolean;
  highlights: readonly (HTMLElement | null)[];
}): JSX.Element {
  return (
    <ModifierRow $gmOnly={gmOnly} data-tooltip={gmOnly ? gmOnlyTooltip() : undefined}>
      {modifiers.map((modifier, index) => {
        const number = highlights[index] ?? null;
        return (
          <ModifierPill
            key={index}
            data-tooltip={modifier.tooltip ?? undefined}
            onMouseEnter={() => number?.classList.add(HIGHLIGHT_CLASS)}
            onMouseLeave={() => number?.classList.remove(HIGHLIGHT_CLASS)}
          >
            {modifier.text}
          </ModifierPill>
        );
      })}
    </ModifierRow>
  );
}

/** The row of keyword tags; the damage types come last, each in its colour. */
export function Keywords({ keywords }: { keywords: readonly KeywordView[] }): JSX.Element | null {
  if (keywords.length === 0) return null;
  return (
    <TagRow>
      {keywords.map((keyword, index) =>
        keyword.damage === null ? (
          <KeywordChip key={index}>{keyword.text}</KeywordChip>
        ) : (
          <DamageChip key={index} $type={keyword.damage} data-damage-type={keyword.damage}>
            {keyword.text}
          </DamageChip>
        )
      )}
    </TagRow>
  );
}

/**
 * The module's additions to one attack message. The keyword row renders where the root is mounted (above the
 * first roll); each roll's defence, result and modifiers are portalled into that roll's own markup.
 */
export function AttackCard({ view, hosts }: AttackCardProps): JSX.Element {
  return (
    <>
      <Keywords keywords={view.keywords} />
      {view.rolls.map((roll, index) => {
        const host = hosts[index];
        if (!host) return null;
        return (
          <span key={index} hidden>
            {roll.defence && host.defence && createPortal(<Defence defence={roll.defence} />, host.defence)}
            {roll.result && createPortal(<Result result={roll.result} />, host.details)}
            {host.modifiers && roll.modifiers.length > 0 && createPortal(<Modifiers modifiers={roll.modifiers} gmOnly={roll.modifiersGmOnly} highlights={host.highlights} />, host.modifiers)}
          </span>
        );
      })}
    </>
  );
}
