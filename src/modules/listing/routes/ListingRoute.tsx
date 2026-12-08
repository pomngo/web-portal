import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ListingScreen from "../components/ListingScreen";
import HomeLoader from "../../../components/common/HomeLoader";
import CommunityDetailsLoader from "../../../components/common/CommunityDetailsLoader";
import ActivityDetailsLoader from "../../../components/common/ActivityDetailsLoader";

const Home = lazy(() => import("../pages/home/Home"));
const Communities = lazy(() => import("../pages/communities/Communities"));
const Activities = lazy(() => import("../pages/activities/Activities"));
const AllCommunities = lazy(() => import("../pages/communities/AllCommunities"));
const AllActivities = lazy(() => import("../pages/activities/AllActivities"));
const CommunitiesDetails = lazy(() => import("../pages/communities/CommunitiesDetails"));
const ActivitiesDetails = lazy(() => import("../pages/activities/ActivitiesDetails"));
const NotFound = lazy(() => import("../pages/NotFound"));
const CommunitiesLocationPage = lazy(() => import("../../../features/location-search/pages/CommunitiesLocationPage"));
const ActivitiesLocationPage = lazy(() => import("../../../features/location-search/pages/ActivitiesLocationPage"));

const ExternalRedirect = ({ url }: { url: string }) => {
  useEffect(() => {
    window.location.replace(url);
  }, [url]);
  return null;
};

const ListingRoute = () => {
  return (
    <Routes>
      <Route path="/" element={<ListingScreen />}>
        <Route
          index
          element={
            <Suspense fallback={<HomeLoader type="home" />}>
              <Home />
            </Suspense>
          }
        />
        <Route
          path="communities"
          element={
            <Suspense fallback={<HomeLoader type="communities" />}>
              <Communities />
            </Suspense>
          }
        />
        <Route
          path="activities"
          element={
            <Suspense fallback={<HomeLoader type="activities" />}>
              <Activities />
            </Suspense>
          }
        />
        <Route
          path="communities/location/:location"
          element={
            <Suspense fallback={<HomeLoader type="all-communities" />}>
              <CommunitiesLocationPage />
            </Suspense>
          }
        />
        <Route path="communities/location" element={<Navigate to="/communities" replace />} />
        <Route
          path="activities/location/:location"
          element={
            <Suspense fallback={<HomeLoader type="all-activities" />}>
              <ActivitiesLocationPage />
            </Suspense>
          }
        />
        <Route path="activities/location" element={<Navigate to="/activities" replace />} />
        <Route
          path="communities/:search_by"
          element={
            <Suspense fallback={<HomeLoader type="all-communities" />}>
              <AllCommunities />
            </Suspense>
          }
        />
        <Route
          path="activities/:search_by"
          element={
            <Suspense fallback={<HomeLoader type="all-activities" />}>
              <AllActivities />
            </Suspense>
          }
        />
        <Route
          path="about"
          element={
            <ExternalRedirect url="https://flockngo-story.vercel.app/" />
          }
        />
        <Route
          path="not-found"
          element={
            <Suspense fallback={<HomeLoader type="home" />}>
              <NotFound />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<HomeLoader type="home" />}>
              <NotFound />
            </Suspense>
          }
        />
      </Route>
      <Route
        path="/communities/:id/detail"
        element={
          <Suspense fallback={<CommunityDetailsLoader />}>
            <CommunitiesDetails />
          </Suspense>
        }
      />
      <Route
        path="/communities/:id/activities/:id/detail"
        element={
          <Suspense fallback={<ActivityDetailsLoader />}>
            <ActivitiesDetails />
          </Suspense>
        }
      />
      <Route
        path="/not-found"
        element={
          <Suspense fallback={<HomeLoader type="home" />}>
            <NotFound />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <Suspense fallback={<HomeLoader type="home" />}>
            <NotFound />
          </Suspense>
        }
      />
    </Routes>
  );
};

export default ListingRoute;
