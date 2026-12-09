import { tagStyle } from "../../utils/taghelpers";
import { hasTag, sameTag } from "../../utils/taghelpers";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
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

interface VideoCardProps {
  creator: Creator;
  creatorState: CreatorState;
  video: Video;
  videoState: VideoState;
  videoLabels: VideoLabel[];
  videoFilterState: VideoFilterState;
  videoTags: VideoTag[];
  allTags: VideoTag[];
  creatorTags: VideoTag[];
  displayCreator: boolean;
  thumbnailOnly?: boolean;
  floatingPopover?: boolean;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function VideoCard( props : VideoCardProps) {
  const hover = useDelayedHover(60, 0);
  const navigate = useNavigate();
  const [commentCardOpen, setCommentCardOpen] = useState(false);
  const [recommendationOpen, setRecommendationOpen] = useState(false);
  const isOpen = hover.hovered || commentCardOpen || recommendationOpen;
  const popoverRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    const card = popover?.parentElement;
    if (!isOpen || !popover || !card) return;

    const viewport = window.visualViewport;
    const filterBar = document.querySelector(".persistent-video-filters");
    const controls = popover.querySelector(".video-popover-controls");
    const body = popover.querySelector(".video-popover-body");
    if (!controls || !body) return;

    if (props.floatingPopover) popover.showPopover();

    let lift = 0;
    let heightLimit: number | undefined;

    const fitPopover = () => {
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? document.documentElement.clientHeight);
      const topLimit = Math.max(viewportTop, filterBar?.getBoundingClientRect().bottom ?? viewportTop) + 2;
      const bottomLimit = viewportBottom - 8;
      if (props.floatingPopover) {
        const { top, left } = card.getBoundingClientRect();
        popover.style.setProperty("--popover-anchor-top", `${top + card.clientTop}px`);
        popover.style.setProperty("--popover-anchor-left", `${left + card.clientLeft}px`);
        popover.style.setProperty("--popover-anchor-width", `${card.clientWidth}px`);
        popover.style.setProperty("--popover-anchor-height", `${card.clientHeight}px`);
      }
      const { top } = popover.getBoundingClientRect();
      const leadingTab = controls.querySelector('[data-front="true"]')
        ?? controls.querySelector(".label-selector-button:hover")
        ?? controls.querySelector(".label-selector-button");
      const leadingTabTop = leadingTab
        ? leadingTab.getBoundingClientRect().top + parseFloat(getComputedStyle(leadingTab).getPropertyValue("--binder-tab-top"))
        : top;
      const tabOverhang = Math.max(0, top - leadingTabTop);
      const style = getComputedStyle(popover);
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const outset = parseFloat(style.getPropertyValue("--popover-outset"));
      const naturalHeight = Math.max(body.scrollHeight + padding, card.clientHeight + 2 * outset);
      const availableHeight = Math.max(padding, Math.floor(bottomLimit - topLimit - tabOverhang));
      const nextLimit = naturalHeight > availableHeight ? availableHeight : undefined;

      if (nextLimit !== heightLimit) {
        heightLimit = nextLimit;
        if (heightLimit === undefined) popover.style.removeProperty("--popover-height-limit");
        else popover.style.setProperty("--popover-height-limit", `${heightLimit}px`);
        popover.toggleAttribute("data-viewport-constrained", heightLimit !== undefined);
      }

      const naturalTop = top + lift;
      const fittedHeight = nextLimit ?? naturalHeight;
      const fittedTop = Math.max(topLimit + tabOverhang, Math.min(naturalTop, bottomLimit - fittedHeight));
      const nextLift = naturalTop - fittedTop;
      if (Math.abs(nextLift - lift) >= 0.1) {
        lift = nextLift;
        popover.style.setProperty("--popover-lift", `${lift}px`);
      }
    };

    fitPopover();
    const observer = new ResizeObserver(fitPopover);
    observer.observe(popover);
    if (props.floatingPopover) observer.observe(card);
    if (filterBar) observer.observe(filterBar);
    const contentObserver = new MutationObserver(fitPopover);
    contentObserver.observe(controls, { subtree: true, attributeFilter: ["aria-pressed", "data-front"] });
    contentObserver.observe(body, { subtree: true, childList: true });
    controls.addEventListener("pointerover", fitPopover);
    controls.addEventListener("pointerout", fitPopover);
    window.addEventListener("scroll", fitPopover, { capture: true, passive: true });
    window.addEventListener("resize", fitPopover);
    viewport?.addEventListener("scroll", fitPopover);
    viewport?.addEventListener("resize", fitPopover);
    return () => {
      if (popover.matches(":popover-open")) popover.hidePopover();
      observer.disconnect();
      contentObserver.disconnect();
      controls.removeEventListener("pointerover", fitPopover);
      controls.removeEventListener("pointerout", fitPopover);
      window.removeEventListener("scroll", fitPopover, true);
      window.removeEventListener("resize", fitPopover);
      viewport?.removeEventListener("scroll", fitPopover);
      viewport?.removeEventListener("resize", fitPopover);
      popover.style.removeProperty("--popover-lift");
      popover.style.removeProperty("--popover-height-limit");
      popover.removeAttribute("data-viewport-constrained");
    };
  }, [isOpen, props.floatingPopover]);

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

  function openCommentCard() {
    setCommentCardOpen(true);
  }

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
          <CreatorAvatar url={props.creator.avatar.url} name="" />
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

  function renderVideoCardPopover(props: VideoCardProps, navigate: NavigateFunction) {
    const releaseDate = props.video.release_date?.trim();
    return(
      <div
        ref={popoverRef}
        className="video-card-popover"
        popover={props.floatingPopover ? "manual" : undefined}
        style={videoLabel ? {
          "--popover-dither-color": videoLabel.color,
          "--popover-label-border": borderGradient ?? `linear-gradient(${borderColors[0]}, ${borderColors[0]})`,
        } as CSSProperties : undefined}
      >

        <div className="video-popover-controls">
          <LabelSelector creator={props.creator} video={props.video} videoState={props.videoState} videoLabels={props.videoLabels} dispatch={props.dispatch} layout="binder" />
        </div>

        <div className="video-popover-body">
          <div className="thumbnail-container" onClick={() => navigate(`/v/${props.video.video_id}/c/${props.creator.ucid}`)} >
            <img className="thumbnail"
              src={props.video.thumbnail_url}
              loading="lazy"/>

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
                <button type="button" className="comment-button" aria-label="Leave a comment" onClick={openCommentCard}>
                  <TooltipTrigger text="Leave a comment"><CommentIcon /></TooltipTrigger>
                </button>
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
      onPointerEnter={hover.onPointerEnter}
      onPointerLeave={hover.onPointerLeave}
    >
      <div className="video-card-base" inert={isOpen}>
        {props.thumbnailOnly ? (
          <ThumbnailVideoCard creator={props.creator} video={props.video} />
        ) : (
          <>
            <div className="thumbnail-container">
              <img className="thumbnail" src={props.video.thumbnail_url} loading="lazy" />
              <span className="video-duration"> {props.video.timecode} </span>
            </div>

            <div className="video-card-title-row">
              <p className="video-title clamped">{props.video.title}</p>
            </div>
            {props.displayCreator && renderCreatorRow(props)}
          </>
        )}
        {!props.thumbnailOnly && (props.videoLabels.length > 0 || hasComment) && renderVideoLabels(props.videoLabels, hasComment)}
      </div>
      {isOpen && renderVideoCardPopover(props, navigate)}

    </div>
  );
}
