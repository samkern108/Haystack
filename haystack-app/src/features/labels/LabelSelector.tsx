import { SYSTEM_VIDEO_LABELS, type VideoLabel } from "./labels";
import type { CSSProperties } from "react";
import type { Action, VideoState } from "../../state/state";
import type { Creator, Video } from "../../state/types";
import { getVideoLabelIcon } from "./icons";
import { TooltipTrigger } from "../ui/Tooltip";
import "../videos/VideoCard.css";
import "../ui/Tooltip.css"

interface LabelSelectorProps {
  creator: Creator;
  video: Video;
  videoState: VideoState;
  videoLabels: VideoLabel[];
  layout: "horizontal" | "vertical" | "binder";
  dispatch: React.ActionDispatch<[action: Action]>;
}

export default function LabelSelector(props: LabelSelectorProps) {
  const frontLabel = props.videoLabels.find((label) => label.id === props.videoState.videoLabelId) ?? props.videoLabels[0];

  function handleVideoLabelClick(videoLabel: VideoLabel) {
    props.dispatch({
      type: "SET_VIDEO_LABEL",
      creatorId: props.creator.ucid,
      videoId: props.video.video_id,
      videoLabel: videoLabel,
    });
  }

  function renderLabel(videoLabel: VideoLabel) {
    return (
      <button
        key={videoLabel.id}
        type="button"
        className={`label-selector-button ${videoLabel.id} ${
          props.videoLabels.some((label) => label.id === videoLabel.id) ? "active" : ""
        }`}
        style={props.layout === "binder" ? { "--binder-color": videoLabel.color } as CSSProperties : undefined}
        data-front={props.layout === "binder" && videoLabel.id === frontLabel?.id ? true : undefined}
        aria-label={videoLabel.label}
        aria-pressed={props.videoLabels.some((label) => label.id === videoLabel.id)}
        onClick={() => handleVideoLabelClick(videoLabel)}
      >
        <TooltipTrigger text={videoLabel.description}>
          { getVideoLabelIcon(videoLabel.id, "label-icon") }
        </TooltipTrigger>
      </button>
    )
  }

  return (
    <div className={`label-tabs ${props.layout}`}>
      {SYSTEM_VIDEO_LABELS.map((videoLabel) => renderLabel(videoLabel))}
    </div>
  );
}
