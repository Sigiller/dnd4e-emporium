import styled, { createGlobalStyle } from "styled-components";

/** Class the mount puts on the content of a hit point message whose change was undone. */
export const REVERTED_CLASS = "dad-hp-reverted";

const ink = (strength: number): string => `color-mix(in srgb, currentColor ${String(strength)}%, transparent)`;

export const HpUndoGlobalStyles = createGlobalStyle`
  .chat-message .message-content.${REVERTED_CLASS} {
    text-decoration: line-through;
    text-decoration-color: ${ink(60)};
  }
`;

/** Sits at the right of the message's first line; the message's own text flows beside it. */
export const Corner = styled.span`
  float: right;
  margin-left: 8px;
  /* The undone message is struck through; its note is not */
  display: inline-block;
  text-decoration: none;
`;

/** Colours come from the card's own text colour, so the button reads on a light and on a dark card alike. */
export const UndoButton = styled.button`
  && {
    all: unset;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: 1px dotted ${ink(45)};
    border-radius: 4px;
    font-size: 12px;
    cursor: pointer;
    opacity: 0.7;

    &:hover:not(:disabled) {
      opacity: 1;
      background: ${ink(12)};
    }

    &:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 1px;
    }

    &:disabled {
      cursor: default;
      opacity: 0.4;
    }
  }
`;

export const Note = styled.span`
  padding: 0 6px;
  border: 1px solid ${ink(30)};
  border-radius: ${({ theme }) => theme.radiusTag};
  font-size: ${({ theme }) => theme.fontSizeTag};
  line-height: 1.6;
  opacity: 0.8;
`;
