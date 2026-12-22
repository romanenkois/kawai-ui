import type { KawaiPopupPositionOptions, KawaiPopupSide } from '../../ui/shared/popup/popup.model';

/** A box in viewport coordinates. A point is one with no size. */
export interface PopupRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Where {@link placePopup} puts a box. */
export interface PopupPlacement {
  side: KawaiPopupSide;
  /** The box's left edge in viewport coordinates. */
  x: number;
  /** The box's top edge in viewport coordinates. */
  y: number;
  /** The room it has to scroll in, or `null` while it fits whole. */
  maxHeight: number | null;
}

/** The sides tried for each preferred one, in order. */
const SIDES: Readonly<Record<KawaiPopupSide, readonly KawaiPopupSide[]>> = {
  top: ['top', 'bottom'],
  bottom: ['bottom', 'top'],
  left: ['left', 'right', 'bottom', 'top'],
  right: ['right', 'left', 'bottom', 'top'],
};

/**
 * The least height a box that fits nowhere is squeezed into beside its anchor. With less than
 * that both above and below (an anchor as tall as the screen, a tiny window), the box goes over
 * its anchor instead.
 */
const MIN_ROOM_PX = 64;

/** Layout rounds to fractions of a pixel: a box this much too big still fits. */
const TOLERANCE_PX = 0.5;

/**
 * Where a popup goes, from its anchor, its natural size and the area it may cover, all in
 * viewport coordinates:
 * 1. The preferred side, then the opposite one; for `left` and `right`, then below, then above.
 *    The first where the box fits whole wins, with the gap to its anchor and to the area's edge.
 * 2. When it fits on none: below or above, whichever has more room (the preferred one when
 *    equal), its height capped at that room; with hardly any room there, over the anchor.
 * 3. The alignment along that side, then moved into the area.
 */
export function placePopup(params: {
  anchor: PopupRect;
  size: { width: number; height: number };
  area: PopupRect;
  gap: number;
  position: KawaiPopupPositionOptions;
  rightToLeft: boolean;
}): PopupPlacement {
  const { anchor, size, area, gap, position, rightToLeft } = params;

  const room: PopupRect = {
    left: area.left + gap,
    top: area.top + gap,
    right: area.right - gap,
    bottom: area.bottom - gap,
  };
  const roomHeight = Math.max(room.bottom - room.top, 0);

  const alignedX = clamp({
    value: alignX({ anchor: anchor, width: size.width, position: position, rtl: rightToLeft }),
    min: room.left,
    max: room.right - size.width,
    // Wider than the room: the end is cut off, not the start.
    preferMax: rightToLeft,
  });
  const alignedY = clamp({
    value: alignY({ anchor: anchor, height: size.height, position: position }),
    min: room.top,
    max: room.bottom - size.height,
  });

  const fitting = SIDES[position.side]
    .map((side) => ({
      side: side,
      ...pointOn({ side: side, anchor: anchor, size: size, gap: gap, x: alignedX, y: alignedY }),
    }))
    .find(({ side, x, y }) => {
      const fitsHeight =
        y >= room.top - TOLERANCE_PX && y + size.height <= room.bottom + TOLERANCE_PX;
      // Above and below, the box's own maximum width keeps it inside the area (a contained one's
      // is set by the controller).
      const fitsWidth =
        side === 'top' ||
        side === 'bottom' ||
        (x >= room.left - TOLERANCE_PX && x + size.width <= room.right + TOLERANCE_PX);
      return fitsHeight && fitsWidth;
    });
  if (fitting) {
    return { side: fitting.side, x: fitting.x, y: fitting.y, maxHeight: null };
  }

  const roomAbove = anchor.top - gap - room.top;
  const roomBelow = room.bottom - (anchor.bottom + gap);
  const above = position.side === 'top' ? roomAbove >= roomBelow : roomAbove > roomBelow;
  const side = above ? 'top' : 'bottom';
  const roomBeside = above ? roomAbove : roomBelow;

  const overAnchor = roomBeside < Math.min(MIN_ROOM_PX, size.height);
  const maxHeight = overAnchor ? roomHeight : roomBeside;
  const height = Math.min(size.height, maxHeight);

  return {
    side: side,
    x: alignedX,
    y: clamp({
      value: above ? anchor.top - gap - height : anchor.bottom + gap,
      min: room.top,
      max: room.bottom - height,
    }),
    maxHeight: size.height > maxHeight ? maxHeight : null,
  };
}

/** The part two boxes share; empty (`right` at `left`) when they don't touch. */
export function intersectRects(params: { a: PopupRect; b: PopupRect }): PopupRect {
  const { a, b } = params;

  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return {
    left: left,
    top: top,
    right: Math.max(left, Math.min(a.right, b.right)),
    bottom: Math.max(top, Math.min(a.bottom, b.bottom)),
  };
}

/** Whether any of `rect` shows inside `area`. A point counts as shown on the area's edge too. */
export function showsIn(params: { rect: PopupRect; area: PopupRect }): boolean {
  const { rect, area } = params;

  const isPoint = rect.left === rect.right || rect.top === rect.bottom;
  return isPoint
    ? rect.right >= area.left &&
        rect.left <= area.right &&
        rect.bottom >= area.top &&
        rect.top <= area.bottom
    : rect.right > area.left &&
        rect.left < area.right &&
        rect.bottom > area.top &&
        rect.top < area.bottom;
}

function pointOn(params: {
  side: KawaiPopupSide;
  anchor: PopupRect;
  size: { width: number; height: number };
  gap: number;
  x: number;
  y: number;
}): { x: number; y: number } {
  const { side, anchor, size, gap, x, y } = params;

  switch (side) {
    case 'top':
      return { x: x, y: anchor.top - gap - size.height };
    case 'bottom':
      return { x: x, y: anchor.bottom + gap };
    case 'left':
      return { x: anchor.left - gap - size.width, y: y };
    case 'right':
      return { x: anchor.right + gap, y: y };
  }
}

/** Above and below: the edges `align` lines up, in the text direction. */
function alignX(params: {
  anchor: PopupRect;
  width: number;
  position: KawaiPopupPositionOptions;
  rtl: boolean;
}): number {
  const { anchor, width, position, rtl } = params;

  if (position.align === 'center') {
    return (anchor.left + anchor.right - width) / 2;
  }
  const atLeft = (position.align === 'start') !== rtl;
  return atLeft ? anchor.left : anchor.right - width;
}

/** Beside the anchor: `start` lines up the top edges, `end` the bottom ones. */
function alignY(params: {
  anchor: PopupRect;
  height: number;
  position: KawaiPopupPositionOptions;
}): number {
  const { anchor, height, position } = params;

  switch (position.align) {
    case 'start':
      return anchor.top;
    case 'center':
      return (anchor.top + anchor.bottom - height) / 2;
    case 'end':
      return anchor.bottom - height;
  }
}

/** `value` between `min` and `max`; where `max` is under `min`, `min` wins unless `preferMax`. */
function clamp(params: { value: number; min: number; max: number; preferMax?: boolean }): number {
  const { value, min, max, preferMax = false } = params;
  return preferMax ? Math.min(Math.max(value, min), max) : Math.max(Math.min(value, max), min);
}
