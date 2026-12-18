// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PointsFit } from '@/components/blocks/library/PointsFit';

/* 3.44 — the growing bullet columns stay on where the list fits its box and
   come off where they would overflow it; the server's equal columns are what
   is left either way. jsdom lays nothing out, so the widths are given. */

afterEach(cleanup);

function mount() {
  const { container } = render(
    <div className="shell">
      <ul className="he-fgrid is-points-fit">
        <li className="he-ocard">
          <ul className="he-ocard__points">
            <li>First</li>
            <li>Second</li>
          </ul>
        </li>
      </ul>
      <PointsFit />
    </div>,
  );
  const list = container.querySelector<HTMLElement>('.he-ocard__points')!;
  return { container, list };
}

describe('the growing bullet columns', () => {
  it('stay on where the list fits', () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 300 });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 });
    const { list } = mount();
    expect(list.classList.contains('is-fit')).toBe(true);
  });

  it('come off where they would overflow, leaving equal columns', () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 373 });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 });
    const { list } = mount();
    expect(list.classList.contains('is-fit')).toBe(false);
  });

  it('leave no class behind when the block goes', () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 300 });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 });
    const { list } = mount();
    cleanup();
    expect(list.classList.contains('is-fit')).toBe(false);
  });
});
