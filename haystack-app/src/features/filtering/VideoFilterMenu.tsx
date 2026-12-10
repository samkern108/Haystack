import { describeTagFilters } from "../../utils/tagfilterlogic";
import { useId, useState, type CSSProperties } from "react";

import "./VideoFilterMenu.scss";
import { WatchLaterFilter } from "./WatchLaterFilter";
import { ReleaseAgeFilter } from "./ReleaseAgeFilter";
import { FollowIcon } from "../labels/icons";
import { TooltipTrigger } from "../ui/Tooltip";
import { TimeFilterSelector } from "./TimeFilterSelector";
import { matchesFilterPreset, type Action, type FilterPreset, type CreatorState, type VideoFilterState, type VideoTagState } from "../../state/state";
import { TagFilterSelector } from "./TagFilterSelector";
import { getContrastTextColor } from "../../utils/taghelpers";

const presetFallbackColors = ["#8bbde0", "#e8a5b4", "#b5c98b", "#eac278", "#bba5dc"];

export type CreatorFilter = "followed" | "unfollowed" | "all";
export type WatchedFilter = "yes" | "partial" | "no" | "all";

const infinityIconPath = "M12 12c-2-2.5-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1.5 5.5-4s3.5-4 5.5-4a4 4 0 0 1 0 8c-2 0-3.5-1.5-5.5-4Z";

const creatorFilterOptions = [
  { value: "all", label: "All Creators" },
  { value: "followed", label: "Followed Creators" },
  { value: "unfollowed", label: "Unfollowed Creators" },
] as const;

const watchFilterOptions = [
  { value: "all", label: "All Videos", iconPath: infinityIconPath },
  { value: "yes", label: "Watched", iconPath: "m5 12 4 4L19 6" },
  { value: "partial", label: "Partially Watched", iconPath: "M9 2h6m-3 0v3m5.5 2.5L19 6M12 9v4l2 2m6-2a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" },
  { value: "no", label: "Unwatched", iconPath: "m6 6 12 12M18 6 6 18" },
] as const;

interface VideoFilterMenuProps {
  hiddenForVideoPage?: boolean;
  showFilterPresets?: boolean;
  videoFilterState: VideoFilterState;
  videoFiltersPaused: boolean;
  videoTagState: VideoTagState;
  creatorStates: Record<string, CreatorState>;
  filterPresets: FilterPreset[];
  activeFilterPresetId?: string;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function VideoFilterMenu(props: VideoFilterMenuProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetColor, setPresetColor] = useState("#8bbde0");

  const matchesExistingPreset = props.filterPresets.some((preset) => matchesFilterPreset(props.videoFilterState, preset.filters));
  const creatorFilterIndex = creatorFilterOptions.findIndex(({ value }) => value === props.videoFilterState.creator);
  const creatorFilter = creatorFilterOptions[creatorFilterIndex] ?? creatorFilterOptions[0];
  const nextCreatorFilter = creatorFilterOptions[(creatorFilterIndex + 1) % creatorFilterOptions.length];
  const watchFilterIndex = watchFilterOptions.findIndex(({ value }) => value === props.videoFilterState.watched);
  const watchFilter = watchFilterOptions[watchFilterIndex] ?? watchFilterOptions[0];
  const nextWatchFilter = watchFilterOptions[(watchFilterIndex + 1) % watchFilterOptions.length];

  function updateFilters(update: Partial<VideoFilterState>) {
    props.dispatch({
      type: "SET_VIDEO_FILTERS",
      filters: {
        ...props.videoFilterState,
        ...update,
      },
    });
  }

  return (
    <section className="persistent-video-filters" aria-label="Video filters" data-paused={props.videoFiltersPaused} inert={props.hiddenForVideoPage}>
        <div className="video-filter-menu persistent-filter-menu">
          <button
            type="button"
            className="video-filters-eye"
            aria-label="Apply video filters"
            aria-pressed={!props.videoFiltersPaused}
            title={props.videoFiltersPaused ? "Reactivate filters" : "Deactivate filters"}
            onClick={() => props.dispatch({ type: "TOGGLE_VIDEO_FILTERS_PAUSED" })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {props.videoFiltersPaused ? (
                <path d="M2 10c5 7 15 7 20 0M6 14l-2 3m8-1v4m6-6 2 3" />
              ) : (
                <>
                  <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="2.5" />
                </>
              )}
            </svg>
          </button>
          <div className="video-filter-row inline icon-filter-row">
            <TooltipTrigger text={creatorFilter.label}>
              <button
                type="button"
                className="icon-filter-toggle"
                aria-label={`Creator filter: ${creatorFilter.label}`}
                onClick={() => updateFilters({ creator: nextCreatorFilter.value })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="7" r="3.5" />
                  <path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
                </svg>
                {creatorFilter.value === "followed" ? (
                  <FollowIcon aria-hidden="true" />
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {creatorFilter.value === "unfollowed"
                      ? <circle cx="12" cy="12" r="5" />
                      : <path d={infinityIconPath} />}
                  </svg>
                )}
              </button>
            </TooltipTrigger>
          </div>

          <div className="video-filter-row inline icon-filter-row">
            <TooltipTrigger text={watchFilter.value === "all" ? watchFilter.label : `${watchFilter.label} videos`}>
              <button
                type="button"
                className="icon-filter-toggle"
                aria-label={`Watch status: ${watchFilter.label}`}
                onClick={() => updateFilters({ watched: nextWatchFilter.value })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="7" width="18" height="13" rx="2" />
                  <path d="m8 3 4 4 4-4" />
                </svg>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={watchFilter.iconPath} />
                </svg>
              </button>
            </TooltipTrigger>
          </div>

          <ReleaseAgeFilter
            value={props.videoFilterState.releaseAge}
            onChange={(releaseAge) => updateFilters({ releaseAge })}
          />
          <WatchLaterFilter videoFilterState={props.videoFilterState} dispatch={props.dispatch} />

          <div className="video-filter-row" role="group" aria-label="Video duration">
            <TimeFilterSelector
              minTime={props.videoFilterState.minTime}
              maxTime={props.videoFilterState.maxTime}
              onMinTimeChange={(minTime) => updateFilters({ minTime })}
              onMaxTimeChange={(maxTime) => updateFilters({ maxTime })}
            />
          </div>

          <div className="video-filter-row tag-filter-row">
            <span className="video-filter-label tag-filter-icon" role="img" aria-label="Included Tags" title="Included Tags">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3h8l10 10-8 8L3 11Z" />
                <circle cx="7.5" cy="7.5" r="1" />
              </svg>
            </span>
            <TagFilterSelector
              onTagsChanged={(tags: string[]) =>
                updateFilters({ includeTags: tags })
              }
              operators={props.videoFilterState.includeTagOperators}
              operatorOrder={props.videoFilterState.includeTagOrder}
              onOperatorsChanged={(includeTagOperators, includeTagOrder) => updateFilters({ includeTagOperators, includeTagOrder })}
              selectedTagNames={props.videoFilterState.includeTags}
              tagsState={props.videoTagState}
              creatorStates={props.creatorStates}
            />          
          </div>

          <div className="video-filter-row tag-filter-row">
            <span className="video-filter-label tag-filter-icon" role="img" aria-label="Excluded Tags" title="Excluded Tags">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3h8l10 10-8 8L3 11Z" />
                <circle cx="7.5" cy="7.5" r="1" />
                <path d="m3 21 18-18" strokeWidth="2.5" />
              </svg>
            </span>
            <TagFilterSelector
              onTagsChanged={(tags: string[]) => updateFilters({ excludeTags: tags })}
              selectedTagNames={props.videoFilterState.excludeTags} 
              tagsState={props.videoTagState}
              creatorStates={props.creatorStates} />
          </div>
        </div>
        {props.showFilterPresets !== false && (
          <div className="filter-presets" role="group" aria-label="Saved filters">
            {props.filterPresets.map((preset, index) => {
              const fallback = presetFallbackColors[index % presetFallbackColors.length];
              const color = preset.color ?? fallback;
              const textColor = getContrastTextColor(color);
              const active = props.activeFilterPresetId === preset.id;

              return (
                <div
                  key={preset.id}
                  className="filter-tab"
                  style={{
                    "--saved-preset-color": textColor ? color : fallback,
                    "--preset-text-color": textColor ?? getContrastTextColor(fallback),
                  } as CSSProperties}
                >
                  <button
                    type="button"
                    className="filter-preset"
                    title={preset.name}
                    aria-pressed={active}
                    onClick={() => props.dispatch({ type: "TOGGLE_FILTER_PRESET", id: preset.id })}
                  >
                    {preset.emoji && <span aria-hidden="true">{preset.emoji} </span>}{preset.name}
                  </button>
                  {active && (
                    <>
                      {!matchesFilterPreset(props.videoFilterState, preset.filters) && (
                        <OverwriteFilterButton key={JSON.stringify(props.videoFilterState)} name={preset.name}
                          onSave={() => props.dispatch({ type: "OVERWRITE_FILTER_PRESET", id: preset.id })} />
                      )}
                      <DeleteFilterButton name={preset.name} onDelete={() => props.dispatch({ type: "DELETE_FILTER_PRESET", id: preset.id })} />
                    </>
                  )}
                </div>
              );
            })}
            {!matchesExistingPreset && (isSaving ? (
              <form className="filter-tab-editor" aria-label="Save filter preset" onSubmit={(event) => {
                event.preventDefault();
                if (!presetName.trim()) return;
                props.dispatch({ type: "SAVE_FILTER_PRESET", id: crypto.randomUUID(), name: presetName, color: presetColor });
                setPresetName("");
                setIsSaving(false);
              }}>
                <input
                  autoFocus
                  aria-label="Filter preset name"
                  placeholder="Filter name"
                  value={presetName}
                  onChange={(event) => setPresetName(event.target.value)}
                  required
                />
                <input type="color" className="filter-tab-color" aria-label="Filter tab color" title="Tab color" value={presetColor} onChange={(event) => setPresetColor(event.target.value)} />
                <button type="submit" className="filter-save-icon" aria-label="Save filter" title="Save filter" disabled={!presetName.trim()}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 3h13l4 4v14H3V3Z" />
                    <path d="M7 3v6h9V3M7 21v-8h10v8M13 4v3" />
                  </svg>
                </button>
                <button type="button" className="filter-save-icon" aria-label="Cancel saving filter" title="Cancel" onClick={() => { setIsSaving(false); setPresetName(""); }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="filter-tab-add"
                aria-label="New filter preset"
                title="New filter preset"
                onClick={() => setIsSaving(true)}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            ))}
          </div>
        )}
    </section>
  );
}

function DeleteFilterButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <button type="button" className={`filter-tab-delete${confirming ? " confirming" : ""}`}
      aria-label={confirming ? `Confirm deletion of ${name}` : `Delete saved filter ${name}`}
      title={confirming ? "Click again to delete saved filter" : "Delete saved filter"}
      onBlur={() => setConfirming(false)}
      onKeyDown={(event) => { if (event.key === "Escape") setConfirming(false); }}
      onClick={() => { if (confirming) onDelete(); else setConfirming(true); }}>
      ×
    </button>
  );
}

function OverwriteFilterButton({ name, onSave }: { name: string; onSave: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <button type="button" className={`filter-tab-overwrite${confirming ? " confirming" : ""}`}
      aria-label={confirming ? `Confirm overwrite of ${name}` : `Overwrite saved filter ${name}`}
      title={confirming ? "Click again to overwrite saved filter" : "Unsaved changes — click to save"}
      onBlur={() => setConfirming(false)}
      onKeyDown={(event) => { if (event.key === "Escape") setConfirming(false); }}
      onClick={() => {
        if (confirming) { onSave(); setConfirming(false); }
        else setConfirming(true);
      }}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 3h13l4 4v14H3V3Z" />
        <path d="M7 3v6h9V3M7 21v-8h10v8M13 4v3" />
      </svg>
    </button>
  );
}

function TagFilterExplanation({ text }: { text: string }) {
  const id = useId();
  return (
    <div className="tag-filter-help">
      <button type="button" aria-label="Explain tag filters" aria-describedby={id}>?</button>
      <div id={id} role="tooltip" className="tag-filter-help-text">{text}</div>
    </div>
  );
}
