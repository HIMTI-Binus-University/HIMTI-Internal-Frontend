import { authClient } from "@/utils/auth-client";

const fallback = "Could not sign out. Check your connection and try again.";

/** Signs out and returns the reason when it did not work. */
export const signOut = async (): Promise<string | null> => {
  try {
    const result = await authClient.signOut();
    return result?.error ? result.error.message || fallback : null;
  } catch {
    return fallback;
  }
};
