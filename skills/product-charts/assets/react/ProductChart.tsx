// React wrapper for the product-charts runtime. Copy this folder's parent (assets/) into your app,
// or keep the relative paths below in step with where you put the files.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import '../product-charts.css';
import '../product-charts.js'; // sets window.ProductCharts (use '../product-charts.vi.js' for Vietnamese labels)
import type { ChartHandle, MountOptions } from '../product-charts';

export type ProductChartProps = Omit<MountOptions, 'append' | 'onRender'> & {
  /** Grid width on a 12-column ProductChartGrid: 3, 4, 5, 6 (default), 7, 8 or 12. */
  span?: 3 | 4 | 5 | 6 | 7 | 8 | 12;
  className?: string;
  style?: CSSProperties;
  onRender?: (card: HTMLElement) => void;
};

export function ProductChart({ chart, data, title, question, note, height, frame, compare, span = 6, className, style, onRender }: ProductChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useRef<ChartHandle | null>(null);
  const first = useRef(true);

  // Mount once per chart type and layout options.
  useEffect(() => {
    if (!ref.current) return;
    handle.current = window.ProductCharts.mount(ref.current, { chart, data, title, question, note, height, frame, compare, onRender });
    first.current = true;
    return () => { handle.current?.destroy(); handle.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, title, question, note, height, frame, compare]);

  // New data redraws in place.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (data !== undefined) handle.current?.update(data);
  }, [data]);

  return <div ref={ref} className={`pchart span-${span}${className ? ' ' + className : ''}`} style={style} />;
}

/** 12-column responsive grid: 2 columns on tablets, 1 on phones. */
export function ProductChartGrid({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`pchart-grid${className ? ' ' + className : ''}`} style={style}>{children}</div>;
}

/** Switch every mounted chart to light, dark or the system setting. */
export const setChartTheme = (t: 'light' | 'dark' | 'auto') => window.ProductCharts.setTheme(t);

export default ProductChart;
