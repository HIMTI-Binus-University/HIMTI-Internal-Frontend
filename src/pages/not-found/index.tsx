import { Link } from "react-router-dom";

import StatusPage from "@/components/Utils/StatusPage";
import { Button } from "@/components/ui/button";

export const NotFoundPage = () => (
  <StatusPage
    title="Page not found"
    description="This address does not match any page. Check it for typing mistakes, or go back to your workspace."
  >
    <Button asChild>
      <Link to="/login">Open workspace</Link>
    </Button>
    <Button asChild variant="outline">
      <Link to="/">Go home</Link>
    </Button>
  </StatusPage>
);

export const RouteErrorPage = () => (
  <StatusPage
    title="This page stopped working"
    description="Something went wrong while showing this page. Reload it to try again."
  >
    <Button type="button" onClick={() => window.location.reload()}>
      Reload page
    </Button>
    <Button asChild variant="outline">
      <a href="/">Go home</a>
    </Button>
  </StatusPage>
);
