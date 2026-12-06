import { CreatorActionsPopover } from "../features/creators/CreatorActionsPopover";
import { Link, useParams } from "react-router-dom";
import { getCreatorState, getTagsForVideo, getVideoState, getVideoLabels, type Action, type AppState, type VideoState } from "../state/state";
import LabelSelector from "../features/labels/LabelSelector";
import { CommentCard } from "../features/comments/CommentCard";
import { AppRoutes } from "../features/nav/routes";
import { getVideoById, getVideoResumeSeconds } from "../utils/videohelpers";
import { getCreatorById } from "../utils/creatorhelpers";
import { type Creator, type Video} from "../state/types";
import { VideoStrip } from "../features/videos/VideoStrip";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { VideoTags } from "../features/videos/VideoTags";
import './VideoPage.css'

interface VideoPageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[Action]>;
}

function VideoPageComment({ creatorId, video, comment, dispatch }: {
  creatorId: string;
  video: Video;
  comment?: string;
  dispatch: VideoPageProps["dispatch"];
}) {
  const [editing, setEditing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function closeEditor() {
    setEditing(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  return (
    <section className="video-page-comment" aria-labelledby="video-page-comment-heading">
      <div className="video-page-comment-header">
        <h2 id="video-page-comment-heading">Your comment</h2>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
        >
          {editing ? "Close editor" : comment ? "Edit comment" : "Add a comment"}
        </button>
      </div>
      {editing ? (
        <CommentCard
          creatorId={creatorId}
          video={video}
          comment={comment}
          dispatch={dispatch}
          onClose={closeEditor}
          showVideoTitle={false}
        />
      ) : comment && <p>{comment}</p>}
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
    <section className="creator-videos">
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
    iframe.width = "100%";
    iframe.height = "600";
    const params = new URLSearchParams({ enablejsapi: "1", origin: window.location.origin });
    if (startSeconds > 0) params.set("start", String(startSeconds));
    iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
    iframe.title = title;
    iframe.allowFullscreen = true;
    container.appendChild(iframe);

    let cancelled = false;
    let player: YT.Player | undefined;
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

    loadYouTubeAPI().then((api) => {
      if (cancelled) return;
      player = new api.Player(iframe, {
        events: {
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
      stopWatchTracking();
      recordWatchProgress();
      player?.destroy();
      iframe.remove();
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
            videoLabels={getVideoLabels(props.state, creator.ucid, video.video_id)}
            layout="horizontal"
            dispatch={props.dispatch}
          />
        </div>

        <CreatorActionsPopover creatorId={creator.ucid} creatorName={creator.name} creatorState={getCreatorState(props.state, creator.ucid)} dispatch={dispatch}>
          <Link to={AppRoutes.creator(creator.ucid)} id="creator-row">
            <img className="creator-avatar" src={creator.avatar.url} alt="" />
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
        dispatch={props.dispatch}
      />

      { renderOtherVideosFromCreator(creator, video.video_id, props) }
    </div>
  );
}

// TODO(sam) Finish & test the video tags here.
