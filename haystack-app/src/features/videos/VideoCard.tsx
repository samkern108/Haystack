import { tagStyle } from "../../utils/taghelpers";
import { hasTag, sameTag } from "../../utils/taghelpers";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, type NavigateFunction } from "react-router-dom";
import LabelSelector from "../labels/LabelSelector";
import type { Creator, Video, VideoTag } from "../../state/types";
import { type CreatorState, type VideoState, type Action, type VideoFilterState } from "../../state/state";
import { useDelayedHover } from "../../utils/hoverlogic";
import { type VideoLabel } from "../labels/labels";
import { CommentIcon, getVideoLabelIcon } from "../labels/icons";
import { CommentCard } from '../comments/CommentCard';
import { TooltipTrigger } from "../ui/Tooltip";
import { AppRoutes } from "../nav/routes";
import '../creators/CreatorRow.css'
import "./VideoCard.css"
import './VideoTags.css'
import "../labels/Labels.scss"
import { VideoTags } from "./VideoTags";
import { CreatorActionsPopover } from "../creators/CreatorActionsPopover";
import { CreatorAvatar } from "../creators/CreatorAvatar";
import { TagAddControl } from "../tags/TagAddControl";
import { ThumbnailVideoCard } from "./ThumbnailVideoCard";
import { WatchStatusBadge } from "./WatchStatusBadge";

interface VideoCardProps {
  creator: Creator;
  creatorState: CreatorState;
  video: Video;
  videoState: VideoState;
  videoLabels: VideoLabel[];
  videoFilterState: VideoFilterState;
  videoFiltersPaused?: boolean;
  videoTags: VideoTag[];
  allTags: VideoTag[];
  creatorTags: VideoTag[];
  displayCreator: boolean;
  thumbnailOnly?: boolean;
  floatingPopover?: boolean;
  dispatch: React.ActionDispatch<[action: Action]>;
}

const removalDelaySeconds = 5;

export function VideoCard( props : VideoCardProps) {
  const hover = useDelayedHover(60, 0);
  const navigate = useNavigate();
  const [commentCardOpen, setCommentCardOpen] = useState(false);
  const [recommendationOpen, setRecommendationOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<{ label: VideoLabel; deadline: number } | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(removalDelaySeconds);
  const [removedByLabel, setRemovedByLabel] = useState<VideoLabel["id"] | null>(null);
  const [keepPopoverMounted, setKeepPopoverMounted] = useState(false);
  const { dispatch } = props;
  const creatorId = props.creator.ucid;
  const videoId = props.video.video_id;
  const hasX = props.videoLabels.some(({ id }) => id === "x");
  const hasWatchLater = props.videoLabels.some(({ id }) => id === "watchlater");
  const watchLaterFilterApplied = props.videoFilterState.inWatchLater && !props.videoFiltersPaused;
  const removed = (removedByLabel === "x" && hasX)
    || (removedByLabel === "watchlater" && watchLaterFilterApplied && !hasWatchLater);
  const isOpen = !removed && (hover.hovered || commentCardOpen || recommendationOpen);
  const isPopoverMounted = !removed && (isOpen || keepPopoverMounted);
  const popoverRef = useRef<HTMLDivElement>(null);

  if (isOpen && !keepPopoverMounted) setKeepPopoverMounted(true);
  if (removed && keepPopoverMounted) setKeepPopoverMounted(false);

  useEffect(() => {
    if (!pendingRemoval) return;

    const timer = window.setInterval(() => {
      const remaining = Math.ceil((pendingRemoval.deadline - Date.now()) / 1000);
      if (remaining > 0) {
        setSecondsRemaining(remaining);
        return;
      }

      window.clearInterval(timer);
      setPendingRemoval(null);
      const { label } = pendingRemoval;
      setRemovedByLabel(label.id);
      if (label.id === "x" ? !hasX : hasWatchLater) {
        dispatch({ type: "SET_VIDEO_LABEL", creatorId, videoId, videoLabel: label });
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [pendingRemoval, dispatch, creatorId, videoId, hasX, hasWatchLater]);

  function selectLabel(label: VideoLabel) {
    if (pendingRemoval?.label.id === label.id) {
      setPendingRemoval(null);
      return;
    }

    if ((label.id === "x" && !hasX) || (label.id === "watchlater" && hasWatchLater && watchLaterFilterApplied)) {
      setSecondsRemaining(removalDelaySeconds);
      setPendingRemoval({ label, deadline: Date.now() + removalDelaySeconds * 1000 });
      return;
    }

    setPendingRemoval(null);
    dispatch({ type: "SET_VIDEO_LABEL", creatorId, videoId, videoLabel: label });
  }

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    const card = popover?.parentElement;
    if (!isPopoverMounted || !popover || !card) return;

    const viewport = window.visualViewport;
    const filterBar = document.querySelector(".persistent-video-filters");
    const body = popover.querySelector(".video-popover-body");
    if (!body) return;

    if (props.floatingPopover) popover.showPopover();

    let lift = 0;
    let heightLimit: number | undefined;

    const fitPopover = () => {
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? document.documentElement.clientHeight);
      const filterBarBottom = filterBar && !filterBar.hasAttribute("inert")
        ? filterBar.getBoundingClientRect().bottom
        : filterBar?.getBoundingClientRect().top;
      const topLimit = Math.max(viewportTop, filterBarBottom ?? viewportTop) + 2;
      const bottomLimit = viewportBottom - 8;
      const cardBounds = card.getBoundingClientRect();
      if (props.floatingPopover) {
        popover.style.setProperty("--popover-anchor-top", `${cardBounds.top + card.clientTop}px`);
        popover.style.setProperty("--popover-anchor-left", `${cardBounds.left + card.clientLeft}px`);
        popover.style.setProperty("--popover-anchor-width", `${card.clientWidth}px`);
        popover.style.setProperty("--popover-anchor-height", `${card.clientHeight}px`);
      }
      const style = getComputedStyle(popover);
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const outset = parseFloat(style.getPropertyValue("--popover-outset"));
      const naturalHeight = Math.max(body.scrollHeight + padding, card.clientHeight + 2 * outset);
      const availableHeight = Math.max(padding, Math.floor(bottomLimit - topLimit));
      const nextLimit = naturalHeight > availableHeight ? availableHeight : undefined;

      if (nextLimit !== heightLimit) {
        heightLimit = nextLimit;
        if (heightLimit === undefined) popover.style.removeProperty("--popover-height-limit");
        else popover.style.setProperty("--popover-height-limit", `${heightLimit}px`);
        popover.toggleAttribute("data-viewport-constrained", heightLimit !== undefined);
      }

      const { top, height } = popover.getBoundingClientRect();
      const centeredTop = cardBounds.top + (cardBounds.height - height) / 2;
      const fittedTop = Math.max(topLimit, Math.min(centeredTop, bottomLimit - height));
      const nextLift = top + lift - fittedTop;
      if (Math.abs(nextLift - lift) >= 0.1) {
        lift = nextLift;
        popover.style.setProperty("--popover-lift", `${lift}px`);
      }
    };

    fitPopover();
    const observer = new ResizeObserver(fitPopover);
    observer.observe(popover);
    observer.observe(card);
    if (filterBar) observer.observe(filterBar);
    const contentObserver = new MutationObserver(fitPopover);
    contentObserver.observe(body, { subtree: true, childList: true });
    if (filterBar) contentObserver.observe(filterBar, { attributeFilter: ["inert"] });
    window.addEventListener("scroll", fitPopover, { capture: true, passive: true });
    window.addEventListener("resize", fitPopover);
    viewport?.addEventListener("scroll", fitPopover);
    viewport?.addEventListener("resize", fitPopover);
    return () => {
      if (popover.matches(":popover-open")) popover.hidePopover();
      observer.disconnect();
      contentObserver.disconnect();
      window.removeEventListener("scroll", fitPopover, true);
      window.removeEventListener("resize", fitPopover);
      viewport?.removeEventListener("scroll", fitPopover);
      viewport?.removeEventListener("resize", fitPopover);
      popover.style.removeProperty("--popover-lift");
      popover.style.removeProperty("--popover-height-limit");
      popover.removeAttribute("data-viewport-constrained");
    };
  }, [isPopoverMounted, props.floatingPopover]);

  const videoLabel = props.videoLabels.find((label) => label.id === props.videoState.videoLabelId) ?? props.videoLabels[0];
  const cardBackground = videoLabel
    ? `color-mix(in srgb, ${videoLabel.color} 5%, var(--color-video-card-background))`
    : "var(--color-video-card-background)";
  const backgroundColors = props.videoLabels.map((label) =>
    `color-mix(in srgb, ${label.color} 5%, var(--color-video-card-background))`
  );
  const borderColors = props.videoLabels.map((label) =>
    `color-mix(in srgb, ${label.color} 40%, var(--color-video-card-background))`
  );
  const borderGradient = borderColors.length > 1 ? `linear-gradient(135deg, ${borderColors.join(", ")})` : undefined;
  const borderColor = videoLabel ? `color-mix(in srgb, ${videoLabel.color} 40%, transparent)` : "transparent";
  const hasComment = (props.videoState.comment && props.videoState.comment?.length > 0) as boolean;

  function closeCommentCard() {
    setCommentCardOpen(false);
  }

  const tags = props.videoTags;
  const creatorTagExceptions = props.videoState.creatorTagExceptions ?? [];
  const appliedCreatorTags = props.creatorTags.filter((tag) => !hasTag(creatorTagExceptions, tag.name));

  function toggleTagFilter(tagName: string) {
    const filters = props.videoFilterState;
    const active = hasTag(filters.includeTags, tagName);
    props.dispatch({
      type: "SET_VIDEO_FILTERS",
      filters: {
        ...filters,
        includeTags: active
          ? filters.includeTags.filter((name) => !sameTag(name, tagName))
          : [...filters.includeTags, tagName],
        excludeTags: active ? filters.excludeTags : filters.excludeTags.filter((name) => !sameTag(name, tagName)),
      },
    });
  }

  function toggleCreatorTagException(tagName: string) {
    props.dispatch({
      type: "TOGGLE_CREATOR_TAG_EXCEPTION",
      creatorId: props.creator.ucid,
      videoId: props.video.video_id,
      tagName,
    });
  }

  function renderCreatorRow(props: VideoCardProps, withActions = false) {
    const link = (
      <Link
        className="video-creator"
        to={AppRoutes.creator(props.creator.ucid)}
      >
          <CreatorAvatar url={props.creator.avatar.url} name="" creatorState={props.creatorState} />
          <p>{props.creator.name}</p>
      </Link>
    );
    return withActions ? (
      <CreatorActionsPopover
        creatorId={props.creator.ucid}
        creatorName={props.creator.name}
        creatorState={props.creatorState}
        dispatch={props.dispatch}
        onRecommendationOpenChange={setRecommendationOpen}
      >
        {link}
      </CreatorActionsPopover>
    ) : link;
  }

  function renderVideoLabels(videoLabels: VideoLabel[], hasComment: boolean) {
    return (
      <div className="video-labels-display">
          {videoLabels.map((label) => (
            <div key={label.id} className="label-button" title={label.label}
              aria-label={label.label} style={{ backgroundColor: label.color }}>
              {getVideoLabelIcon(label.id)}
            </div>
          ))}
          { hasComment && <div className="comment-button">{ <CommentIcon/> }</div>}
      </div>
    );
  }

  function renderRemovalCountdown() {
    return pendingRemoval && (
      <button type="button" className="video-removal-countdown" onClick={() => setPendingRemoval(null)}>
        Hide in {secondsRemaining}s · Undo
      </button>
    );
  }

  function renderVideoCardPopover(props: VideoCardProps, navigate: NavigateFunction) {
    const commentButtonLabel = commentCardOpen ? "Close comment editor" : hasComment ? "Edit comment" : "Leave a comment";
    const releaseDate = props.video.release_date?.trim();
    return(
      <div
        ref={popoverRef}
        className="video-card-popover"
        popover={props.floatingPopover ? "manual" : undefined}
        data-closing={!isOpen ? "" : undefined}
        inert={!isOpen}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === "popover-out" && !isOpen) {
            setKeepPopoverMounted(false);
          }
        }}
        style={videoLabel ? {
          "--popover-dither-color": videoLabel.color,
          "--popover-label-border": borderGradient ?? `linear-gradient(${borderColors[0]}, ${borderColors[0]})`,
        } as CSSProperties : undefined}
      >

        <div className="video-popover-controls">
          <LabelSelector
            creator={props.creator}
            video={props.video}
            videoState={props.videoState}
            videoLabels={pendingRemoval?.label.id === "x" && !hasX ? [...props.videoLabels, pendingRemoval.label] : props.videoLabels}
            dispatch={props.dispatch}
            onSelect={selectLabel}
            layout="inline"
          />
          <button
            type="button"
            className="comment-button"
            aria-label={commentButtonLabel}
            aria-expanded={commentCardOpen}
            onClick={() => setCommentCardOpen(!commentCardOpen)}
          >
            <TooltipTrigger text={commentButtonLabel}><CommentIcon aria-hidden="true" /></TooltipTrigger>
          </button>
          {renderRemovalCountdown()}
        </div>

        <div className="video-popover-body">
          <div className="thumbnail-container" onClick={() => navigate(`/v/${props.video.video_id}/c/${props.creator.ucid}`)} >
            <img className="thumbnail"
              src={props.video.thumbnail_url}
              loading="lazy"/>

            <WatchStatusBadge videoState={props.videoState} />
            {releaseDate && <span className="video-release-date" title={releaseDate}>{releaseDate}</span>}
            <span className="video-duration"> {props.video.timecode} </span>
          </div>

          {commentCardOpen ? (
            <CommentCard
              creatorId={props.creator.ucid}
              video={props.video}
              dispatch={props.dispatch}
              onClose={closeCommentCard}
              comment={props.videoState.comment}
            />
          ) : (
            <>
              <div className="video-card-title-row">
                <p className="video-title clamped">{props.video.title}</p>
              </div>
              {props.displayCreator ? renderCreatorRow(props, true) : <></>}

              <VideoTags videoId={props.video.video_id} tags={tags} allTags={props.allTags} activeFilterTags={props.videoFilterState.includeTags} onToggleTagFilter={toggleTagFilter} dispatch={props.dispatch}/>
              <div className="video-card-creator-tags" role="group" aria-label="Creator tags">
                <div className="video-tags">
                  {appliedCreatorTags.map((tag) => (
                    <span key={tag.name} className="video-tag creator-tag-chip" style={tagStyle(tag)}>
                      <button
                        type="button"
                        className="video-tag-filter"
                        aria-pressed={hasTag(props.videoFilterState.includeTags, tag.name)}
                        title={`${hasTag(props.videoFilterState.includeTags, tag.name) ? "Remove" : "Apply"} ${tag.name} filter`}
                        onClick={() => toggleTagFilter(tag.name)}
                      >
                        {tag.emoji && `${tag.emoji} `}{tag.name}
                      </button>
                      <button
                        type="button"
                        className="creator-tag-exclude"
                        aria-label={`Exclude creator tag ${tag.name} from this video`}
                        title="Exclude creator tag from this video"
                        onClick={() => toggleCreatorTagException(tag.name)}
                      >×</button>
                    </span>
                  ))}
                  <TagAddControl
                    assignedTags={props.creatorTags.map(({ name }) => name)}
                    allTags={props.allTags}
                    addLabel="Add a creator tag"
                    inputLabel="New creator tag name"
                    onAdd={(tagName) => props.dispatch({ type: "ADD_CREATOR_TAG", creatorId: props.creator.ucid, tagName })}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (removed) return null;

  return (
    <div
      className={props.thumbnailOnly ? "video-card thumbnail-video-card-shell" : "video-card"}
      style={props.thumbnailOnly ? undefined : {
        "--video-comment-color": videoLabel?.color,
        "--video-card-fill": borderGradient
          ? `linear-gradient(135deg, ${backgroundColors.join(", ")}) padding-box, ${borderGradient} border-box`
          : cardBackground,
        "--video-card-border-color": borderGradient ? "transparent" : borderColor,
      } as CSSProperties}
      onPointerEnter={(event) => {
        if (event.target instanceof Element && event.target.closest(".video-removal-countdown")) return;
        hover.onPointerEnter(event);
      }}
      onPointerLeave={hover.onPointerLeave}
    >
      <div className="video-card-base" inert={isOpen}>
        {props.thumbnailOnly ? (
          <ThumbnailVideoCard creator={props.creator} video={props.video} videoState={props.videoState} creatorState={props.creatorState} />
        ) : (
          <>
            <div className="thumbnail-container">
              <img className="thumbnail" src={props.video.thumbnail_url} loading="lazy" />
              <WatchStatusBadge videoState={props.videoState} />
              <span className="video-duration"> {props.video.timecode} </span>
            </div>

            <div className="video-card-title-row">
              <p className="video-title clamped">{props.video.title}</p>
            </div>
            {props.displayCreator && renderCreatorRow(props)}
          </>
        )}
        {!props.thumbnailOnly && (props.videoLabels.length > 0 || hasComment) && renderVideoLabels(props.videoLabels, hasComment)}
        {!isOpen && renderRemovalCountdown()}
      </div>
      {isPopoverMounted && renderVideoCardPopover(props, navigate)}

    </div>
  );
}
