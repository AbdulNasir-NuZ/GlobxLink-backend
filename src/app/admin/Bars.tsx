export const transactionStages = ["verify", "structure", "track", "coordinate"] as const;

/** Horizontal bars counting how many rows hold each value. */
export function StageBars({ rows, stages, t }: { rows: Array<string | null>; stages: readonly string[]; t: (text: string) => string }) {
  return <Bars t={t} data={stages.map((stage) => [stage, rows.filter((row) => row === stage).length] as const)} />;
}

export function Bars({ data, t }: { data: ReadonlyArray<readonly [string, number]>; t: (text: string) => string }) {
  const max = Math.max(1, ...data.map(([, count]) => count));
  return (
    <div className="bars">
      {data.map(([label, count]) => (
        <div className="bar-row" key={label}>
          <span>{t(label)}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(100 * count) / max}%` }} /></div>
          <strong>{count}</strong>
        </div>
      ))}
    </div>
  );
}
