import { useState, type ReactNode } from "react";
import type { Action, CreatorState } from "../../state/state";
import { useDelayedHover } from "../../utils/hoverlogic";
import { CreatorActions } from "./CreatorActions";
import "./CreatorRow.css";

interface CreatorActionsPopoverProps {
  children: ReactNode;
  creatorId: string;
  creatorName: string;
  creatorState: CreatorState;
  dispatch: React.ActionDispatch<[action: Action]>;
  onRecommendationOpenChange?: (open: boolean) => void;
}

export function CreatorActionsPopover({
  children, creatorId, creatorName, creatorState, dispatch, onRecommendationOpenChange,
}: CreatorActionsPopoverProps) {
  const hover = useDelayedHover(150);
  const [focused, setFocused] = useState(false);
  const [recommendationOpen, setRecommendationOpen] = useState(false);

  return (
    <div
      className="creator-actions-trigger"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div
        className="creator-actions-anchor"
        onPointerEnter={hover.onPointerEnter}
        onPointerLeave={hover.onPointerLeave}
      >
        {children}
      </div>
      {(hover.hovered || focused || recommendationOpen) && (
        <div
          className="creator-actions-popover"
          role="group"
          aria-label={`Actions for ${creatorName}`}
          onPointerEnter={hover.onPointerEnter}
          onPointerLeave={hover.onPointerLeave}
        >
          <CreatorActions
            creatorId={creatorId}
            creatorName={creatorName}
            creatorState={creatorState}
            dispatch={dispatch}
            onRecommendationOpenChange={(open) => {
              setRecommendationOpen(open);
              onRecommendationOpenChange?.(open);
            }}
          />
        </div>
      )}
    </div>
  );
}
