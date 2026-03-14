import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "./components/layout";
import { LoginPage } from "./pages/login-page";
import { DashboardPage } from "./pages/dashboard-page";
import { AssetsPage } from "./pages/assets-page";
import { AssetDetailPage } from "./pages/asset-detail-page";
import { TicketsPage } from "./pages/tickets-page";
import { UsersPage } from "./pages/users-page";
import { NotFoundPage } from "./pages/not-found-page";
import { isAuthenticated, getCurrentUser } from "./lib/auth";

// Protected Route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  return <Layout>{children}</Layout>;
}

// Role-based route wrapper
function RoleRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: Array<"SUPER_ADMIN" | "MANAGER" | "MEMBER">;
}) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return <Navigate to="/" replace />;
  }

  if (!allowedRoles.includes(currentUser.user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LoginPage />,
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/assets",
    element: (
      <ProtectedRoute>
        <AssetsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/assets/:id",
    element: (
      <ProtectedRoute>
        <AssetDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/tickets",
    element: (
      <ProtectedRoute>
        <TicketsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/users",
    element: (
      <ProtectedRoute>
        <RoleRoute allowedRoles={["SUPER_ADMIN", "MANAGER"]}>
          <UsersPage />
        </RoleRoute>
      </ProtectedRoute>
    ),
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);