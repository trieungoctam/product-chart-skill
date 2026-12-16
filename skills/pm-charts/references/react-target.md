# React output

1. Copy `skills/pm-charts/assets/` into the app, for example `src/pm-charts/`.
2. Use the wrapper:

```tsx
import { PmChart, PmGrid } from './pm-charts/react/PmChart';

export function Review({ dau, funnel }) {
  return (
    <PmGrid>
      <PmChart chart="kpi-card" span={3} title="Daily active users" data={dau.kpi} />
      <PmChart chart="line" span={9} title="DAU by platform" question="Is growth coming from every platform?" data={dau.trend} />
      <PmChart chart="funnel" span={12} title="Signup to paid" data={funnel} />
    </PmGrid>
  );
}
```

- Works with React 18 and 19, Vite, Next.js (put it in a client component: `'use client'`) and other bundlers
  that import CSS. With TypeScript 6 or stricter CSS checks, keep your bundler's CSS module types
  (Vite: `vite/client`).
- `data` changes redraw in place. Changing `chart`, `title` or layout props remounts the card.
- Props match `MountOptions` in `assets/pm-charts.d.ts`, plus `span`, `className` and `style`.
- For Vietnamese labels change the import in `PmChart.tsx` to `../pm-charts.vi.js`.
- `setChartTheme('dark')` switches every chart; by default charts follow the system setting.
