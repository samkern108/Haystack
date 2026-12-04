import { tagStyle } from "../../utils/taghelpers";
import { hasTag, sameTag } from "../../utils/taghelpers";
import { useState } from "react";
import { Link, useNavigate, type NavigateFunction } from "react-router-dom";
import LabelSelector from "../labels/LabelSelector";
import type { Creator, Video, VideoTag } from "../../state/types";
import { type VideoState, type Action, type VideoFilterState } from "../../state/state";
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
import { CreatorAvatar } from "../creators/CreatorAvatar";
import { TagAddControl } from "../tags/TagAddControl";
import { ThumbnailVideoCard } from "./ThumbnailVideoCard";

interface VideoCardProps {
  creator: Creator;
  video: Video;
  videoState: VideoState;
  videoLabels: VideoLabel[];
  videoFilterState: VideoFilterState;
  videoTags: VideoTag[];
  allTags: VideoTag[];
  creatorTags: VideoTag[];
  displayCreator: boolean;
  thumbnailOnly?: boolean;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function VideoCard( props : VideoCardProps) {
  const hover = useDelayedHover(60, 160);
  const navigate = useNavigate();
  const isOpen = hover.hovered;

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
  const hasComment = (props.videoState.comment && props.videoState.comment?.length > 0) as boolean;

  const [commentCardOpen, setCommentCardOpen] = useState(false);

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

  function renderCreatorRow(props: VideoCardProps) {
    return (
      <Link
        className="video-creator"
        to={AppRoutes.creator(props.creator.ucid)}
      >
          <p>{'by'}</p>
          <CreatorAvatar url={props.creator.avatar.url} name={props.creator.name} />
          <p>{props.creator.name}</p>
      </Link>
    );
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
    return(
      <div className="video-card-popover">

        <div className="video-popover-controls">
          <LabelSelector creator={props.creator} video={props.video} videoState={props.videoState} videoLabels={props.videoLabels} dispatch={props.dispatch} layout={"horizontal"} />
        </div>

        <button className="comment-button" onClick={openCommentCard}> { <TooltipTrigger text="Leave a comment"><CommentIcon/></TooltipTrigger> } </button>

        <div className="thumbnail-container" onClick={() => navigate(`/v/${props.video.video_id}/c/${props.creator.ucid}`)} >
          <img className="thumbnail" 
            src={props.video.thumbnail_url} 
            loading="lazy"/>

          <span className="video-duration"> {props.video.timecode} </span>
        </div>

        <strong className="video-title clamped">{props.video.title}</strong>
        {props.displayCreator ? renderCreatorRow(props) : <></>}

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
                  title="Exclude from this video"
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
      </div>
    );
  }

  return (
    <div
      className={props.thumbnailOnly ? "video-card thumbnail-video-card-shell" : "video-card"}
      style={props.thumbnailOnly ? undefined : {
        background: props.videoLabels.length > 1
          ? `linear-gradient(135deg, ${backgroundColors.join(", ")}) padding-box, linear-gradient(135deg, ${borderColors.join(", ")}) border-box`
          : cardBackground,
        borderColor: props.videoLabels.length > 1 || !videoLabel
          ? "transparent"
          : `color-mix(in srgb, ${videoLabel.color} 40%, transparent)`,
      }}
      onPointerEnter={hover.onPointerEnter}
      onPointerLeave={hover.onPointerLeave}
    >
      {props.thumbnailOnly ? (
        <ThumbnailVideoCard creator={props.creator} video={props.video} />
      ) : (
        <div className={isOpen ? "hidden" : ""}>
          <div className="thumbnail-container">
            <img className="thumbnail" src={props.video.thumbnail_url} loading="lazy" />
            <span className="video-duration"> {props.video.timecode} </span>
          </div>

          <p className="video-title clamped">{props.video.title}</p>
          {props.displayCreator ? renderCreatorRow(props) : <></>}
        </div>
      )}

      {!props.thumbnailOnly && (props.videoLabels.length > 0 || hasComment) && renderVideoLabels(props.videoLabels, hasComment)}
      {isOpen && renderVideoCardPopover(props, navigate)}

      {commentCardOpen && (
        <CommentCard creatorId={props.creator.ucid} video={props.video} dispatch={props.dispatch} onClose={closeCommentCard} comment={props.videoState.comment} />
      )}
    </div>
  );
}
