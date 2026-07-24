/** FUGAMETRE ibresi — 5 kademeli yarım kadran + ibre (React/SVG) */
const SEGMENTS: Array<[number, number, string]> = [
  [0, 20, '#A63A4B'],
  [20, 40, '#B95F3C'],
  [40, 60, '#C79432'],
  [60, 80, '#7C8C3F'],
  [80, 100, '#4E7D5B'],
];

export function tierColor(score: number): string {
  return SEGMENTS.find(([a, b]) => score >= a && score <= b)?.[2] ?? SEGMENTS[0][2];
}

export default function FugametreGauge({ score, size = 84 }: { score: number; size?: number }) {
  const cx = size / 2;
  const cy = size * 0.6;
  const r = size * 0.4;
  const sw = size * 0.11;
  const ang = (p: number) => Math.PI * (1 - p / 100);
  const pt = (p: number, rad: number): [number, number] => [
    cx + rad * Math.cos(ang(p)),
    cy - rad * Math.sin(ang(p)),
  ];
  const [nx, ny] = pt(score, r - sw * 0.2);
  const col = tierColor(score);

  return (
    <svg
      width={size}
      height={size * 0.82}
      viewBox={`0 0 ${size} ${size * 0.82}`}
      role="img"
      aria-label={`Fugametre %${score}`}
    >
      {SEGMENTS.map(([p1, p2, c]) => {
        const [x1, y1] = pt(p1 + 1.5, r);
        const [x2, y2] = pt(p2 - 1.5, r);
        return (
          <path
            key={c}
            d={`M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`}
            stroke={c}
            strokeWidth={sw}
            fill="none"
          />
        );
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={col} strokeWidth={size * 0.035} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={size * 0.055} fill={col} />
      <circle cx={cx} cy={cy} r={size * 0.022} fill="#fff" />
      <text
        x={cx}
        y={cy + size * 0.2}
        textAnchor="middle"
        fontWeight={800}
        fontSize={size * 0.17}
        fill="#3A3340"
      >
        %{score}
      </text>
    </svg>
  );
}
