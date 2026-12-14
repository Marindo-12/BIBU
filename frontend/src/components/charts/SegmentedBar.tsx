import {
  chartColors,
  getCategoricalColors,
} from './chartTheme';

export interface SegmentedBarSegment {
  key: string;
  name: string;
  value: number;
  color?: string;
}

export interface SegmentedBarProps {
  segments: SegmentedBarSegment[];
  height?: number;
  width?: number;
  showLabels?: boolean;
  showTooltip?: boolean;
  className?: string;
  'aria-label'?: string;
  totalLabel?: string;
  // Tall segmented bar (28px height per spec) or thin (8px)
  variant?: 'tall' | 'thin';
}

const TALL_HEIGHT = 28;
const THIN_HEIGHT = 8;

export function SegmentedBar({
  segments,
  height,
  width,
  showLabels = true,
  showTooltip = true,
  className = '',
  'aria-label': ariaLabel = 'Segmented bar chart',
  totalLabel = 'Total',
  variant = 'tall',
}: SegmentedBarProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const barHeight = height || (variant === 'tall' ? TALL_HEIGHT : THIN_HEIGHT);
  const colors = segments.map((s, i) => s.color || getCategoricalColors(segments.length)[i]);
  const barWidth = width || '100%';

  // Calculate cumulative percentages for positioning
  let cumulative = 0;
  const segmentData = segments.map((segment, index) => {
    const pct = total > 0 ? (segment.value / total) * 100 : 0;
    const start = cumulative;
    cumulative += pct;
    return {
      ...segment,
      pct,
      start,
      color: colors[index],
    };
  });

  // CSS variables for theming (using inline style on root)
  const rootStyle = {
    width: barWidth,
    '--surface-1': chartColors.surface,
    '--text-primary': chartColors.textPrimary,
    '--text-secondary': chartColors.textSecondary,
  } as React.CSSProperties;

  return (
    <div
      className={`viz-root ${className}`}
      style={rootStyle}
      role="img"
      aria-label={ariaLabel}
    >
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: barHeight,
          borderRadius: variant === 'tall' ? '4px' : '9999px',
          backgroundColor: chartColors.surfaceContainer,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {segmentData.map((seg) => {
          if (seg.pct === 0) return null;

          const label = showLabels && variant === 'tall'
            ? `${seg.pct.toFixed(1).replace('.', ',')}%`
            : '';

          // Estimate text width to decide if label fits
          const textWidthEstimate = label.length * 7; // rough estimate
          const segmentWidthEstimate = (seg.pct / 100) * (typeof barWidth === 'number' ? barWidth : 400); // fallback
          const labelFits = showLabels && textWidthEstimate < segmentWidthEstimate - 16; // 16px padding

          const textColor = seg.color === chartColors.series4 || seg.color === '#FBBF24'
            ? '#0B0B0B'
            : '#FFFFFF';

          const segmentStyle: React.CSSProperties = {
            height: '100%',
            backgroundColor: seg.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: labelFits ? 'flex-start' : 'center',
            paddingLeft: labelFits ? '8px' : 0,
            position: 'relative',
            // Surface gap (2px) between segments
            marginLeft: seg.start > 0 ? '2px' : 0,
            width: seg.start > 0 ? `calc(${seg.pct}% - 2px)` : `${seg.pct}%`,
          };

          return (
            <div
              key={seg.key}
              style={segmentStyle}
              // Hover/focus for accessibility
              tabIndex={showTooltip ? 0 : undefined}
              role={showTooltip ? 'button' : undefined}
              aria-label={`${seg.name}: ${seg.value.toLocaleString('fr-FR')} ${totalLabel} (${seg.pct.toFixed(1).replace('.', ',')}%)`}
              onKeyDown={showTooltip ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); }} : undefined}
            >
              {labelFits && (
                <span
                  style={{
                    color: textColor,
                    fontSize: variant === 'tall' ? '11px' : '9px',
                    fontWeight: 600,
                    fontFamily: 'Inter, system-ui, sans-serif',
                    whiteSpace: 'nowrap',
                    textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                  }}
                >
                  {label}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend below the bar */}
      {variant === 'tall' && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '12px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '12px',
          }}
          role="list"
          aria-label="Legend"
        >
          {segmentData.map((seg) => (
            <div
              key={seg.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
              role="listitem"
            >
              <span
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '2px',
                  backgroundColor: seg.color,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <span style={{ color: chartColors.textPrimary, fontWeight: 500 }}>{seg.name}</span>
              <span style={{ color: chartColors.textSecondary }}>
                {seg.value.toLocaleString('fr-FR')} {totalLabel} ({seg.pct.toFixed(1).replace('.', ',')}%)
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}