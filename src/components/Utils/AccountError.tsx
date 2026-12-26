import { useState } from "react";

import { useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import { signOut } from "@/utils/sign-out";

import StatusPage from "./StatusPage";

interface AccountErrorProps {
  reason: string;
  isRetrying: boolean;
  onRetry: () => void;
}

const AccountError = ({ reason, isRetrying, onRetry }: AccountErrorProps) => {
  const notify = useNotification();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    if (error) {
      notify(error, "error");
      setIsSigningOut(false);
    } else {
      window.location.assign("/login");
    }
  };

  return (
    <StatusPage title="Your account could not be loaded" description={reason}>
      <Button type="button" disabled={isRetrying} onClick={onRetry}>
        {isRetrying ? "Trying again..." : "Try again"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={isSigningOut}
        onClick={() => void handleSignOut()}
      >
        {isSigningOut ? "Logging out..." : "Log out"}
      </Button>
    </StatusPage>
  );
};

export default AccountError;
