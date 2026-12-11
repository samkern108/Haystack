import "../pages/styles/root.css";
import "../pages/styles/colors.css";

import { useState, useEffect, useReducer, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { CollectionsPage } from "../pages/CollectionsPage";
import { CommunitiesPage } from "../pages/CommunitiesPage";
import { TagsPage } from "../pages/TagsPage";
import { TagPage } from "../pages/TagPage";
import { VideoPage } from '../pages/VideoPage';
import { SubmitACreatorPage } from '../pages/SubmitACreatorPage'
import { HomePage } from '../pages/HomePage';
import { AboutUsPage } from '../pages/AboutUsPage';
import { NavBar } from '../features/nav/NavBar';
import { AppRoutes } from '../features/nav/routes';
import { reducer, initialState, getVideoFilterState } from '../state/state';
import { loadState, saveState } from '../storage/storage';
import { SearchPage } from "../pages/SearchPage";
import { getInnertube, getDummyInnertube } from "../services/innertube.js";
import { CreatorsPage } from "../pages/CreatorsPage.js";
import { UserProfilePage } from "../pages/UserProfilePage";
import { CreatorPage } from "../pages/CreatorPage";
import { CreatorExplorePage } from "../pages/CreatorExplorePage";
import { InnertubeContext } from "../contexts/InnertubeContext.js";

export default function App({ profileId }: { profileId: string }) {
  const [innertube, setInnertube] = useState(getDummyInnertube());

  const [state, dispatch] = useReducer(
    reducer,
    undefined,
    () => loadState() ?? initialState
  );

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    // Initialize the Innertube connection after rendering, and update the InnertubeContext to allow child components to use the connection to fetch videos or perform other operations.
    const initInnertube = async () => {
      const innertube = await getInnertube();

      setInnertube(innertube);
    };

    initInnertube();
  }, []);

    const location = useLocation();
    const [videoRecommendations, setVideoRecommendations] = useState<HTMLElement | null>(null);

    // scroll to top of page after a page transition.
    useLayoutEffect(() => {
        document.documentElement.scrollTo({ top:0, left:0, behavior: "instant" });
    }, [location.pathname]);

  return (
    <div>
      <InnertubeContext value={innertube}>
        <NavBar profileId={profileId} videoRecommendations={videoRecommendations} videoFiltersPaused={state.videoFiltersPaused ?? false} filterPresets={state.filterPresets ?? []} activeFilterPresetId={state.activeFilterPresetId} videoFilterState={getVideoFilterState(state)} videoTagState={state.videoTagState} creatorStates={state.creatorStates} dispatch={dispatch} />
        <div className="page-content">
          <Routes>
            <Route path={AppRoutes.COLLECTIONS} element={<CollectionsPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.COMMUNITIES} element={<CommunitiesPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.COMMUNITY} element={<CommunitiesPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.TAGS} element={<TagsPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.TAG} element={<TagPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.HOME} element={<HomePage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.CREATORS} element={<CreatorsPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.CREATOR} element={<CreatorPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.CREATOR_EXPLORE} element={<CreatorExplorePage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.VIDEO} element={<VideoPage state={state} dispatch={dispatch} recommendationsRef={setVideoRecommendations} />} />
            <Route path={AppRoutes.ABOUT} element={<AboutUsPage />} />
            <Route path={AppRoutes.SUBMIT_A_CREATOR} element={<SubmitACreatorPage allTags={Object.values(state.videoTagState.allTags)} />} />
            <Route path={AppRoutes.SEARCH} element={<SearchPage state={state} dispatch={dispatch} />} />
            <Route path={AppRoutes.PROFILE} element={<Navigate to={AppRoutes.profile(profileId)} replace />} />
            <Route path={AppRoutes.USER_PROFILE} element={<UserProfilePage localProfileId={profileId} state={state} dispatch={dispatch} />} />
          </Routes>
        </div>
      </InnertubeContext>
    </div>
  );
}
