import type { Placement } from './types';

type Size = { width: number; height: number };

export type ResolvedPosition = {
  top: number;
  left: number;
  placement: Placement;
};

const FALLBACK_ORDER: Placement[] = ['bottom', 'top', 'right', 'left'];

function coordsFor(placement: Placement, rect: DOMRect, size: Size, gap: number) {
  switch (placement) {
    case 'top':
      return {
        top: rect.top - size.height - gap,
        left: rect.left + rect.width / 2 - size.width / 2,
      };
    case 'bottom':
      return {
        top: rect.bottom + gap,
        left: rect.left + rect.width / 2 - size.width / 2,
      };
    case 'left':
      return {
        top: rect.top + rect.height / 2 - size.height / 2,
        left: rect.left - size.width - gap,
      };
    case 'right':
      return {
        top: rect.top + rect.height / 2 - size.height / 2,
        left: rect.right + gap,
      };
  }
}

function fits(top: number, left: number, size: Size, vw: number, vh: number, padding: number) {
  return (
    top >= padding &&
    left >= padding &&
    top + size.height <= vh - padding &&
    left + size.width <= vw - padding
  );
}

export function computePosition(
  rect: DOMRect,
  size: Size,
  preferred: Placement = 'bottom',
  options: { gap?: number; padding?: number } = {},
): ResolvedPosition {
  const gap = options.gap ?? 12;
  const padding = options.padding ?? 8;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const order = [preferred, ...FALLBACK_ORDER.filter((p) => p !== preferred)];
  let chosen: Placement = preferred;
  let coords = coordsFor(preferred, rect, size, gap);

  for (const placement of order) {
    const c = coordsFor(placement, rect, size, gap);
    if (fits(c.top, c.left, size, vw, vh, padding)) {
      chosen = placement;
      coords = c;
      break;
    }
  }

  return {
    top: Math.max(padding, Math.min(coords.top, vh - size.height - padding)),
    left: Math.max(padding, Math.min(coords.left, vw - size.width - padding)),
    placement: chosen,
  };
}
