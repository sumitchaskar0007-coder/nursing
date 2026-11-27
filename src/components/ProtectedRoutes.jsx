import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Alert, Box, Button, CircularProgress } from "@mui/material";
import { authAPI } from "../api";

const ProtectedRoutes = () => {
  const location = useLocation();
  const token = localStorage.getItem("token");
  const [session, setSession] = useState(null);

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();
    authAPI.checkAuth({ signal: controller.signal, timeout: 10000 }).then(() => {
      if (!controller.signal.aborted) setSession({ token, status: "verified" });
    }).catch((error) => {
      if (controller.signal.aborted) return;

      if (error.response?.status === 401) {
        if (localStorage.getItem("token") === token) localStorage.removeItem("token");
        setSession({ token, status: "expired" });
        return;
      }

      setSession({ token, status: "unavailable" });
    });

    return () => controller.abort();
  }, [token]);

  if (!token) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location, sessionExpired: session?.status === "expired" }}
      />
    );
  }

  if (session?.token !== token) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
        <CircularProgress aria-label="Checking admin session" />
      </Box>
    );
  }

  if (session.status === "unavailable") {
    return (
      <Alert
        severity="error"
        sx={{ maxWidth: 600, mx: "auto", mt: 4 }}
        action={<Button onClick={() => window.location.reload()}>Retry</Button>}
      >
        Could not verify your admin session. Please try again.
      </Alert>
    );
  }

  return <Outlet />;
};

export default ProtectedRoutes;
