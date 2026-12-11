import { CreatorActionsPopover } from "../features/creators/CreatorActionsPopover";
import { CreatorAvatar } from "../features/creators/CreatorAvatar";
import { Link, useParams } from "react-router-dom";
import { getCreatorState, getTagsForVideo, getVideoState, getVideoLabels, type Action, type AppState, type VideoState } from "../state/state";
import LabelSelector from "../features/labels/LabelSelector";
import { CommentCard } from "../features/comments/CommentCard";
import { CommentIcon } from "../features/labels/icons";
import { TooltipTrigger } from "../features/ui/Tooltip";
import { AppRoutes } from "../features/nav/routes";
import { getVideoById, getVideoResumeSeconds } from "../utils/videohelpers";
import { getCreatorById } from "../utils/creatorhelpers";
import { type Creator, type Video} from "../state/types";
import { VideoStrip } from "../features/videos/VideoStrip";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { VideoTags } from "../features/videos/VideoTags";
import './VideoPage.css'

interface VideoPageProps {
  recommendationsRef: React.Ref<HTMLElement>;
  state: AppState;
  dispatch: React.ActionDispatch<[Action]>;
}

function VideoPageComment({ creatorId, video, comment, color, dispatch }: {
  creatorId: string;
  video: Video;
  comment?: string;
  color?: string;
  dispatch: VideoPageProps["dispatch"];
}) {
  const [editing, setEditing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const buttonLabel = editing ? "Close editor" : comment ? "Edit comment" : "Add a comment";

  function closeEditor() {
    setEditing(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  return (
    <section className="video-page-comment" aria-label="Your comment">
      <div className="video-page-comment-row">
        <button
          ref={buttonRef}
          type="button"
          className="comment-button"
          style={{ "--video-comment-color": color } as CSSProperties}
          aria-label={buttonLabel}
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
        >
          <TooltipTrigger text={buttonLabel}><CommentIcon aria-hidden="true" /></TooltipTrigger>
        </button>
        {comment && <p>{comment}</p>}
      </div>
      {editing && (
        <CommentCard
          creatorId={creatorId}
          video={video}
          comment={comment}
          dispatch={dispatch}
          onClose={closeEditor}
          showVideoTitle={false}
        />
      )}
    </section>
  );
}

function renderOtherVideosFromCreator(creator: Creator, activeVideoId: string, props: VideoPageProps) {
  
  const allCreatorVideos = creator.videos;
  const returnVideos = [] as Video[];
 
  Object.values(allCreatorVideos).forEach((video) => {
    if (video.video_id !== activeVideoId) {
      const videoState = getVideoState(props.state, creator.ucid, video.video_id);
      if (videoState?.videoLabelId !== "x")
        returnVideos.push(video);
    }
  });

  if (returnVideos.length === 0) return (<></>);
  
  return (
    <section key={activeVideoId} className="creator-videos" ref={props.recommendationsRef}>
      <h3>More from {creator.name}</h3>
      <VideoStrip 
        state={props.state} 
        videoIds={returnVideos.map((video) => [creator.ucid, video.video_id])} 
        dispatch={props.dispatch}
        displayCreator={false}> 
        
      </VideoStrip>
    </section>);
}

let youtubeAPI: Promise<typeof YT> | undefined;

function loadYouTubeAPI(): Promise<typeof YT> {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  youtubeAPI ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      youtubeAPI = undefined;
      script.remove();
      reject(new Error("Could not load the YouTube player API."));
    };
    document.body.appendChild(script);
  });
  return youtubeAPI;
}

function VideoPlayer({ creatorId, video, videoState, dispatch }: {
  creatorId: string;
  video: Video;
  videoState: VideoState;
  dispatch: VideoPageProps["dispatch"];
}) {
  const playerContainerRef = useRef<HTMLElement>(null);
  const [startSeconds] = useState(() => getVideoResumeSeconds(video.timecode, videoState));
  const { video_id: videoId, title } = video;

  useLayoutEffect(() => {
    const container = playerContainerRef.current;
    if (!container) return;

    const iframe = document.createElement("iframe");
    const params = new URLSearchParams({ enablejsapi: "1", origin: window.location.origin });
    if (startSeconds > 0) params.set("start", String(startSeconds));
    iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
    iframe.title = title;
    iframe.allowFullscreen = true;
    container.replaceChildren(iframe);

    let cancelled = false;
    let player: YT.Player | undefined;
    let playerReady = false;
    let watchInterval: number | undefined;
    let hasPlayed = false;

    const recordWatchProgress = () => {
      if (!player || !hasPlayed) return;
      const duration = player.getDuration();
      if (!(duration > 0)) return;

      dispatch({
        type: "SET_WATCH_PERCENTAGE",
        creatorId,
        videoId,
        value: player.getCurrentTime() / duration,
      });
    };

    function stopWatchTracking() {
      window.clearInterval(watchInterval);
      watchInterval = undefined;
    }

    function handlePlaybackKey(event: KeyboardEvent) {
      if (!player || !playerReady || event.defaultPrevented || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      const target = event.target;
      if (target instanceof Element && target.closest(
        'input, textarea, select, [contenteditable], [role="textbox"], [role="slider"], dialog',
      )) return;

      if (event.key === " ") {
        event.preventDefault();
        if (event.repeat) return;
        const state = player.getPlayerState();
        if (state === window.YT.PlayerState.PLAYING || state === window.YT.PlayerState.BUFFERING) {
          player.pauseVideo();
        } else {
          player.playVideo();
        }
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const duration = player.getDuration();
        if (!(duration > 0)) return;
        event.preventDefault();
        const offset = event.key === "ArrowLeft" ? -5 : 5;
        player.seekTo(Math.max(0, Math.min(duration, player.getCurrentTime() + offset)), true);
      }
    }

    window.addEventListener("keydown", handlePlaybackKey);
    loadYouTubeAPI().then((api) => {
      if (cancelled) return;
      player = new api.Player(iframe, {
        events: {
          onReady: () => { playerReady = true; },
          onStateChange: ({ data }) => {
            if (cancelled) return;
            if (data === api.PlayerState.PLAYING) {
              hasPlayed = true;
              watchInterval ??= window.setInterval(recordWatchProgress, 1000);
            } else {
              stopWatchTracking();
            }
            recordWatchProgress();
          },
        },
      });
    }).catch((error) => {
      if (!cancelled) console.error(error);
    });

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handlePlaybackKey);
      stopWatchTracking();
      try {
        recordWatchProgress();
      } finally {
        try {
          player?.destroy();
        } finally {
          container.replaceChildren();
        }
      }
    };
  }, [creatorId, videoId, title, dispatch, startSeconds]);

  return <section id="video-player" ref={playerContainerRef} />;
}

export function VideoPage(props: VideoPageProps) {
  const { creatorId, videoId } = useParams();
  const { dispatch } = props;
  const video = creatorId && videoId ? getVideoById(creatorId, videoId) : undefined;

  useEffect(() => {
    if (creatorId && videoId) dispatch({ type: "RECORD_VIDEO_OPEN", creatorId, videoId });
  }, [creatorId, videoId, dispatch]);

  if (!creatorId) return <p>Creator not found.</p>;
  if (!video) return <p>Video not found.</p>;

  const creator = getCreatorById(creatorId);
  const videoState = getVideoState(props.state, creator.ucid, video.video_id);
  if (!videoState) return null;

  const creatorState = getCreatorState(props.state, creator.ucid);
  const videoLabels = getVideoLabels(props.state, creator.ucid, video.video_id);
  const videoLabel = videoLabels.find((label) => label.id === videoState.videoLabelId) ?? videoLabels[0];

  return (
    <div id="video-page">
      <VideoPlayer
        key={`${creator.ucid}/${video.video_id}`}
        creatorId={creator.ucid}
        video={video}
        videoState={videoState}
        dispatch={dispatch}
      />

      <section id="video-header">
        <h1>{video.title}</h1>
        <h1>{video.release_date}</h1>
        <div className="video-actions">
          <LabelSelector
            video={video}
            creator={creator}
            videoState={videoState}
            videoLabels={videoLabels}
            layout="horizontal"
            dispatch={props.dispatch}
          />
        </div>

        <CreatorActionsPopover creatorId={creator.ucid} creatorName={creator.name} creatorState={creatorState} dispatch={dispatch}>
          <Link to={AppRoutes.creator(creator.ucid)} id="creator-row">
            <CreatorAvatar url={creator.avatar.url} name="" creatorState={creatorState} />
              <h2>{creator.name}</h2>
          </Link>
        </CreatorActionsPopover>
      </section>

      <VideoTags
        videoId={video.video_id}
        tags={getTagsForVideo(props.state, video.video_id)}
        allTags={Object.values(props.state.videoTagState.allTags)}
        dispatch={props.dispatch}
      />

      <VideoPageComment
        key={`${creator.ucid}/${video.video_id}`}
        creatorId={creator.ucid}
        video={video}
        comment={videoState.comment}
        color={videoLabel?.color}
        dispatch={props.dispatch}
      />

      { renderOtherVideosFromCreator(creator, video.video_id, props) }
    </div>
  );
}

// TODO(sam) Finish & test the video tags here.
