import { VideoCard } from "./VideoCard";
import type { CSSProperties } from "react";
import { type AppState, type Action, initialState, getCreatorState, getVideoState, getVideoLabels, getTagsForVideo, getTagsForCreator } from "../../state/state";
import { getCreatorById } from "../../utils/creatorhelpers";
import '../videos/VideoCard.css'
import '../videos/VideoGrid.css'

// TODO(sam): Seems overkill to pass global state here
interface VideoGridProps {
  state: AppState;
  videoIds: ([creatorId: string, videoId: string] | null)[];
  dispatch: React.ActionDispatch<[action: Action]>;
  displayCreator: boolean;
  thumbnailOnly?: boolean;

  maxColumns: number;
  maxRows: number;
}

// TODO(sam): If a user presses "x" on a video, it should be removed from the grid.
// it should not be replaced by a video from the same creator.

export function VideoGrid( props : VideoGridProps) {
    return (
        <div className={props.thumbnailOnly ? "video-grid profile-video-grid" : "video-grid"}
            style={{ "--video-grid-columns": props.maxColumns } as CSSProperties}
        >
        {props.videoIds
            .slice(0, props.maxColumns * props.maxRows)
            .map((id, index) => {
                if (!id) return <div key={`empty-${index}`} aria-hidden="true" />;
                const [creatorId, videoId] = id;
                const creator = getCreatorById(creatorId);
                if (!creator) {
                    console.error(`Creator not found for ID: ${creatorId}`);
                    return null;
                }
                const video = creator.videos[videoId];
                if (!video) {
                    console.error(`Video not found for ID: ${videoId} in creator ${creatorId}`);
                    return null;
                }

                const videoState = getVideoState(props.state, creatorId, videoId)
                    ?? getVideoState(initialState, creatorId, videoId);
                if (!videoState) {
                    console.error(`Video state not found for ID: ${videoId} in creator ${creatorId}`);
                    return null;
                }

                return <VideoCard
                    key={`${creatorId}/${videoId}`}
                    creator={creator}
                    creatorState={getCreatorState(props.state, creatorId)}
                    video={video}
                    videoState={videoState}
                    videoLabels={getVideoLabels(props.state, creatorId, videoId)}
                    videoFilterState={props.state.videoFilterStates}
                    videoFiltersPaused={props.state.videoFiltersPaused}
                    videoTags={getTagsForVideo(props.state, video.video_id)}
                    allTags={Object.values(props.state.videoTagState.allTags)}
                    creatorTags={getTagsForCreator(props.state, creator.ucid)}
                    displayCreator={props.displayCreator}
                    thumbnailOnly={props.thumbnailOnly}
                    dispatch={props.dispatch}
                />
            })}
    </div>
);}
