import { useSchool } from "../hooks/useSchool";

// Letterhead for printouts: logo, school name, address, phone/website.
export default function SchoolHeader({ title, subtitle, compact = false }) {
  const sc = useSchool();
  return (
    <div className="mb-3 border-b border-ink-300 pb-2 text-center">
      <div className="flex items-center justify-center gap-3">
        <img src={sc.logoSrc} alt="" className={compact ? "h-10 w-10 object-contain" : "h-14 w-14 object-contain"} />
        <div className="leading-tight">
          <p className={compact ? "text-base font-bold text-ink-900" : "text-xl font-bold text-ink-900"}>{sc.name}</p>
          {sc.nameBn && <p className="text-xs text-ink-600">{sc.nameBn}</p>}
          <p className="text-[11px] text-ink-600">{[sc.address, sc.phone && `Phone: ${sc.phone}`, sc.website].filter(Boolean).join(" | ")}</p>
        </div>
      </div>
      {title && <p className="mt-2 text-base font-bold text-ink-900">{title}</p>}
      {subtitle && <p className="text-xs text-ink-600">{subtitle}</p>}
    </div>
  );
}
