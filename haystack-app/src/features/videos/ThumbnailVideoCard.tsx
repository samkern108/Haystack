import { Link } from "react-router-dom";
import type { Creator, Video } from "../../state/types";
import type { CreatorState, VideoState } from "../../state/state";
import { CreatorAvatar } from "../creators/CreatorAvatar";
import { AppRoutes } from "../nav/routes";
import { WatchStatusBadge } from "./WatchStatusBadge";
import "./ThumbnailVideoCard.css";

export function ThumbnailVideoCard({ creator, video, videoState, creatorState }: {
  creator: Creator;
  video: Video;
  videoState: VideoState;
  creatorState: CreatorState;
}) {
  return (
    <Link
      className="thumbnail-video-card"
      to={AppRoutes.video(video.video_id, creator.ucid)}
      aria-label={`${video.title} by ${creator.name}`}
    >
      <img className="thumbnail-video-card-image" src={video.thumbnail_url} alt="" loading="lazy" />
      <WatchStatusBadge videoState={videoState} />
      <CreatorAvatar url={creator.avatar.url} name="" creatorState={creatorState} />
    </Link>
  );
}
