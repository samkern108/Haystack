import type { VideoFilterState } from "../../state/state";
import { releaseAgeUnitMinutes } from "../../utils/videohelpers";

const periods = [
  { label: "1 day", shortLabel: "1d", minutes: releaseAgeUnitMinutes.d },
  { label: "1 week", shortLabel: "1w", minutes: releaseAgeUnitMinutes.w },
  { label: "1 month", shortLabel: "1m", minutes: releaseAgeUnitMinutes.mo },
  { label: "6 months", shortLabel: "6m", minutes: 6 * releaseAgeUnitMinutes.mo },
  { label: "1 year", shortLabel: "1y", minutes: releaseAgeUnitMinutes.y },
  { label: "2 years", shortLabel: "2y", minutes: 2 * releaseAgeUnitMinutes.y },
];

interface ReleaseAgeFilterProps {
  value: VideoFilterState["releaseAge"];
  onChange: (value: VideoFilterState["releaseAge"]) => void;
}

export function ReleaseAgeFilter({ value, onChange }: ReleaseAgeFilterProps) {
  const period = periods.find(({ minutes }) => minutes === value?.minutes);
  const label = value && period ? `Release date: ${value.direction} than ${period.label}` : "Release date";

  return (
    <details
      className="release-age-filter"
      data-active={Boolean(value)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary aria-label={label} title={label}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4m10-4v4M3 10h18" />
        </svg>
        {value && period && (
          <span aria-hidden="true">{value.direction === "newer" ? "↑" : "↓"} {period.shortLabel}</span>
        )}
      </summary>
      <div className="release-age-options">
        <select
          aria-label="Release date comparison"
          value={value?.direction ?? "any"}
          onChange={(event) => {
            const direction = event.currentTarget.value;
            onChange(direction === "older" || direction === "newer"
              ? { direction, minutes: value?.minutes ?? releaseAgeUnitMinutes.d }
              : undefined);
          }}
        >
          <option value="any">Any date</option>
          <option value="older">Older than</option>
          <option value="newer">Newer than</option>
        </select>
        {value && (
          <select
            aria-label="Release age"
            value={value.minutes}
            onChange={(event) => onChange({ ...value, minutes: Number(event.currentTarget.value) })}
          >
            {periods.map(({ label, minutes }) => <option key={minutes} value={minutes}>{label}</option>)}
          </select>
        )}
      </div>
    </details>
  );
}
