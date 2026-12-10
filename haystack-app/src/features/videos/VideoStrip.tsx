import { VideoCard } from "../videos/VideoCard";
import { type AppState, type Action, getCreatorState, getVideoState, getVideoLabels, getTagsForVideo, getTagsForCreator } from "../../state/state";
import { getCreatorById } from "../../utils/creatorhelpers";
import '../videos/VideoCard.css'
import '../videos/VideoStrip.css'

// TODO(sam): Seems overkill to pass global state here
interface VideoStripProps {
  state: AppState;
  videoIds: [creatorId: string, videoId: string][];
  dispatch: React.ActionDispatch<[action: Action]>;
  displayCreator: boolean;
}

export function VideoStrip( props : VideoStripProps) {
  return (
    <div className="video-strip scrollable">
        {props.videoIds.map(([creatorId, videoId]) => {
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

            const videoState = getVideoState(props.state, creatorId, videoId);
            if (!videoState) {
                console.error(`Video state not found for ID: ${videoId} in creator ${creatorId}`);
                return null;
            }

            return (
                <VideoCard
                    key={video.video_id}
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
                    floatingPopover
                    dispatch={props.dispatch}
                />
            );
        })}
    </div>
  );
}
