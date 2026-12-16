// Example: a small dashboard with the React wrapper. Works in any React 18+ app (Vite, Next.js client component, CRA).
// Copy skills/product-charts/assets/ into your project (for example src/product-charts/) and fix the import path.
import { useState } from 'react';
import { ProductChart, ProductChartGrid } from '../../skills/product-charts/assets/react/ProductChart';

const dates = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
const wave = (base: number, k: number) => dates.map((_, i) => Math.round(base * (1 + 0.08 * Math.sin(i / 2 + k))));

export default function App() {
  const [week, setWeek] = useState(0);
  const signups = { label: 'New signups', display: (6120 + week * 140).toLocaleString('en-US'), cur: 6120 + week * 140, prev: 5890, spark: wave(430, week) };
  const trend = {
    dates,
    series: [
      { name: 'iOS', values: wave(4600, week), previous: wave(4300, 1) },
      { name: 'Android', values: wave(3900, week + 1), previous: wave(3800, 2) },
      { name: 'Web', values: wave(1600, week + 2), previous: wave(1650, 3) },
    ],
  };
  const funnel = { steps: [
    { name: 'Sign up', count: 6120, time: '' },
    { name: 'First lesson', count: 4290, time: '6 min' },
    { name: 'Checkout', count: 930, time: '2.1 days' },
    { name: 'Paid', count: 402, time: '15 min' },
  ] };
  return (
    <main style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>
      <button onClick={() => setWeek(w => w + 1)}>Next week</button>
      <ProductChartGrid>
        <ProductChart chart="kpi-card" span={4} title="New signups" data={signups} />
        <ProductChart chart="donut" span={8} title="Share by platform"
          data={[{ name: 'iOS', value: 128000 }, { name: 'Android', value: 109000 }, { name: 'Web', value: 45000 }]} />
        <ProductChart chart="line" span={12} title="Daily active users by platform" question="Is growth coming from every platform?" data={trend} />
        <ProductChart chart="funnel" span={12} title="Signup to paid" data={funnel} />
      </ProductChartGrid>
    </main>
  );
}
