"use client";

interface GaugeProps {
  value: number; // 0–100
  label: string;
  color: string;
  size?: number;
}

export default function ArcGauge({ value, label, color, size = 160 }: GaugeProps) {
  const r = 58;
  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = 10;

  // Arc goes from 225° to -45° (270° sweep)
  const startAngle = 225;
  const sweepAngle = 270;
  const angle = startAngle - (value / 100) * sweepAngle;

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(cx: number, cy: number, r: number, start: number, end: number) {
    const s = polarToCartesian(cx, cy, r, start);
    const e = polarToCartesian(cx, cy, r, end);
    const large = Math.abs(start - end) > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 0 ${e.x} ${e.y}`;
  }

  // Track: full arc (225 → -45 going clockwise, i.e. end at 315+something)
  const trackStart = 135; // -90 + 225 offset
  const trackEnd = 45;    // computed end

  const bgPath = describeArc(cx, cy, r, 135, 45);
  const valPath = describeArc(cx, cy, r, 135, 135 - (value / 100) * 270);

  const statusColor =
    value < 20 ? "#ef4444" : value < 40 ? "#f59e0b" : color;

  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={`${label}: ${value}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {/* Track */}
        <path
          d={bgPath}
          fill="none"
          stroke="#1e2d3d"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Value arc */}
        <path
          d={valPath}
          fill="none"
          stroke={statusColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{ transition: "d 0.6s ease, stroke 0.6s ease" }}
        />
        {/* Centre text */}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="white" fontSize="22" fontWeight="900" fontFamily="monospace">
          {value.toFixed(1)}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
          %
        </text>
      </svg>
      <span className="text-xs font-semibold tracking-widest uppercase text-slate-400">{label}</span>
    </div>
  );
}
