import { LinePlot, PlotLegend, type LinePlotProps } from "./LinePlot";

/** The small line chart inside a card: this period, the comparison dashed, and their names under it. */
export function TrendChart({ height = 180, ...plot }: Omit<LinePlotProps, "lit" | "className">) {
  const compared = plot.points.some((p) => p.previous !== null);
  return (
    <>
      <LinePlot {...plot} height={height} />
      <PlotLegend currentLabel={plot.currentLabel} previousLabel={compared ? plot.previousLabel : null} />
    </>
  );
}
