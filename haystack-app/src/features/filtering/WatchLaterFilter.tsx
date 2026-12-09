import type { VideoFilterState } from "../../state/state";
import { BookmarkIcon } from "../labels/icons";

interface WatchLaterFilterProps {
  videoFilterState: VideoFilterState;
  dispatch: React.ActionDispatch<[
    action: { type: "SET_VIDEO_FILTERS"; filters: VideoFilterState }
  ]>;
}

export function WatchLaterFilter({ videoFilterState, dispatch }: WatchLaterFilterProps) {
  function toggleFilter() {
    dispatch({
      type: "SET_VIDEO_FILTERS",
      filters: { ...videoFilterState, inWatchLater: !videoFilterState.inWatchLater },
    });
  }

  return (
    <button
      type="button"
      className="watch-later-filter"
      aria-label="Watch Later"
      title="Watch Later"
      aria-pressed={Boolean(videoFilterState.inWatchLater)}
      onClick={toggleFilter}
    >
      <BookmarkIcon aria-hidden="true" />
    </button>
  );
}
