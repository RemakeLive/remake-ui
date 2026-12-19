/** One entry per label in display order. A missing value leaves a gap. */
export type ChartValues = readonly (number | null | undefined)[];

export interface ChartSeries {
  label: string;
  values: ChartValues;
  /** A reference period aligned to the current labels by index. */
  previous?: ChartValues;
  color?: string;
}

export interface ChartProps {
  label: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** Indices to label on the horizontal axis. All samples remain inspectable. */
  tickIndices?: readonly number[];
  /** Optional compact axis labels, independent of the full inspection labels. */
  tickLabel?: (index: number) => string;
  /** The host already supplies the title and legend. The accessible name is retained. */
  hideHeading?: boolean;
  locale?: string;
  formatValue?: (value: number) => string;
  compareLabel?: string;
  emptyLabel?: string;
}

export interface ChartTooltipRow {
  label: string;
  value: string;
  before?: string | null;
  color?: string;
}

export interface MetricItem {
  label: string;
  value: number;
  previous?: number;
  /** Optional series used for the miniature chart and summary. */
  values?: ChartValues;
  /** Custom comparison, e.g. a percentage rounded with a domain-specific threshold. */
  delta?: { text: string; direction: -1 | 0 | 1 };
  /** Preformatted summaries, e.g. a peak accompanied by its date. */
  summary?: { average: string; peak: string };
  color?: string;
}
