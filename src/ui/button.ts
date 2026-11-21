import * as ex from 'excalibur';
import { registerPressTarget } from './press-router';

// Space palette: an opaque hull inside a glowing edge. Opaque on purpose — a translucent
// plate lets the star field show through and the label loses contrast in patches.
const FILL_IDLE = '#0b1a2e';
const FILL_HOVER = '#16324e';
const FILL_PRESSED = '#1f4a6e';
const FILL_DISABLED = '#131a22';

const EDGE_IDLE = '#7fd4ff';
const EDGE_HOVER = '#a8e4ff';
const EDGE_PRESSED = '#ffffff';
const EDGE_DISABLED = '#2a3442';

const TEXT_COLOR = '#ffffff';
const TEXT_HOVER = '#ffffff';
// Disabled text stays light enough to keep 7:1 on the disabled fill.
const TEXT_DISABLED = '#93a7bb';

const EDGE_WIDTH = 3;

/** Default label size: large enough to read on a phone without leaning in. */
const DEFAULT_FONT_SIZE = 38;

export type ButtonOptions = {
  /** Centre of the button, in screen space. */
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  fontSize?: number;
  onPress: () => void;
  /** Called once a press has lasted `longPressMs`; the release afterward does not press. */
  onLongPress?: () => void;
  longPressMs?: number;
};

/** How long a press must last to become a long press. */
const DEFAULT_LONG_PRESS_MS = 5000;

/**
 * A button drawn with the 2D canvas API inside a single `ex.Canvas` graphic.
 *
 * Deliberately not assembled from Excalibur shapes and labels: the plate, the border and the
 * text come from `fillRect` / `strokeRect` / `fillText` with `textAlign: center`, so the label
 * is centred by the same call that centres the plate. No actor anchor, no graphics group,
 * nothing that can be off by half a size.
 */
export class Button extends ex.ScreenElement {
  private label: string;
  private readonly fontSize: number;
  private readonly plateWidth: number;
  private readonly plateHeight: number;
  private readonly pressHandler: () => void;
  private readonly longPressHandler: (() => void) | null;
  private readonly longPressMs: number;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;
  private longPressed = false;
  private enabled = true;
  private armed = false;
  private hovering = false;
  private flashing = false;
  /** Cached raster: rebuilt only when the plate, the border or the label would change. */
  private graphic: ex.Canvas | null = null;
  private flashTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: ButtonOptions) {
    super({
      // Anchor stays at zero: the actor position is the plate's top-left corner.
      x: options.x - options.width / 2,
      y: options.y - options.height / 2,
      width: options.width,
      height: options.height,
    });

    this.label = options.label;
    this.fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
    this.plateWidth = options.width;
    this.plateHeight = options.height;
    this.pressHandler = options.onPress;
    this.longPressHandler = options.onLongPress ?? null;
    this.longPressMs = options.longPressMs ?? DEFAULT_LONG_PRESS_MS;

    // Presses come from the canvas listeners in `press-router`, not from the actor: Excalibur loses
    // the release of a press held for more than a frame or two.
    registerPressTarget(this);

    // Cached: the plate is rebuilt only on a state change, so a still button costs nothing per frame.
    this.graphic = new ex.Canvas({
      width: this.plateWidth,
      height: this.plateHeight,
      cache: true,
      draw: (ctx: CanvasRenderingContext2D) => this.paint(ctx),
    });
    this.graphics.use(this.graphic);

    this.on('pointerenter', () => {
      this.hovering = true;
      this.invalidate();
    });

    this.on('pointerleave', () => {
      this.hovering = false;
      this.invalidate();
    });
  }

  /** The router's hit test, in resolution coordinates: the actor position is the plate's top-left. */
  containsPoint(x: number, y: number): boolean {
    return (
      x >= this.pos.x &&
      x <= this.pos.x + this.plateWidth &&
      y >= this.pos.y &&
      y <= this.pos.y + this.plateHeight
    );
  }

  /** A press began inside the plate. */
  onPressStart(): void {
    if (this.enabled) {
      this.armed = true;
      this.invalidate();
    }
    // The long-press timer runs even when the button is disabled: revealing the diagnostics must work
    // while the cannon is jammed, which is exactly when something may be wrong.
    this.startLongPress();
  }

  /** The press ended, `heldMs` after it began. A long press does not also press the button. */
  onPressEnd(heldMs: number): void {
    const wasArmed = this.armed;
    const wasLong = this.longPressed;
    this.armed = false;
    this.cancelLongPress();
    this.invalidate();

    if (!this.enabled || !wasArmed || wasLong) {
      return;
    }
    // A cancelled pointer reports an infinite duration: nothing should fire on it.
    if (!Number.isFinite(heldMs)) {
      return;
    }
    this.pressHandler();
  }

  /** Arms the long press; a wall-clock timer, so a collapsed frame rate cannot swallow it. */
  private startLongPress(): void {
    if (!this.longPressHandler) {
      return;
    }
    this.cancelLongPress();
    this.longPressTimer = setTimeout(() => {
      this.longPressTimer = null;
      this.longPressed = true;
      this.longPressHandler?.();
    }, this.longPressMs);
  }

  private cancelLongPress(): void {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    this.longPressed = false;
  }

  private invalidate(): void {
    this.graphic?.flagDirty();
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) {
      return;
    }
    this.enabled = enabled;
    if (!enabled) {
      this.armed = false;
    }
    this.invalidate();
  }

  setLabel(label: string): void {
    if (label === this.label) {
      return;
    }
    this.label = label;
    this.invalidate();
  }

  /** Brief highlight, used by the calibration confirmation. */
  flash(): void {
    this.flashing = true;
    this.invalidate();
    if (this.flashTimer !== null) {
      clearTimeout(this.flashTimer);
    }
    this.flashTimer = setTimeout(() => {
      this.flashTimer = null;
      this.flashing = false;
      this.invalidate();
    }, 160);
  }

  private paint(ctx: CanvasRenderingContext2D): void {
    const w = this.plateWidth;
    const h = this.plateHeight;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = this.fillColor();
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = this.edgeColor();
    ctx.lineWidth = EDGE_WIDTH;
    // Half a stroke inset keeps the whole border inside the plate.
    ctx.strokeRect(EDGE_WIDTH / 2, EDGE_WIDTH / 2, w - EDGE_WIDTH, h - EDGE_WIDTH);

    ctx.font = `600 ${this.fittedFontSize(w)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 0;
    ctx.fillStyle = this.textColor();
    ctx.fillText(this.label, w / 2, h / 2);
  }

  /** Shrinks the label until it fits the plate, so a long label never overflows the border. */
  private fittedFontSize(plateWidth: number): number {
    const scratch = document.createElement('canvas').getContext('2d');
    if (!scratch) {
      return this.fontSize;
    }
    const available = plateWidth - EDGE_WIDTH * 4;
    let size = this.fontSize;
    while (size > 18) {
      scratch.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
      if (scratch.measureText(this.label).width <= available) {
        return size;
      }
      size -= 2;
    }
    return size;
  }

  private fillColor(): string {
    if (!this.enabled) {
      return FILL_DISABLED;
    }
    if (this.armed) {
      return FILL_PRESSED;
    }
    return this.hovering || this.flashing ? FILL_HOVER : FILL_IDLE;
  }

  private edgeColor(): string {
    if (!this.enabled) {
      return EDGE_DISABLED;
    }
    if (this.armed) {
      return EDGE_PRESSED;
    }
    return this.hovering ? EDGE_HOVER : EDGE_IDLE;
  }

  private textColor(): string {
    if (!this.enabled) {
      return TEXT_DISABLED;
    }
    return this.hovering || this.armed || this.flashing ? TEXT_HOVER : TEXT_COLOR;
  }
}
