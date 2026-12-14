import { chartColors } from './chartTheme';

export interface StatTileProps {
  label: string;
  value: string | number;
  delta?: {
    value: number;
    label: string;
    positiveIsGood?: boolean;
  };
  trend?: number[]; // sparkline data
  icon?: React.ReactNode;
  iconBgColor?: string;
  iconColor?: string;
  valueColor?: 'primary' | 'danger' | 'success' | 'warning' | 'info';
  className?: string;
  onClick?: () => void;
}

const valueColorMap = {
  primary: chartColors.textPrimary,
  danger: chartColors.series8,
  success: chartColors.series6,
  warning: chartColors.series4,
  info: chartColors.series3,
};

export function StatTile({
  label,
  value,
  delta,
  trend,
  icon,
  iconBgColor = chartColors.series1 + '20', // 12% opacity
  iconColor = chartColors.series1,
  valueColor = 'primary',
  className = '',
  onClick,
}: StatTileProps) {
  const displayValue = typeof value === 'number' ? value.toLocaleString('fr-FR') : value;

  return (
    <article
      className={`bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full transition-colors duration-state-change ${className}`}
      style={{
        cursor: onClick ? 'pointer' : undefined,
        backgroundColor: chartColors.surface,
        borderColor: chartColors.outline,
      }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }} : undefined}
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-label text-label-md text-on-neutral-soft" style={{ color: chartColors.textSecondary }}>
          {label}
        </h2>
        {icon && (
          <span
            className="w-9 h-9 rounded-DEFAULT inline-flex items-center justify-center"
            style={{
              backgroundColor: iconBgColor,
              color: iconColor,
            }}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </header>
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <p
          className="font-display text-display-lg tabular-nums"
          style={{
            color: valueColorMap[valueColor],
            fontFamily: 'Manrope, system-ui, sans-serif',
          }}
        >
          {displayValue}
        </p>
        {delta && (
          <span
            className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full"
            style={{
              backgroundColor: (delta.positiveIsGood !== false ? delta.value >= 0 : delta.value <= 0)
                ? chartColors.series6 + '20'
                : chartColors.series8 + '20',
              color: (delta.positiveIsGood !== false ? delta.value >= 0 : delta.value <= 0)
                ? chartColors.series6
                : chartColors.series8,
            }}
          >
            {delta.value >= 0 ? '+' : ''}{delta.value.toLocaleString('fr-FR')} {delta.label}
          </span>
        )}
      </div>
      {trend && trend.length > 0 && (
        <div
          className="w-full h-10"
          style={{ marginTop: '8px' }}
          aria-hidden="true"
        >
          <Sparkline data={trend} color={valueColorMap[valueColor]} />
        </div>
      )}
    </article>
  );
}

// Simple sparkline component
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((value - min) / range) * 80 - 10; // 10% padding top/bottom
    return `${x}% ${y}%`;
  }).join(', ');

  // Current point (last)
  const currentX = 100;
  const currentY = 100 - ((data[data.length - 1] - min) / range) * 80 - 10;

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="sparkline-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Area */}
      <path
        d={`M0,100 L${points} L100%,100 Z`}
        fill="url(#sparkline-gradient)"
      />
      {/* Line */}
      <path
        d={`M${points}`}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity="0.8"
      />
      {/* Current point */}
      <circle
        cx={`${currentX}%`}
        cy={`${currentY}%`}
        r="3"
        fill={color}
      />
    </svg>
  );
}