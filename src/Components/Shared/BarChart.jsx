// Simple horizontal bars (no chart library). items: [{ label, value, max?, note?, tone? }]
export default function BarChart({ items, unit = "", height = "h-2.5" }) {
  const max = Math.max(1, ...items.map((i) => i.max ?? i.value));
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label} className="text-xs">
          <div className="mb-0.5 flex justify-between gap-2"><span className="truncate font-medium text-ink-700">{i.label}</span><span className="shrink-0 text-ink-500">{i.note ?? `${i.value}${unit}`}</span></div>
          <div className={`${height} w-full rounded-full bg-ink-100`} role="img" aria-label={`${i.label}: ${i.value}${unit}`}><div className={`${height} rounded-full ${i.tone === "bad" ? "bg-crimson-500" : i.tone === "warn" ? "bg-amber-500" : "bg-brand-600"}`} style={{ width: `${Math.max(2, (i.value / max) * 100)}%` }} /></div>
        </li>))}
    </ul>
  );
}
