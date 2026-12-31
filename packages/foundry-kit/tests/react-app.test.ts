import assert from "node:assert/strict";
import { describe, it } from "node:test";

// The module reads foundry.applications.api.ApplicationV2 when it loads.
class FakeApplicationV2 {}
(globalThis as { foundry?: unknown }).foundry = { applications: { api: { ApplicationV2: FakeApplicationV2 } } };
const { ReactApplicationV2, fitHeight, singletonOpener } = await import("../src/react/app.js");

class TestApp extends ReactApplicationV2 {
  protected readonly rootClass = "test-root";
  protected renderReact(): null {
    return null;
  }
  renderHTML(): Promise<HTMLElement> {
    return this._renderHTML({}, {});
  }
  replaceHTML(result: unknown, content: HTMLElement): Promise<void> {
    return this._replaceHTML(result, content, {});
  }
}

function fakeContent(hasHost: boolean): { content: HTMLElement; replaced: unknown[]; selectors: string[] } {
  const replaced: unknown[] = [];
  const selectors: string[] = [];
  const content = {
    querySelector: (selector: string) => {
      selectors.push(selector);
      return hasHost ? {} : null;
    },
    replaceChildren: (...nodes: unknown[]) => replaced.push(...nodes),
  } as unknown as HTMLElement;
  return { content, replaced, selectors };
}

describe("ReactApplicationV2", () => {
  it("renders an empty host element with the root class", async () => {
    const created: { className: string }[] = [];
    (globalThis as { document?: unknown }).document = {
      createElement: () => {
        const element = { className: "" };
        created.push(element);
        return element;
      },
    };
    const host = await new TestApp().renderHTML();
    assert.equal(created.length, 1);
    assert.equal(host.className, "test-root");
    delete (globalThis as { document?: unknown }).document;
  });

  it("puts the host into the window content on the first render", async () => {
    const { content, replaced, selectors } = fakeContent(false);
    const host = { className: "test-root" };
    await new TestApp().replaceHTML(host, content);
    assert.deepEqual(selectors, [":scope > .test-root"]);
    assert.deepEqual(replaced, [host]);
  });

  it("keeps the existing host on later renders", async () => {
    const { content, replaced } = fakeContent(true);
    await new TestApp().replaceHTML({ className: "test-root" }, content);
    assert.deepEqual(replaced, []);
  });

  it("does nothing on rerender before the first render", () => {
    assert.doesNotThrow(() => new TestApp().rerender());
  });
});

describe("fitHeight", () => {
  const element = (parts: Record<string, object | null>, offsetHeight = 500) => ({
    offsetHeight,
    querySelector: (selector: string) => parts[selector] ?? null,
  });

  it("adds the window frame to the scroll height of the inner element", () => {
    const el = element({ ".window-content": { clientHeight: 460 }, ".inner": { scrollHeight: 300 } }) as never;
    assert.equal(fitHeight(el, ".inner", 400), 340);
  });

  it("returns the fallback when the window, its content or the inner element is missing", () => {
    assert.equal(fitHeight(null, ".inner", 400), 400);
    assert.equal(fitHeight(element({ ".inner": { scrollHeight: 300 } }) as never, ".inner", 400), 400);
    assert.equal(fitHeight(element({ ".window-content": { clientHeight: 460 } }) as never, ".inner", 420), 420);
  });
});

describe("singletonOpener", () => {
  class App {
    rendered = false;
    renders = 0;
    fronts = 0;
    constructor(readonly arg: string) {}
    bringToFront(): void {
      this.fronts += 1;
    }
    async render(): Promise<this> {
      this.renders += 1;
      await Promise.resolve();
      this.rendered = true;
      return this;
    }
  }

  it("creates and renders a window on the first open", async () => {
    const open = singletonOpener((arg: string) => new App(arg));
    const app = await open("a");
    assert.equal(app.arg, "a");
    assert.equal(app.renders, 1);
  });

  it("brings the open window to the front instead of creating another", async () => {
    let created = 0;
    const open = singletonOpener((arg: string) => {
      created += 1;
      return new App(arg);
    });
    const first = await open("a");
    const second = await open("b");
    assert.equal(second, first);
    assert.equal(created, 1);
    assert.equal(first.fronts, 1);
  });

  it("waits for a render in progress instead of creating a second window", async () => {
    let created = 0;
    const open = singletonOpener((arg: string) => {
      created += 1;
      return new App(arg);
    });
    const [first, second] = await Promise.all([open("a"), open("b")]);
    assert.equal(second, first);
    assert.equal(created, 1);
  });

  it("creates a new window after the previous one closed", async () => {
    const open = singletonOpener((arg: string) => new App(arg));
    const first = await open("a");
    first.rendered = false;
    const second = await open("b");
    assert.notEqual(second, first);
    assert.equal(second.arg, "b");
  });
});
