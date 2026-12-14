import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  barChartDefaults,
  tooltipDefaults,
  legendDefaults,
  axisDefaults,
  gridDefaults,
  chartColors,
  getCategoricalColors,
} from './chartTheme';

export interface BarChartDataPoint {
  name: string;
  value: number;
  [key: string]: string | number;
}

export interface BarChartSeries {
  dataKey: string;
  name: string;
  color?: string;
}

export interface BarChartProps {
  data: BarChartDataPoint[];
  series: BarChartSeries[];
  xKey: string;
  height?: number;
  width?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  layout?: 'horizontal' | 'vertical';
  showLegend?: boolean;
  showGrid?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  xDomain?: [number | 'auto', number | 'auto'];
  yDomain?: [number | 'auto', number | 'auto'];
  maxBarThickness?: number;
  tooltipFormatter?: (value: number, name: string) => [string, string];
  labelFormatter?: (value: number) => string;
  showValues?: boolean;
  className?: string;
  'aria-label'?: string;
  // For horizontal bar chart with long labels
  yAxisWidth?: number;
  xAxisHeight?: number;
}

const defaultMargin = { top: 8, right: 16, bottom: 8, left: 8 };

export function BarChart({
  data,
  series,
  xKey,
  height = 280,
  width,
  margin = defaultMargin,
  layout = 'vertical',
  showLegend = series.length > 1,
  showGrid = true,
  showXAxis = true,
  showYAxis = true,
  xDomain = ['auto', 'auto'],
  yDomain = ['auto', 'auto'],
  maxBarThickness = barChartDefaults.maxBarThickness,
  tooltipFormatter,
  labelFormatter,
  showValues = false,
  className = '',
  'aria-label': ariaLabel = 'Bar chart',
  yAxisWidth = 120,
  xAxisHeight = 40,
}: BarChartProps) {
  const isHorizontal = layout === 'horizontal';
  const colors = series.map((s, i) => s.color || getCategoricalColors(series.length)[i]);

  const renderCustomTooltip = (props: any) => {
    if (!props.active || !props.payload?.length) return null;

    const payload = props.payload;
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
                  width: isHorizontal ? '12px' : '8px',
                  height: isHorizontal ? '12px' : '8px',
                  borderRadius: isHorizontal ? '2px' : '50%',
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

  // Custom cell for surface gap (2px) between bars in grouped charts
  const renderBar = (props: any) => {
    const { x, y, width, height, radius, fill, payload, index } = props;
    const isStacked = series.length > 1 && !isHorizontal;

    return (
      <g>
        {/* Surface gap - 2px gap between adjacent bars */}
        {isStacked && index > 0 && (
          <rect
            x={isHorizontal ? x : x - 2}
            y={isHorizontal ? y - 2 : y}
            width={isHorizontal ? width : 2}
            height={isHorizontal ? 2 : height}
            fill={chartColors.surface}
          />
        )}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={isHorizontal ? (radius?.[0] || 0) : (radius?.[0] || 0)}
          ry={isHorizontal ? (radius?.[1] || 0) : (radius?.[1] || 0)}
          fill={fill}
        />
        {/* Value label on bar if showValues */}
        {showValues && payload?.value != null && (
          <text
            x={isHorizontal ? x + width + 4 : x + width / 2}
            y={isHorizontal ? y + height / 2 + 4 : y - 4}
            textAnchor={isHorizontal ? 'start' : 'middle'}
            dominantBaseline={isHorizontal ? 'middle' : 'hanging'}
            fill={chartColors.textPrimary}
            fontSize={11}
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight={500}
          >
            {labelFormatter ? labelFormatter(payload.value) : payload.value.toLocaleString('fr-FR')}
          </text>
        )}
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
        <RechartsBarChart
          data={data}
          margin={margin}
          layout={layout}
          barCategoryGap={isHorizontal ? 12 : '20%'}
          barGap={2} // 2px surface gap between grouped bars
        >
          {showGrid && (
            <CartesianGrid
              {...gridDefaults}
              horizontal={!isHorizontal}
              vertical={isHorizontal}
            />
          )}
          <XAxis
            dataKey={isHorizontal ? undefined : xKey}
            type={isHorizontal ? 'number' : 'category'}
            {...axisDefaults}
            domain={isHorizontal ? xDomain : undefined}
            tick={{ ...axisDefaults.tick, fill: chartColors.textSecondary }}
            axisLine={{ stroke: isHorizontal ? chartColors.axis : 'none' }}
            tickLine={false}
            hide={!showXAxis}
            interval="preserveStartEnd"
            height={xAxisHeight}
            minTickGap={40}
            tickFormatter={labelFormatter}
          />
          <YAxis
            dataKey={isHorizontal ? xKey : undefined}
            type={isHorizontal ? 'category' : 'number'}
            {...axisDefaults}
            domain={isHorizontal ? undefined : yDomain}
            tick={{ ...axisDefaults.tick, fill: chartColors.textSecondary, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            hide={!showYAxis}
            width={yAxisWidth}
            interval={0}
            minTickGap={24}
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
            <Bar
              key={s.dataKey}
              dataKey={s.dataKey}
              name={s.name}
              fill={s.color || colors[index]}
              stroke="none"
              radius={isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} // rounded data-end, square at baseline
              maxBarSize={maxBarThickness}
              minPointSize={8}
              shape={renderBar}
              isAnimationActive={true}
              animationDuration={300}
              animationEasing="ease-out"
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}