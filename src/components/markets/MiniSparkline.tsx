"use client";

interface MiniSparklineProps {
  prices?: number[];
  positive?: boolean;
}

export function MiniSparkline({ prices, positive }: MiniSparklineProps) {
  if (!prices || prices.length < 2) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  // Downsample to ~28 points for crisp, lightweight SVG rendering
  const step = Math.max(1, Math.floor(prices.length / 28));
  const sampled: number[] = [];
  for (let i = 0; i < prices.length; i += step) {
    sampled.push(prices[i]);
  }
  if (sampled[sampled.length - 1] !== prices[prices.length - 1]) {
    sampled.push(prices[prices.length - 1]);
  }

  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const range = max - min || 1;
  const width = 96;
  const height = 28;
  const pad = 2;

  const coords = sampled
    .map((val, idx) => {
      const x = pad + (idx / (sampled.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const isUp =
    positive !== undefined
      ? positive
      : sampled[sampled.length - 1] >= sampled[0];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="inline-block overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={isUp ? "#10b981" : "#f43f5e"}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}
