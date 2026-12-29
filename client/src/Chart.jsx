import { useEffect, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';

ChartJS.register(BarController, BarElement, CategoryScale, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip);
ChartJS.defaults.font.family = 'Satoshi, "Segoe UI", system-ui, sans-serif';
ChartJS.defaults.color = '#5a6270';

export default function Chart({ type, data, options, label }) {
  const canvas = useRef(null);

  useEffect(() => {
    const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : undefined;
    const chart = new ChartJS(canvas.current, {
      type,
      data,
      options: { responsive: true, maintainAspectRatio: false, animation, ...options },
    });
    return () => chart.destroy();
  }, [type, data, options]);

  return <canvas ref={canvas} role="img" aria-label={label} />;
}
