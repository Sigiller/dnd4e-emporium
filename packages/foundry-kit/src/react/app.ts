import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

const { ApplicationV2 } = foundry.applications.api;

/**
 * An ApplicationV2 window whose content is one React tree. The window renders an empty host
 * element once, keeps it across renders, and renders `renderReact()` into a React root of its
 * own (an instance field: a second window of the same class never shares or unmounts it).
 * Closing the window unmounts the tree.
 */
export abstract class ReactApplicationV2 extends ApplicationV2 {
  /** Class of the host element React renders into. */
  protected abstract readonly rootClass: string;

  #root: Root | null = null;
  #host: HTMLElement | null = null;

  /** The window's React content; called on every render and by `rerender()`. */
  protected abstract renderReact(): ReactNode;

  /** Called when the window closes, before the tree unmounts: remove listeners here. */
  protected onCloseReact(): void {
    // Nothing to clean up by default.
  }

  protected override async _renderHTML(_context: object, _options: unknown): Promise<HTMLElement> {
    const host = document.createElement("div");
    host.className = this.rootClass;
    return host;
  }

  protected override async _replaceHTML(result: unknown, content: HTMLElement, _options: unknown): Promise<void> {
    // Keep the host of the first render: replacing it would drop the React tree and its state.
    if (content.querySelector(`:scope > .${this.rootClass}`)) return;
    content.replaceChildren(result as HTMLElement);
  }

  protected override async _onRender(context: object, options: unknown): Promise<void> {
    // @ts-expect-error ApplicationV2._onRender accepts DeepPartial render options at runtime.
    await super._onRender(context, options);
    const host = this.element.querySelector(`.${this.rootClass}`);
    if (!(host instanceof HTMLElement)) return;
    if (this.#host !== host) {
      this.#root?.unmount();
      this.#root = createRoot(host);
      this.#host = host;
    }
    this.#root?.render(this.renderReact());
  }

  /** Renders `renderReact()` again into the existing tree, without a Foundry render. */
  rerender(): void {
    this.#root?.render(this.renderReact());
  }

  /** Sets the window height to fit the element matching `innerSelector`; `fallbackHeight` if it is missing. */
  protected fitToContent(innerSelector: string, fallbackHeight: number): void {
    this.setPosition({ height: fitHeight(this.element, innerSelector, fallbackHeight) });
  }

  protected override async _onClose(options: unknown): Promise<void> {
    this.onCloseReact();
    this.#root?.unmount();
    this.#root = null;
    this.#host = null;
    // @ts-expect-error ApplicationV2._onClose accepts DeepPartial render options at runtime.
    await super._onClose(options);
  }
}

/** The part of a window element `fitHeight` reads. */
export type FitElement = Pick<HTMLElement, "offsetHeight" | "querySelector">;

/**
 * Height of a window whose content shows the element matching `innerSelector` in full: the window
 * frame (window height minus `.window-content` height) plus that element's scroll height.
 */
export function fitHeight(element: FitElement | null | undefined, innerSelector: string, fallbackHeight: number): number {
  const windowContent = element?.querySelector(".window-content");
  const inner = element?.querySelector(innerSelector);
  if (!element || !windowContent || !inner) return fallbackHeight;
  return element.offsetHeight - windowContent.clientHeight + inner.scrollHeight;
}

/** The part of an application `singletonOpener` uses. */
export interface SingletonApp {
  readonly rendered: boolean;
  bringToFront(): void;
  render(options: { force: true }): Promise<unknown>;
}

/**
 * Opener that keeps one window: while it is open, opening again brings it to the front; while it
 * is still rendering, opening again waits for that render instead of making a second window.
 */
export function singletonOpener<Args extends unknown[], App extends SingletonApp>(
  create: (...args: Args) => App
): (...args: Args) => Promise<App> {
  let active: App | null = null;
  let pending: Promise<App> | null = null;
  return (...args) => {
    if (pending) return pending;
    if (active?.rendered) {
      active.bringToFront();
      return Promise.resolve(active);
    }
    const app = create(...args);
    active = app;
    pending = app
      .render({ force: true })
      .then(() => app)
      .finally(() => {
        pending = null;
      });
    return pending;
  };
}
