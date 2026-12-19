interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  showText?: boolean;
}

export function ProgressRing({
  percentage,
  size = 38,
  strokeWidth = 3.5,
  color = "var(--brand-primary)",
  trackColor = "var(--surface-3)",
  showText = true,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <span className="wm-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="wm-ring-svg" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="none"
          className="wm-ring-progress"
        />
      </svg>
      {showText && <span className="wm-ring-label">{Math.round(clamped)}%</span>}
    </span>
  );
}
