import { useNavigate } from "react-router-dom";
import type { Action, CreatorState } from "../../state/state";
import { AppRoutes } from "../nav/routes";
import "./CreatorRow.css";

interface CreatorActionsProps {
  creatorId: string;
  creatorState: CreatorState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function CreatorActions({ creatorId, creatorState, dispatch }: CreatorActionsProps) {
  const navigate = useNavigate();

  function toggleCreatorFlag(field: "followed" | "favorite" | "doNotShow") {
    dispatch({ type: "TOGGLE_CREATOR_FLAG", creatorId, field });
  }

  return (
    <div className="creator-actions">
      <button
        type="button"
        className="creator-action-button follow"
        aria-label="Follow"
        aria-pressed={creatorState.followed ?? false}
        title={creatorState.followed ? "Unfollow this creator" : "Follow this creator"}
        onClick={() => toggleCreatorFlag("followed")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <button
        type="button"
        className="creator-action-button recommend"
        aria-label="Recommend"
        aria-pressed={creatorState.favorite ?? false}
        title={creatorState.favorite ? "Remove your recommendation" : "Recommend this creator"}
        onClick={() => toggleCreatorFlag("favorite")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3 2.75 5.58 6.16.89-4.46 4.35 1.05 6.14-5.5-2.9-5.5 2.9 1.05-6.14-4.46-4.35 6.16-.89Z" fill="currentColor" strokeWidth="1.4" />
        </svg>
      </button>

      <button
        type="button"
        className="creator-action-button explore"
        aria-label="Explore"
        title="Explore this creator"
        onClick={() => navigate(AppRoutes.creator(creatorId))}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="5.75" />
          <path d="m15 15 4.5 4.5" />
        </svg>
      </button>

      <button
        type="button"
        className="creator-action-button donotshow"
        aria-label="Don't Show"
        aria-pressed={creatorState.doNotShow ?? false}
        title={creatorState.doNotShow ? "Show this creator again" : "Don't show this creator"}
        onClick={() => toggleCreatorFlag("doNotShow")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6.5 6.5 11 11m0-11-11 11" />
        </svg>
      </button>
    </div>
  );
}
