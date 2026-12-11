import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Action, CreatorState } from "../../state/state";
import { AppRoutes } from "../nav/routes";
import { FollowIcon } from "../labels/icons";
import "./CreatorRow.css";

interface CreatorActionsProps {
  creatorId: string;
  creatorName: string;
  creatorState: CreatorState;
  dispatch: React.ActionDispatch<[action: Action]>;
  onRecommendationOpenChange?: (open: boolean) => void;
}

export function CreatorActions({ creatorId, creatorName, creatorState, dispatch, onRecommendationOpenChange }: CreatorActionsProps) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [comment, setComment] = useState("");

  function toggleCreatorFlag(field: "followed" | "doNotShow") {
    dispatch({ type: "TOGGLE_CREATOR_FLAG", creatorId, field });
  }

  function openRecommendation() {
    setComment(creatorState.recommendationComment ?? "");
    dialogRef.current?.showModal();
    onRecommendationOpenChange?.(true);
  }

  function saveRecommendation(comment: string | null) {
    dispatch({ type: "SET_CREATOR_RECOMMENDATION", creatorId, comment });
    dialogRef.current?.close();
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
        <FollowIcon aria-hidden="true" />
      </button>

      <button
        type="button"
        className="creator-action-button recommend"
        aria-label={creatorState.favorite ? "Edit recommendation" : "Recommend"}
        aria-pressed={creatorState.favorite ?? false}
        aria-haspopup="dialog"
        title={creatorState.favorite ? "Edit your recommendation" : "Recommend this creator"}
        onClick={openRecommendation}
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
        onClick={() => navigate(AppRoutes.creatorExplore(creatorId))}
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

      {creatorState.favorite && creatorState.recommendationComment && (
        <p className="creator-recommendation-comment">{creatorState.recommendationComment}</p>
      )}

      <dialog
        ref={dialogRef}
        className="creator-recommendation-dialog"
        aria-labelledby={headingId}
        onClose={() => onRecommendationOpenChange?.(false)}
      >
        <form onSubmit={(event) => {
          event.preventDefault();
          saveRecommendation(comment);
        }}>
          <h2 id={headingId}>{creatorState.favorite ? "Edit recommendation" : "Recommend creator"}</h2>
          <p>{creatorName}</p>
          <label>
            Comment (optional, you can always add one later)
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} />
          </label>
          <div className="creator-recommendation-buttons">
            {creatorState.favorite && (
              <button type="button" onClick={() => saveRecommendation(null)}>Remove recommendation</button>
            )}
            <button type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
            <button type="submit">{creatorState.favorite ? "Save" : "Recommend"}</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
