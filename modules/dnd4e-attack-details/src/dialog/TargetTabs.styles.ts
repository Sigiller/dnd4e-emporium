import styled, { css } from "styled-components";

/** A line of the dialog's own text colour at the given strength, so the tabs follow the dialog's theme. */
const ink = (strength: number): string => `color-mix(in srgb, currentColor ${String(strength)}%, transparent)`;

/**
 * The dialog's theme and styling modules style every button of a form; the tabs drop all of it and start from
 * nothing. The doubled class keeps these rules ahead of a module's `.dnd4e button` rules.
 */
const plainButton = css`
  all: unset;
  box-sizing: border-box;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }
`;

export const Header = styled.div`
  padding-bottom: 6px;
  margin-bottom: 6px;
  border-bottom: 1px solid ${ink(25)};
`;

export const Bar = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 4px;
`;

export const Tabs = styled.div`
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
`;

export const Tab = styled.button<{ $active: boolean }>`
  && {
    ${plainButton}
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    max-width: 100%;
    padding: 2px 8px 2px 2px;
    border: 1px solid ${ink(25)};
    border-radius: 999px;
    opacity: 0.75;

    &:hover {
      opacity: 1;
    }

    ${({ $active }) =>
      $active &&
      css`
        border-color: ${ink(80)};
        background: ${ink(10)};
        opacity: 1;
      `}
  }
`;

const portrait = css`
  flex: none;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 50%;
  background: ${ink(12)};
`;

export const Portrait = styled.img`
  && {
    ${portrait}
    display: block;
    object-fit: cover;
  }
`;

/** Stands in for the portrait of a token without an image. */
export const NoPortrait = styled.span`
  ${portrait}
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
`;

/** The shown target's name; one line, so a long name never changes the height of the dialog. */
export const Title = styled.div`
  overflow: hidden;
  padding-top: 4px;
  font-weight: 700;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

/** A tab with the button drawn over it; the button is outside the tab's own button, as HTML requires. */
export const TabItem = styled.div`
  position: relative;
  display: flex;
  min-width: 0;
  max-width: 100%;
`;

/**
 * The small cross on the top right corner of the shown target's tab. It is drawn over the tab without taking
 * room, so the tabs keep their places; its colours are fixed, to read in either theme.
 */
export const Remove = styled.button`
  && {
    ${plainButton}
    position: absolute;
    top: -5px;
    right: -5px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    border: 1px solid rgb(255 255 255 / 70%);
    border-radius: 50%;
    background: #1f1f1f;
    color: #fff;
    font-size: 8px;
    line-height: 1;

    &:hover {
      background: #a3231a;
    }
  }
`;

export const Total = styled.span<{ $sign: "good" | "bad" | "none" }>`
  flex: none;
  /* Wide enough for "−5", so a tab keeps its width, and the row its tabs, when a total changes */
  min-width: 2.4ch;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  text-align: center;
  color: ${({ $sign, theme }) => ($sign === "good" ? theme.colourGood : $sign === "bad" ? theme.colourBad : "inherit")};
`;

export const ApplyAll = styled.button`
  && {
    ${plainButton}
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid ${ink(35)};
    border-radius: 4px;

    &:hover {
      background: ${ink(10)};
    }
  }
`;
