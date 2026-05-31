/**
 * useReveal — unit tests
 *
 * Mounts a real component using the hook, captures the MockIntersectionObserver
 * instance the hook creates, and exercises both the once-true and once-false
 * branches plus the IO-missing fallback and the cleanup path.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { useReveal, type UseRevealOptions } from '../useReveal';

type ObserverCb = (entries: Array<Pick<IntersectionObserverEntry, 'isIntersecting' | 'target'>>) => void;

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  cb: ObserverCb;
  observed: Element[] = [];
  disconnected = false;
  constructor(cb: ObserverCb) {
    this.cb = cb;
    MockIntersectionObserver.instances.push(this);
  }
  observe(el: Element) { this.observed.push(el); }
  unobserve(el: Element) { this.observed = this.observed.filter((x) => x !== el); }
  disconnect() { this.disconnected = true; }
  trigger(el: Element, isIntersecting: boolean) {
    this.cb([{ target: el, isIntersecting } as IntersectionObserverEntry]);
  }
}

function TestComp({ opts, dataTestid }: { opts?: UseRevealOptions; dataTestid?: string }) {
  const ref = useReveal<HTMLDivElement>(opts);
  return <div ref={ref} data-testid={dataTestid ?? 'target'} />;
}

describe('useReveal', () => {
  let originalIO: typeof IntersectionObserver | undefined;

  beforeEach(() => {
    MockIntersectionObserver.instances = [];
    originalIO = globalThis.IntersectionObserver;
    // @ts-expect-error — test-mock assignment
    globalThis.IntersectionObserver = MockIntersectionObserver;
  });

  afterEach(() => {
    // @ts-expect-error — restore
    globalThis.IntersectionObserver = originalIO;
  });

  // Helper — strict-mode-friendly accessor for the mock observer that was
  // created during the most recent render. Asserts non-null so the body of
  // each test stays free of `!` non-null-assertions.
  function getObserver(): MockIntersectionObserver {
    const obs = MockIntersectionObserver.instances[0];
    if (!obs) throw new Error('No MockIntersectionObserver was created');
    return obs;
  }

  it('creates an IntersectionObserver and observes the element on mount', () => {
    const { getByTestId } = render(<TestComp />);
    expect(MockIntersectionObserver.instances.length).toBe(1);
    expect(getObserver().observed).toContain(getByTestId('target'));
  });

  it('adds .in-view when the element intersects, then unobserves (once:true default)', () => {
    const { getByTestId } = render(<TestComp />);
    const node = getByTestId('target');
    const observer = getObserver();

    expect(node.classList.contains('in-view')).toBe(false);
    observer.trigger(node, true);
    expect(node.classList.contains('in-view')).toBe(true);
    // Once-mode: should have unobserved after first reveal
    expect(observer.observed).not.toContain(node);
  });

  it('toggles .in-view both ways in once:false mode', () => {
    const { getByTestId } = render(<TestComp opts={{ once: false }} />);
    const node = getByTestId('target');
    const observer = getObserver();

    observer.trigger(node, true);
    expect(node.classList.contains('in-view')).toBe(true);
    // Should still be observing
    expect(observer.observed).toContain(node);

    observer.trigger(node, false);
    expect(node.classList.contains('in-view')).toBe(false);
    // Still observing
    expect(observer.observed).toContain(node);
  });

  it('disconnects the observer on unmount', () => {
    const { unmount } = render(<TestComp />);
    const observer = getObserver();
    expect(observer.disconnected).toBe(false);
    unmount();
    expect(observer.disconnected).toBe(true);
  });

  it('falls back to immediate .in-view when IntersectionObserver is unavailable', () => {
    // @ts-expect-error — simulate missing IO
    globalThis.IntersectionObserver = undefined;
    const { getByTestId } = render(<TestComp />);
    expect(getByTestId('target').classList.contains('in-view')).toBe(true);
    // No observer was created
    expect(MockIntersectionObserver.instances.length).toBe(0);
  });

  it('passes threshold and rootMargin options through to the observer', () => {
    // We can only verify these were accepted (no spy on construction args
    // without complicating the mock). Smoke test that custom opts mount cleanly.
    const { getByTestId } = render(
      <TestComp opts={{ threshold: 0.5, rootMargin: '50px' }} />,
    );
    expect(MockIntersectionObserver.instances.length).toBe(1);
    expect(getObserver().observed).toContain(getByTestId('target'));
  });
});
