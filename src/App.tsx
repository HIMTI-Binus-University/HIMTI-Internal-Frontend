import { useSyncExternalStore } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { publicRoutes, linkRoutes } from "./config/routes";
import { ProtectedRoute } from "@/components/Utils/ProtectedRoute";
import { routeMode } from "@/config/runtime";
import { NotificationProvider } from "@/components/notification";
import { NotFoundPage, RouteErrorPage } from "@/pages/not-found";
import { AppOpening } from "@/components/app-motion";

const isLinkSubdomain = routeMode.isLinkHost(window.location.hostname);
const activeRoutes = isLinkSubdomain ? linkRoutes : publicRoutes;

const router = createBrowserRouter([
  ...activeRoutes.map((route) => {
    const Component = route.component;
    const element = route.isProtected ? (
      <ProtectedRoute
        requiredPermission={route.requiredPermission}
        alternatePermissions={route.alternatePermissions}
        allowedRoles={route.allowedRoles}
      >
        <Component />
      </ProtectedRoute>
    ) : (
      <Component />
    );
    return {
      path: route.path,
      element,
      errorElement: <RouteErrorPage />,
      children: route.children?.map((childRoute) => {
        const ChildComponent = childRoute.component;
        return {
          path: childRoute.path,
          element: childRoute.isProtected ? (
            <ProtectedRoute>
              <ChildComponent />
            </ProtectedRoute>
          ) : (
            <ChildComponent />
          ),
        };
      }),
    };
  }),
  { path: "*", element: <NotFoundPage /> },
]);

function App() {
  const path = useSyncExternalStore(
    router.subscribe,
    () => router.state.location.pathname,
    () => router.state.location.pathname,
  );

  return (
    <NotificationProvider>
      <AppOpening path={path} />
      <RouterProvider router={router} />
    </NotificationProvider>
  );
}

export default App;
