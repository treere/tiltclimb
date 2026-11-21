import type * as ex from 'excalibur';

/**
 * Press resolution for canvas-drawn buttons.
 *
 * Excalibur's per-actor pointer events are not usable for this: with our canvas setup a press that
 * lasts more than a frame or two delivers `pointerdown` and then `pointerleave`, never `pointerup`, so
 * the release is lost and the button does nothing. Taps are fast enough to slip through, which is why
 * the bug hid for so long: anything held for a few hundred milliseconds simply stopped working.
 *
 * The same answer the pause control and the fire band already use: listen on the canvas itself, convert
 * the page position against the canvas rectangle, and hit-test our own rectangles. Excalibur still owns
 * the hover visuals; it just does not own the click.
 */

export type PressTarget = {
  /** Position test in resolution coordinates. */
  containsPoint(x: number, y: number): boolean;
  onPressStart(): void;
  onPressEnd(heldMs: number): void;
};

const targets: PressTarget[] = [];
let installed = false;
let pressed: PressTarget | null = null;
let pressedAt = 0;

/** Installs the single set of canvas listeners. Call once, after the engine exists. */
export function installPressRouter(engine: ex.Engine): void {
  if (installed) {
    return;
  }
  installed = true;

  const canvas = engine.canvas;

  const toResolution = (event: PointerEvent): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width > 0 ? engine.screen.resolution.width / rect.width : 1;
    return {
      x: (event.clientX - rect.left) * scale,
      y: (event.clientY - rect.top) * scale,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    const point = toResolution(event);
    // Last registered wins: later buttons sit on top.
    for (let index = targets.length - 1; index >= 0; index--) {
      const target = targets[index];
      if (target?.containsPoint(point.x, point.y)) {
        pressed = target;
        pressedAt = performance.now();
        target.onPressStart();
        return;
      }
    }
  });

  canvas.addEventListener('pointerup', () => {
    if (!pressed) {
      return;
    }
    const target = pressed;
    pressed = null;
    target.onPressEnd(performance.now() - pressedAt);
  });

  // A pointer that leaves the window never gets its up event.
  window.addEventListener('pointercancel', () => {
    if (!pressed) {
      return;
    }
    const target = pressed;
    pressed = null;
    target.onPressEnd(Number.POSITIVE_INFINITY);
  });
}

/** Registers a target; unregister on teardown so a replaced scene does not keep its buttons alive. */
export function registerPressTarget(target: PressTarget): void {
  if (!targets.includes(target)) {
    targets.push(target);
  }
}

export function unregisterPressTarget(target: PressTarget): void {
  const index = targets.indexOf(target);
  if (index >= 0) {
    targets.splice(index, 1);
  }
}
