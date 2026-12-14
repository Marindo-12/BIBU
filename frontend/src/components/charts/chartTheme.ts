// Chart theme configuration for Recharts
// Based on the project's design system (src/index.css) and dataviz methodology

export const chartColors = {
  // Categorical palette (following dataviz fixed hue order)
  // Slot 1: blue - primary
  series1: '#1F4D7A',        // --color-primary
  // Slot 2: orange - accent
  series2: '#16845B',        // --color-accent (green in this system, but used as slot 2)
  // Slot 3: aqua - info
  series3: '#2563A6',        // --color-info
  // Slot 4: yellow - warning
  series4: '#B96B12',        // --color-warning
  // Slot 5: magenta - custom
  series5: '#8B5CF6',
  // Slot 6: green - success
  series6: '#16845B',        // --color-success
  // Slot 7: violet - custom
  series7: '#7C3AED',
  // Slot 8: red - danger
  series8: '#A62F3E',        // --color-danger

  // Status colors (reserved meanings)
  good: '#16845B',           // --color-success
  warning: '#B96B12',        // --color-warning
  serious: '#F97316',        // orange-500
  critical: '#A62F3E',       // --color-danger

  // Surface & text
  surface: '#FFFFFF',        // --color-surface
  surfaceContainer: '#F3F4F6', // --color-surface-container
  surfaceContainerLow: '#FAFAFA', // --color-surface-container-low
  background: '#F8FAFC',     // --color-background
  textPrimary: '#111827',    // --color-on-surface
  textSecondary: '#6B7280',  // --color-on-neutral-soft
  textOnSurfaceVariant: '#4B5563', // --color-on-surface-variant
  outline: '#D1D5DB',        // --color-outline
  outlineStrong: '#9CA3AF',  // --color-outline-strong

  // Grid & axes
  grid: '#E7E7E7',           // one step off surface
  axis: '#C2C2C2',           // baseline/axis
};

// Dark mode colors (for future use)
export const chartColorsDark = {
  series1: '#3B82F6',
  series2: '#22C55E',
  series3: '#3B82F6',
  series4: '#FBBF24',
  series5: '#A78BFA',
  series6: '#22C55E',
  series7: '#A78BFA',
  series8: '#EF4444',
  good: '#22C55E',
  warning: '#FBBF24',
  serious: '#FB923C',
  critical: '#EF4444',
  surface: '#191919',
  surfaceContainer: '#1F2937',
  surfaceContainerLow: '#111827',
  background: '#0B0B0B',
  textPrimary: '#EFEFEF',
  textSecondary: '#9CA3AF',
  textOnSurfaceVariant: '#9CA3AF',
  outline: '#374151',
  outlineStrong: '#6B7280',
  grid: '#303030',
  axis: '#474747',
};

// Recharts theme
export const rechartsTheme = {
  colors: [
    chartColors.series1,
    chartColors.series2,
    chartColors.series3,
    chartColors.series4,
    chartColors.series5,
    chartColors.series6,
    chartColors.series7,
    chartColors.series8,
  ],
  // Font from design system
  fontFamily: 'Inter, system-ui, sans-serif',
  fontSize: 13,
};

// Chart default props following dataviz mark specs
export const lineChartDefaults = {
  strokeWidth: 2,
  dot: true,
  dotRadius: 4,
  activeDotRadius: 6,
  type: 'monotone' as const,
};

export const barChartDefaults = {
  maxBarThickness: 24, // <= 24px per dataviz spec
  radius: [4, 4, 0, 0], // 4px rounded data-end, square at baseline
  minPointSize: 8, // >= 8px markers
};

export const areaChartDefaults = {
  type: 'monotone' as const,
  opacity: 0.1, // ~10% opacity wash
};

export const tooltipDefaults = {
  contentStyle: {
    backgroundColor: chartColors.surface,
    border: `1px solid ${chartColors.outline}`,
    borderRadius: '8px',
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    padding: '12px 16px',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: '13px',
  },
  labelStyle: {
    color: chartColors.textSecondary,
    fontWeight: 500,
    fontSize: '12px',
    marginBottom: '8px',
    paddingBottom: '8px',
    borderBottom: `1px solid ${chartColors.outline}`,
  },
  itemStyle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '4px 0',
  },
  labelFormatter: undefined, // will be set per chart
};

export const legendDefaults = {
  layout: 'horizontal' as const,
  align: 'center' as const,
  verticalAlign: 'bottom' as const,
  iconType: 'line' as const,
  iconSize: 12,
  iconHeight: 3,
  paddingTop: 16,
  formatter: (value: string) => value,
};

export const axisDefaults = {
  stroke: chartColors.axis,
  fontSize: 11,
  fontFamily: 'Inter, system-ui, sans-serif',
  fill: chartColors.textSecondary,
  tickLine: false,
  axisLine: true,
  tick: { fill: chartColors.textSecondary, fontSize: 11 },
};

export const gridDefaults = {
  stroke: chartColors.grid,
  strokeDasharray: '0', // solid, never dashed per dataviz spec
  horizontal: true,
  vertical: false,
};

// Helper to generate categorical colors for N series
export function getCategoricalColors(count: number): string[] {
  const baseColors = [
    chartColors.series1,
    chartColors.series2,
    chartColors.series3,
    chartColors.series4,
    chartColors.series5,
    chartColors.series6,
    chartColors.series7,
    chartColors.series8,
  ];
  return baseColors.slice(0, Math.min(count, 8));
}

// Helper for ordinal/sequential (one hue, light to dark)
export function getSequentialColors(count: number, hue: 'blue' | 'green' | 'orange' = 'blue'): string[] {
  // Using project's primary hue (blue) for sequential
  // Steps from light to dark: 100, 200, 300, 400, 500, 600, 700
  const blueSteps = [
    '#CCE3FD', // 100
    '#9DC8F7', // 200
    '#6AABF1', // 300
    '#338CED', // 400
    '#257DE0', // 500
    '#1B64BE', // 550
    '#1757AC', // 600
    '#0F4A96', // 650
    '#0E3D7E', // 700
  ];

  const greenSteps = [
    '#D1F5E0', // light success
    '#A3E9C9',
    '#74D9B0',
    '#45C997',
    '#16B97E', // --color-success
    '#0FA86B',
    '#0A9658',
    '#068445',
    '#057232',
  ];

  const orangeSteps = [
    '#FEF3C7', // light warning
    '#FDE68A',
    '#FCD34D',
    '#FBBF24',
    '#F59E0B', // --color-warning
    '#D97706',
    '#B45309',
    '#92400E',
    '#78350F',
  ];

  const steps = hue === 'green' ? greenSteps : hue === 'orange' ? orangeSteps : blueSteps;
  // Return evenly spaced steps
  if (count >= steps.length) return steps;
  const step = Math.floor(steps.length / count);
  return Array.from({ length: count }, (_, i) => steps[i * step]);
}