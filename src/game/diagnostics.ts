/**
 * On-device performance overlay.
 *
 * The frame rate on a phone cannot be measured from a desktop, so the game measures it itself: frames
 * per second, the median and the worst frame over the last three seconds, the current level, and the
 * worst frame measured around the most recent level changes.
 *
 * It is a DOM overlay, not a canvas, so it costs the engine nothing to draw — and it is off by
 * default: the measuring loop and the element exist only between `show()` and `hide()`.
 *
 * Two ways in: holding the fire button for five seconds, or opening the page with `?diag=1` (the
 * headless tests use the second, since they cannot hold a finger down for five seconds reliably).
 */

type Sample = { at: number; ms: number };

const WINDOW_MS = 3000;

let engineRef: { currentScene?: unknown } | null = null;
let box: HTMLDivElement | null = null;
let rafId: number | null = null;
let closeListener: ((event: PointerEvent) => void) | null = null;

/** The engine is needed to read the current level; call once at startup. */
export function attachDiagnostics(engine: { currentScene?: unknown }): void {
  engineRef = engine;
}

export function isDiagnosticsVisible(): boolean {
  return box !== null;
}

/** Builds the overlay and starts measuring. Idempotent. */
export function showDiagnostics(): void {
  if (box !== null) {
    return;
  }

  const element = document.createElement('div');
  element.id = 'diag';
  element.style.cssText = [
    'position:fixed',
    // Attached to the corner: it is a debugging tool, and it may sit over the score while it is open.
    'left:0',
    'top:0',
    'z-index:9999',
    'padding:4px 8px',
    'border-radius:0 0 10px 0',
    'background:rgba(6,12,20,0.78)',
    'border:1px solid #1c2b3d',
    'color:#7fd4ff',
    'font:12px/1.45 ui-monospace, SFMono-Regular, monospace',
    'white-space:pre',
    // The panel closes itself on a tap, so it has to receive pointer events.
    'pointer-events:auto',
    'touch-action:manipulation',
  ].join(';');
  element.textContent = 'diag: in attesa…';
  document.body.appendChild(element);
  box = element;

  // The tap that closes the panel is resolved on the window in the capture phase: after a press on the
  // canvas the pointer is captured by it, so a plain listener on the panel would never see the event.
  const onPointerDown = (event: PointerEvent): void => {
    const rect = element.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) {
      return;
    }
    // Stopped on purpose: this tap must not reach the canvas and become a shot or a resume.
    event.stopPropagation();
    event.preventDefault();
    hideDiagnostics();
  };
  window.addEventListener('pointerdown', onPointerDown, true);
  closeListener = onPointerDown;

  const samples: Sample[] = [];
  const levelMarks: string[] = [];
  // -1 until the first frame: a rAF timestamp can be a millisecond behind the clock read at show time,
  // and a single negative delta reported "1000 fps".
  let lastFrameAt = -1;
  let lastLevel = readLevel();
  let worstAtChange = 0;
  let collectingUntil = 0;
  let lastPaintAt = 0;

  const tick = (now: number): void => {
    const ms = lastFrameAt < 0 ? 0 : now - lastFrameAt;
    lastFrameAt = now;

    // A frame over a second is the tab waking up, not the game: it would poison every average.
    if (ms > 0 && ms < 1000) {
      samples.push({ at: now, ms });
      while (samples.length > 0 && now - (samples[0]?.at ?? 0) > WINDOW_MS) {
        samples.shift();
      }
    }

    const level = readLevel();
    if (level !== null && level !== lastLevel) {
      lastLevel = level;
      worstAtChange = 0;
      collectingUntil = now + 700;
    }
    if (collectingUntil > now && ms > worstAtChange && ms < 1000) {
      worstAtChange = ms;
    }
    if (collectingUntil > 0 && collectingUntil <= now) {
      collectingUntil = 0;
      levelMarks.unshift(`livello ${lastLevel}: frame peggiore ${Math.round(worstAtChange)} ms`);
      levelMarks.length = Math.min(levelMarks.length, 3);
    }

    // Repaint twice a second, and as soon as the first sample exists so the panel never sits on
    // "in attesa" while the player is looking at it.
    if (samples.length > 0 && now - lastPaintAt > 500) {
      lastPaintAt = now;
      element.textContent = describe(samples, levelMarks, lastLevel);
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
}

/** Removes the overlay and stops measuring. */
export function hideDiagnostics(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (closeListener) {
    window.removeEventListener('pointerdown', closeListener, true);
    closeListener = null;
  }
  box?.remove();
  box = null;
}

function readLevel(): number | null {
  const scene = engineRef?.currentScene as { level?: unknown } | undefined;
  return typeof scene?.level === 'number' ? scene.level : null;
}

function describe(samples: Sample[], levelMarks: string[], level: number | null): string {
  if (samples.length === 0) {
    return 'diag: in attesa…';
  }
  const durations = samples.map((sample) => sample.ms).sort((a, b) => a - b);
  const median = durations[Math.floor(durations.length / 2)] ?? 0;
  const p95 = durations[Math.floor(durations.length * 0.95)] ?? 0;
  const worst = durations[durations.length - 1] ?? 0;
  const fps = 1000 / Math.max(1, median);

  const lines = [
    `fps ${fps.toFixed(0)}  mediana ${median.toFixed(0)} ms`,
    `p95 ${p95.toFixed(0)} ms  peggiore ${worst.toFixed(0)} ms`,
    `livello ${level ?? '—'}  finestra ${samples.length} frame`,
  ];
  if (levelMarks.length > 0) {
    lines.push('— cambi livello —', ...levelMarks);
  }
  return lines.join('\n');
}
