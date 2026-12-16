import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";

import HomePage from "../pages/home";
import Login from "../pages/logIn";
import Signup from "../pages/signUp";
import Profile from "../pages/profile";
import CategoryTabs from "../pages/community";
import PostWithAllComments from "../pages/postWithAllComments";
import Notifications from "../pages/notifcPage";
import Messages from "../pages/messages";
import Conversation from "../pages/conversation";
import BlockedUsers from "../pages/blockedUsers";
import Settings from "../pages/seetings";
import AdminDashboard from "../pages/adminDashboard";
import BannedAppeal from "../pages/bannedAppeal";
import MatchPage from "../pages/matchPage";
import VideoCall from "../pages/videoCall";

// Protect routes that require an account.
function ProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem("token"),
  );

  useEffect(() => {
    const checkAuth = () => {
      setIsAuthenticated(!!localStorage.getItem("token"));
    };

    window.addEventListener("auth:login", checkAuth);
    window.addEventListener("auth:logout", checkAuth);

    return () => {
      window.removeEventListener("auth:login", checkAuth);
      window.removeEventListener("auth:logout", checkAuth);
    };
  }, []);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

const routes = [
  // Public routes
  {
    path: "/",
    element: <HomePage />,
  },
  {
    path: "/match",
    element: <MatchPage />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },

  // Protected routes
  {
    path: "/profile/:username",
    element: (
      <ProtectedRoute>
        <Profile />
      </ProtectedRoute>
    ),
  },
  {
    path: "/community",
    element: (
      <ProtectedRoute>
        <CategoryTabs />
      </ProtectedRoute>
    ),
  },
  {
    path: "/post/:postId/comments",
    element: (
      <ProtectedRoute>
        <PostWithAllComments />
      </ProtectedRoute>
    ),
  },
  {
    path: "/post/:postId",
    element: (
      <ProtectedRoute>
        <PostWithAllComments />
      </ProtectedRoute>
    ),
  },
  {
    path: "/notifications",
    element: (
      <ProtectedRoute>
        <Notifications />
      </ProtectedRoute>
    ),
  },
  {
    path: "/messages",
    element: (
      <ProtectedRoute>
        <Messages />
      </ProtectedRoute>
    ),
  },
  {
    path: "/messages/:publicId",
    element: (
      <ProtectedRoute>
        <Conversation />
      </ProtectedRoute>
    ),
  },
  {
    path: "/blocked-users",
    element: (
      <ProtectedRoute>
        <BlockedUsers />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute>
        <Settings />
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/banned",
    element: (
      <ProtectedRoute>
        <BannedAppeal />
      </ProtectedRoute>
    ),
  },
  {
    path: "/video-call/:callId",
    element: (
      <ProtectedRoute>
        <VideoCall />
      </ProtectedRoute>
    ),
  },
];

export default routes;
