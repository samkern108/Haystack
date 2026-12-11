import { SYSTEM_VIDEO_LABELS, type VideoLabel } from "./labels";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { Action, VideoState } from "../../state/state";
import type { Creator, Video } from "../../state/types";
import { getVideoLabelIcon } from "./icons";
import { TooltipTrigger } from "../ui/Tooltip";
import "../videos/VideoCard.css";

interface LabelSelectorProps {
  creator: Creator;
  video: Video;
  videoState: VideoState;
  videoLabels: VideoLabel[];
  layout: "horizontal" | "vertical" | "inline";
  dispatch: React.ActionDispatch<[action: Action]>;
  onSelect?: (label: VideoLabel) => void;
}

export default function LabelSelector(props: LabelSelectorProps) {
  const frontLabel = props.videoLabels.find((label) => label.id === props.videoState.videoLabelId) ?? props.videoLabels[0];

  const [open, setOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hoverOrigin = useRef<{ x: number; y: number } | null>(null);
  const optionsId = useId();

  useEffect(() => {
    if (!open) return;

    if (document.activeElement === triggerRef.current) {
      selectorRef.current?.querySelector<HTMLButtonElement>(".inline-label-option")?.focus({ preventScroll: true });
    }

    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !selectorRef.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open]);

  function closeInlineSelector() {
    triggerRef.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  function handleVideoLabelClick(videoLabel: VideoLabel) {
    if (props.onSelect) {
      props.onSelect(videoLabel);
      return;
    }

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

  if (props.layout === "inline") {
    return (
      <div
        className="inline-label-selector"
        ref={selectorRef}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          if (!open) hoverOrigin.current = { x: event.clientX, y: event.clientY };
          setOpen(true);
        }}
        onPointerMove={(event) => {
          const origin = hoverOrigin.current;
          if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 6) {
            hoverOrigin.current = null;
          }
        }}
        onPointerLeave={(event) => {
          hoverOrigin.current = null;
          if (event.pointerType !== "touch") setOpen(false);
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(event) => {
          if (open && event.key === "Escape") {
            event.stopPropagation();
            closeInlineSelector();
          }
        }}
      >
        <button
          ref={triggerRef}
          type="button"
          className="label-button inline-label-button inline-label-trigger"
          style={frontLabel ? { "--inline-label-color": frontLabel.color } as CSSProperties : undefined}
          aria-label={frontLabel ? `Video labels, current label: ${frontLabel.label}` : "Video labels"}
          aria-expanded={open}
          aria-controls={open ? optionsId : undefined}
          tabIndex={open ? -1 : undefined}
          onClick={() => {
            hoverOrigin.current = null;
            setOpen(true);
          }}
        >
          {frontLabel ? getVideoLabelIcon(frontLabel.id) : (
            <svg className="inline-label-ellipsis" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <circle cx="4" cy="9" r="1.5" />
              <circle cx="9" cy="9" r="1.5" />
              <circle cx="14" cy="9" r="1.5" />
            </svg>
          )}
        </button>
        {open && (
          <div className="inline-label-options" id={optionsId} role="group" aria-label="Video labels">
            {SYSTEM_VIDEO_LABELS.map((label) => (
              <button
                key={label.id}
                type="button"
                className="label-button inline-label-button inline-label-option"
                style={{ "--inline-label-color": label.color } as CSSProperties}
                aria-label={label.label}
                aria-pressed={props.videoLabels.some(({ id }) => id === label.id)}
                title={label.description}
                onClick={(event) => {
                  // Hover expansion can put Watch Later under the pointer without any movement.
                  if (label.id === "watchlater" && event.detail > 0 && hoverOrigin.current
                    && props.videoLabels.some(({ id }) => id === label.id)) return;
                  handleVideoLabelClick(label);
                }}
              >
                {getVideoLabelIcon(label.id)}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`label-tabs ${props.layout}`}>
      {SYSTEM_VIDEO_LABELS.map((videoLabel) => renderLabel(videoLabel))}
    </div>
  );
}
