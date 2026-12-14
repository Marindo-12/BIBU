import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  rechartsTheme,
  lineChartDefaults,
  tooltipDefaults,
  legendDefaults,
  axisDefaults,
  gridDefaults,
  chartColors,
} from './chartTheme';

export interface LineChartDataPoint {
  [key: string]: string | number;
}

export interface LineChartSeries {
  dataKey: string;
  name: string;
  color?: string;
  strokeWidth?: number;
  dotRadius?: number;
  dot?: boolean;
  type?: 'monotone' | 'linear' | 'step' | 'basis' | 'basisClosed' | 'basisOpen' | 'linearClosed' | 'natural' | 'monotoneX' | 'monotoneY';
}

export interface LineChartProps {
  data: LineChartDataPoint[];
  series: LineChartSeries[];
  xKey: string;
  height?: number;
  width?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  showLegend?: boolean;
  showGrid?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  yDomain?: [number | 'auto', number | 'auto'];
  tooltipFormatter?: (value: number, name: string) => [string, string];
  labelFormatter?: (value: number) => string;
  className?: string;
  'aria-label'?: string;
}

const defaultMargin = { top: 8, right: 16, bottom: 8, left: 8 };

export function LineChart({
  data,
  series,
  xKey,
  height = 280,
  width,
  margin = defaultMargin,
  showLegend = true,
  showGrid = true,
  showXAxis = true,
  showYAxis = true,
  yDomain = ['auto', 'auto'],
  tooltipFormatter,
  labelFormatter,
  className = '',
  'aria-label': ariaLabel = 'Line chart',
}: LineChartProps) {
  const colors = series.map((s, i) => s.color || rechartsTheme.colors[i % rechartsTheme.colors.length]);

  const renderCustomTooltip = (props: any) => {
    if (!props.active || !props.payload?.length) return null;

    const payload = props.payload;
    // Use the xKey value from the first payload entry for the tooltip label
    const label = payload[0]?.payload?.[xKey] || props.label || '';
    const formattedLabel = labelFormatter ? labelFormatter(label as number) : String(label);

    return (
      <div style={tooltipDefaults.contentStyle} role="tooltip">
        <div style={tooltipDefaults.labelStyle}>{formattedLabel}</div>
        {payload.map((entry: any, index: number) => {
          const seriesConfig = series.find(s => s.dataKey === entry.dataKey);
          const color = entry.color || colors[index % colors.length];
          const name = seriesConfig?.name || entry.name || entry.dataKey;
          let value = entry.value;
          let formattedValue = String(value);

          if (tooltipFormatter && typeof value === 'number') {
            const [val, unit] = tooltipFormatter(value, name);
            formattedValue = `${val}${unit ? ` ${unit}` : ''}`;
          } else if (typeof value === 'number') {
            formattedValue = value.toLocaleString('fr-FR');
          }

          return (
            <div key={entry.dataKey} style={tooltipDefaults.itemStyle}>
              <span
                style={{
                  display: 'inline-block',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: color,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <span style={{ color: chartColors.textPrimary, fontWeight: 600 }}>{formattedValue}</span>
              <span style={{ color: chartColors.textSecondary, fontSize: '12px' }}>{name}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDot = (props: { cx: number; cy: number; stroke: string; fill: string; payload?: { isActive?: boolean }; index: number }) => {
    const { cx, cy, stroke, fill, payload } = props;
    const isActive = payload?.isActive;
    const dotRadius = isActive ? (lineChartDefaults.activeDotRadius || 6) : (lineChartDefaults.dotRadius || 4);

    return (
      <g>
        {/* Surface ring (2px) - per dataviz spec */}
        <circle
          cx={cx}
          cy={cy}
          r={dotRadius + 2}
          fill={chartColors.surface}
          stroke={chartColors.surface}
          strokeWidth={2}
        />
        {/* Main dot */}
        <circle
          cx={cx}
          cy={cy}
          r={dotRadius}
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
        />
      </g>
    );
  };

  // CSS variables for theming (using inline style on root)
  const rootStyle = {
    width: width || '100%',
    height,
    '--surface-1': chartColors.surface,
    '--text-primary': chartColors.textPrimary,
    '--text-secondary': chartColors.textSecondary,
    '--series-1': chartColors.series1,
    '--series-2': chartColors.series2,
    '--series-3': chartColors.series3,
    '--series-4': chartColors.series4,
    '--series-5': chartColors.series5,
    '--series-6': chartColors.series6,
    '--series-7': chartColors.series7,
    '--series-8': chartColors.series8,
  } as React.CSSProperties;

  return (
    <div
      className={`viz-root ${className}`}
      style={rootStyle}
      role="img"
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height={height}>
        <RechartsLineChart
          data={data}
          margin={margin}
          layout="horizontal"
        >
          {showGrid && (
            <CartesianGrid
              {...gridDefaults}
              horizontal={true}
              vertical={false}
            />
          )}
          <XAxis
            dataKey={xKey}
            {...axisDefaults}
            tick={{ ...axisDefaults.tick, fill: chartColors.textSecondary }}
            axisLine={{ stroke: chartColors.axis }}
            tickLine={false}
            hide={!showXAxis}
            interval="preserveStartEnd"
          />
          <YAxis
            {...axisDefaults}
            domain={yDomain}
            tick={{ ...axisDefaults.tick, fill: chartColors.textSecondary }}
            axisLine={false}
            tickLine={false}
            hide={!showYAxis}
            width={40}
          />
          {showLegend && <Legend {...legendDefaults} />}
          <Tooltip
            content={renderCustomTooltip}
            cursor={{ stroke: chartColors.textSecondary, strokeWidth: 1, strokeDasharray: '4 4' }}
            position={{ x: 0, y: 0 }}
            offset={10}
            wrapperStyle={{ outline: 'none' }}
          />
          {series.map((s, index) => (
            <Line
              key={s.dataKey}
              type={s.type || lineChartDefaults.type}
              dataKey={s.dataKey}
              name={s.name}
              stroke={s.color || colors[index]}
              strokeWidth={s.strokeWidth || lineChartDefaults.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={s.dot !== false ? (dotProps: any) => renderDot({ ...dotProps, stroke: s.color || colors[index], fill: s.color || colors[index] }) : false}
              activeDot={{ r: lineChartDefaults.activeDotRadius }}
              isAnimationActive={true}
              animationDuration={300}
              animationEasing="ease-out"
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}