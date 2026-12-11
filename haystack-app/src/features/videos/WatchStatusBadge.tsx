import type { VideoState } from "../../state/state";
import { getWatchStatus } from "../../utils/videohelpers";
import "./WatchStatusBadge.css";

export function WatchStatusBadge({ videoState }: { videoState: VideoState | undefined }) {
  const status = getWatchStatus(videoState);
  if (status === "no") return null;

  return (
    <svg
      className="watch-status-badge"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={status === "yes" ? "Completed" : "Partially watched"}
    >
      {status === "yes" ? (
        <path d="m7 12 3.5 3.5L17 9" />
      ) : (
        <>
          <path d="M5 12s2.5-4.5 7-4.5 7 4.5 7 4.5-2.5 4.5-7 4.5S5 12 5 12Z" />
          <circle cx="12" cy="12" r="1.8" />
        </>
      )}
    </svg>
  );
}
