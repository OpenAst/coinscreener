export function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[88px_1fr_42px] items-center gap-3 text-xs">
      <span className="text-zinc-500">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-zinc-200">
        <div
          className="block h-full rounded-full bg-emerald-500"
          style={{ width: `${Math.max(2, Math.min(value, 100))}%` }}
        />
      </span>
      <span className="font-mono text-zinc-700">{value.toFixed(0)}</span>
    </div>
  );
}
