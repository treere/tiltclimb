import * as ex from 'excalibur';

const WIDTH = 140;
const HEIGHT = 12;

const TRACK = '#232b36';
const COOL = '#7fd4ff';
const HOT = '#ffb86b';
const JAMMED = '#ff6b6b';

/** Below this fraction the bar is cool, above it warm; jammed always wins. */
const HOT_FROM = 0.6;

/**
 * Thin heat bar drawn with the 2D canvas API, like the buttons: a track and a fill, no anchors.
 */
export class HeatBar extends ex.ScreenElement {
  private value = 0;
  private jammed = false;
  /** What the raster currently shows: rebuilt only when the drawn shape would differ. */
  private paintedFill = -1;
  private paintedColor = '';
  private readonly graphic: ex.Canvas;

  constructor(x: number, y: number) {
    super({ name: 'heat-bar', x: x - WIDTH / 2, y: y - HEIGHT / 2, width: WIDTH, height: HEIGHT });

    this.graphic = new ex.Canvas({
      width: WIDTH,
      height: HEIGHT,
      cache: true,
      draw: (ctx: CanvasRenderingContext2D) => this.paint(ctx),
    });
    this.graphics.use(this.graphic);
  }

  /** `fraction` in [0, 1]; `jammed` forces the warning colour whatever the fraction. */
  setValue(fraction: number, jammed: boolean): void {
    const value = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0));
    const fill = fillWidthFor(value);
    const color = colorFor(value, jammed);

    // A whole pixel of fill and a colour step are the only changes that can be seen: everything
    // between them would rebuild an identical bitmap.
    if (Math.round(fill) === Math.round(this.paintedFill) && color === this.paintedColor) {
      this.value = value;
      this.jammed = jammed;
      return;
    }

    this.value = value;
    this.jammed = jammed;
    this.paintedFill = fill;
    this.paintedColor = color;
    this.graphic.flagDirty();
  }

  private paint(ctx: CanvasRenderingContext2D): void {
    const radius = HEIGHT / 2;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = TRACK;
    ctx.beginPath();
    ctx.roundRect(0, 0, WIDTH, HEIGHT, radius);
    ctx.fill();

    const fillWidth = Math.max(this.value > 0 ? HEIGHT : 0, WIDTH * this.value);
    if (fillWidth > 0) {
      ctx.fillStyle = colorFor(this.value, this.jammed);
      ctx.beginPath();
      ctx.roundRect(0, 0, fillWidth, HEIGHT, radius);
      ctx.fill();
    }
  }
}

/** Width of the drawn fill: a visible stub as soon as there is any heat, then proportional. */
function fillWidthFor(value: number): number {
  return Math.max(value > 0 ? HEIGHT : 0, WIDTH * value);
}

function colorFor(value: number, jammed: boolean): string {
  if (jammed) {
    return JAMMED;
  }
  return value >= HOT_FROM ? HOT : COOL;
}
