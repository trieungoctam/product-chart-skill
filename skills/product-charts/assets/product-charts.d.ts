// Types for the product-charts runtime (product-charts.js sets window.ProductCharts).
export type ChartName = string; // see references/chart-index.json for the 54 names

export interface MountOptions {
  /** Chart name, for example "line", "funnel", "retention-grid". */
  chart: ChartName;
  /** Your data, in the shape of references/samples/<chart>.json. Leave out to draw the built-in sample. */
  data?: unknown;
  /** Card title. Defaults to the sample title, or none when you pass data. */
  title?: string;
  /** One line under the title: the question the chart answers. */
  question?: string;
  /** Footnote under the chart. false hides it. */
  note?: string | false;
  /** Plot height in px for charts that have one. */
  height?: number;
  /** false draws the chart without the card frame. */
  frame?: boolean;
  /** Show the previous period and deltas. Default: only when the data has "previous" or "prev". */
  compare?: boolean;
  /** false skips the console warning when data does not match the spec schema. Default true. */
  validate?: boolean;
  /** Add the card after existing content instead of replacing it. */
  append?: boolean;
  onRender?: (card: HTMLElement) => void;
}

export interface ChartHandle {
  el: HTMLElement;
  update(data: unknown): void;
  redraw(): void;
  destroy(): void;
}

export interface ChartInfo { name: string; title?: string; question?: string; shape?: string; kind?: string }

export interface ProductChartsApi {
  version: string;
  /** Product chart spec version this runtime follows, "1.0". */
  specVersion: string;
  mount(target: string | HTMLElement, options: MountOptions): ChartHandle;
  mountAll(root?: ParentNode): ChartHandle[];
  list(): ChartInfo[];
  sample(name: ChartName): unknown;
  setTheme(theme: 'light' | 'dark' | 'auto'): void;
  names(): ChartName[];
  /** Problems with one chart's data under spec 1.0; empty when it matches. */
  validate(name: ChartName, data: unknown): string[];
}

declare global {
  interface Window { ProductCharts: ProductChartsApi }
}
