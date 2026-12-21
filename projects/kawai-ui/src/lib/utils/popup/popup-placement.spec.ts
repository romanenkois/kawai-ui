import type { KawaiPopupAlign, KawaiPopupSide } from '../../ui/shared/popup/popup.model';
import { PopupPlacement, PopupRect, placePopup } from './popup-placement';

const AREA: PopupRect = { left: 0, top: 0, right: 1000, bottom: 600 };
const GAP = 6;

/** A 100×30 anchor with its top left corner at `left`, `top`. */
function anchorAt(params: { left: number; top: number }): PopupRect {
  const { left, top } = params;
  return { left: left, top: top, right: left + 100, bottom: top + 30 };
}

function place(params: {
  anchor: PopupRect;
  side?: KawaiPopupSide;
  align?: KawaiPopupAlign;
  width?: number;
  height?: number;
  rightToLeft?: boolean;
  area?: PopupRect;
}): PopupPlacement {
  return placePopup({
    anchor: params.anchor,
    size: { width: params.width ?? 200, height: params.height ?? 150 },
    area: params.area ?? AREA,
    gap: GAP,
    position: { side: params.side ?? 'bottom', align: params.align ?? 'start' },
    rightToLeft: params.rightToLeft ?? false,
  });
}

describe('placePopup', () => {
  it('takes the preferred side, a gap away from the anchor', () => {
    const anchor = anchorAt({ left: 400, top: 250 });

    expect(place({ anchor: anchor, side: 'bottom' })).toEqual({
      side: 'bottom',
      x: 400,
      y: 286,
      maxHeight: null,
    });
    expect(place({ anchor: anchor, side: 'top' })).toMatchObject({ side: 'top', x: 400, y: 94 });
    expect(place({ anchor: anchor, side: 'right' })).toMatchObject({ x: 506, y: 250 });
    expect(place({ anchor: anchor, side: 'left' })).toMatchObject({ x: 194, y: 250 });
  });

  it('lines up with the anchor along the side', () => {
    const anchor = anchorAt({ left: 400, top: 250 });

    expect(place({ anchor: anchor, align: 'center' }).x).toBe(350);
    expect(place({ anchor: anchor, align: 'end' }).x).toBe(300);
    expect(place({ anchor: anchor, side: 'right', align: 'center' }).y).toBe(190);
    expect(place({ anchor: anchor, side: 'right', align: 'end' }).y).toBe(130);
  });

  it('follows the text direction above and below, never beside', () => {
    const anchor = anchorAt({ left: 400, top: 250 });

    expect(place({ anchor: anchor, rightToLeft: true }).x).toBe(300);
    expect(place({ anchor: anchor, align: 'end', rightToLeft: true }).x).toBe(400);
    expect(place({ anchor: anchor, side: 'right', rightToLeft: true })).toMatchObject({
      side: 'right',
      x: 506,
      y: 250,
    });
  });

  it('takes the opposite side when the preferred one lacks room', () => {
    expect(place({ anchor: anchorAt({ left: 400, top: 500 }) }).side).toBe('top');
    expect(place({ anchor: anchorAt({ left: 400, top: 20 }), side: 'top' }).side).toBe('bottom');
    expect(place({ anchor: anchorAt({ left: 850, top: 250 }), side: 'right' }).side).toBe('left');
  });

  it('goes below, then above, when neither the left nor the right has room', () => {
    const narrow: PopupRect = { left: 0, top: 0, right: 320, bottom: 600 };

    expect(
      place({ anchor: anchorAt({ left: 100, top: 20 }), side: 'right', area: narrow }),
    ).toEqual({ side: 'bottom', x: 100, y: 56, maxHeight: null });
    expect(
      place({ anchor: anchorAt({ left: 100, top: 500 }), side: 'left', area: narrow }).side,
    ).toBe('top');
  });

  it('moves back into the area instead of hanging out of its side', () => {
    expect(place({ anchor: anchorAt({ left: 890, top: 250 }) }).x).toBe(794);
    expect(place({ anchor: anchorAt({ left: -40, top: 250 }) }).x).toBe(6);
    expect(place({ anchor: anchorAt({ left: 400, top: 560 }), side: 'right' }).y).toBe(444);
  });

  it('is capped on the roomier side when it fits nowhere', () => {
    expect(place({ anchor: anchorAt({ left: 400, top: 200 }), height: 900 })).toEqual({
      side: 'bottom',
      x: 400,
      y: 236,
      maxHeight: 358,
    });
    expect(place({ anchor: anchorAt({ left: 400, top: 400 }), height: 900 })).toEqual({
      side: 'top',
      x: 400,
      y: 6,
      maxHeight: 388,
    });
  });

  it('keeps the preferred one of two equal sides', () => {
    const middle = anchorAt({ left: 400, top: 285 });

    expect(place({ anchor: middle, height: 900 }).side).toBe('bottom');
    expect(place({ anchor: middle, side: 'top', height: 900 }).side).toBe('top');
  });

  it('goes over an anchor that leaves hardly any room', () => {
    const screen: PopupRect = { left: 0, top: 0, right: 1000, bottom: 600 };

    expect(place({ anchor: screen })).toEqual({ side: 'bottom', x: 6, y: 444, maxHeight: null });
    expect(place({ anchor: screen, height: 900 })).toEqual({
      side: 'bottom',
      x: 6,
      y: 6,
      maxHeight: 588,
    });
  });

  it('takes a point as an anchor with no size', () => {
    const point: PopupRect = { left: 300, top: 200, right: 300, bottom: 200 };

    expect(place({ anchor: point })).toMatchObject({ side: 'bottom', x: 300, y: 206 });
    expect(place({ anchor: point, side: 'right' })).toMatchObject({ x: 306, y: 200 });
  });

  it('stays inside a smaller area, such as a scrolling list', () => {
    const list: PopupRect = { left: 100, top: 100, right: 400, bottom: 300 };
    const anchor: PopupRect = { left: 350, top: 260, right: 390, bottom: 290 };

    expect(place({ anchor: anchor, area: list, height: 80 })).toEqual({
      side: 'top',
      x: 194,
      y: 174,
      maxHeight: null,
    });
  });
});
