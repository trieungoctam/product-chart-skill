// React wrapper for the pm-charts runtime. Copy this folder's parent (assets/) into your app,
// or keep the relative paths below in step with where you put the files.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import '../pm-charts.css';
import '../pm-charts.js'; // sets window.PMCharts (use '../pm-charts.vi.js' for Vietnamese labels)
import type { ChartHandle, MountOptions } from '../pm-charts';

export type PmChartProps = Omit<MountOptions, 'append' | 'onRender'> & {
  /** Grid width on a 12-column PmGrid: 3, 4, 5, 6 (default), 7, 8 or 12. */
  span?: 3 | 4 | 5 | 6 | 7 | 8 | 12;
  className?: string;
  style?: CSSProperties;
  onRender?: (card: HTMLElement) => void;
};

export function PmChart({ chart, data, title, question, note, height, frame, compare, span = 6, className, style, onRender }: PmChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useRef<ChartHandle | null>(null);
  const first = useRef(true);

  // Mount once per chart type and layout options.
  useEffect(() => {
    if (!ref.current) return;
    handle.current = window.PMCharts.mount(ref.current, { chart, data, title, question, note, height, frame, compare, onRender });
    first.current = true;
    return () => { handle.current?.destroy(); handle.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, title, question, note, height, frame, compare]);

  // New data redraws in place.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (data !== undefined) handle.current?.update(data);
  }, [data]);

  return <div ref={ref} className={`pmc span-${span}${className ? ' ' + className : ''}`} style={style} />;
}

/** 12-column responsive grid: 2 columns on tablets, 1 on phones. */
export function PmGrid({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`pmc-grid${className ? ' ' + className : ''}`} style={style}>{children}</div>;
}

/** Switch every mounted chart to light, dark or the system setting. */
export const setChartTheme = (t: 'light' | 'dark' | 'auto') => window.PMCharts.setTheme(t);

export default PmChart;
