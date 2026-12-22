import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/**
 * Tells whether code runs in Angular's zone, as it would in an app with zone.js (the specs have
 * none): follows `run()` and `runOutsideAngular()`, whose calls nest. Undo it with
 * `vi.restoreAllMocks()`.
 */
export function followZone(): () => boolean {
  const zone = TestBed.inject(NgZone);
  let isInside = false;

  const enter = <T>(params: { inside: boolean; run: () => T }): T => {
    const wasInside = isInside;
    isInside = params.inside;
    try {
      return params.run();
    } finally {
      isInside = wasInside;
    }
  };
  vi.spyOn(zone, 'run').mockImplementation(<T>(run: () => T): T =>
    enter({ inside: true, run: run }),
  );
  vi.spyOn(zone, 'runOutsideAngular').mockImplementation(<T>(run: () => T): T =>
    enter({ inside: false, run: run }),
  );
  return () => isInside;
}
