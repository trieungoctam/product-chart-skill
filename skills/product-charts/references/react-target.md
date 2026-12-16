# React output

1. Copy `skills/product-charts/assets/` into the app, for example `src/product-charts/`.
2. Use the wrapper:

```tsx
import { ProductChart, ProductChartGrid } from './product-charts/react/ProductChart';

export function Review({ dau, funnel }) {
  return (
    <ProductChartGrid>
      <ProductChart chart="kpi-card" span={3} title="Daily active users" data={dau.kpi} />
      <ProductChart chart="line" span={9} title="DAU by platform" question="Is growth coming from every platform?" data={dau.trend} />
      <ProductChart chart="funnel" span={12} title="Signup to paid" data={funnel} />
    </ProductChartGrid>
  );
}
```

- Works with React 18 and 19, Vite, Next.js (put it in a client component: `'use client'`) and other bundlers
  that import CSS. With TypeScript 6 or stricter CSS checks, keep your bundler's CSS module types
  (Vite: `vite/client`).
- `data` changes redraw in place. Changing `chart`, `title` or layout props remounts the card.
- Props match `MountOptions` in `assets/product-charts.d.ts`, plus `span`, `className` and `style`.
- For Vietnamese labels change the import in `ProductChart.tsx` to `../product-charts.vi.js`.
- `setChartTheme('dark')` switches every chart; by default charts follow the system setting.
