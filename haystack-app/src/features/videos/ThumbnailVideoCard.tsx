import { Link } from "react-router-dom";
import type { Creator, Video } from "../../state/types";
import { CreatorAvatar } from "../creators/CreatorAvatar";
import { AppRoutes } from "../nav/routes";
import "./ThumbnailVideoCard.css";

export function ThumbnailVideoCard({ creator, video }: { creator: Creator; video: Video }) {
  return (
    <Link
      className="thumbnail-video-card"
      to={AppRoutes.video(video.video_id, creator.ucid)}
      aria-label={`${video.title} by ${creator.name}`}
    >
      <img className="thumbnail-video-card-image" src={video.thumbnail_url} alt="" loading="lazy" />
      <CreatorAvatar url={creator.avatar.url} name="" />
    </Link>
  );
}
