import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { rememberPendingAssistant } from "@/lib/pendingAssistant";

/** Around the connect page's ProtectedRoute: a guest is sent to sign in, and brought back however they do it. */
export function KeepAssistantLink() {
  const { status } = useAuth();
  const { search } = useLocation();
  useEffect(() => {
    if (status === "guest") rememberPendingAssistant(search);
  }, [status, search]);
  return <Outlet />;
}
