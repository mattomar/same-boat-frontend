import HomePage from "../pages/home";
import Login from "../pages/logIn";
import Signup from "../pages/signUp";
import Profile from "../pages/profile";
import CategoryTabs from "../pages/community";
import PostWithAllComments from "../pages/postWithAllComments";
import { SocketProvider } from "../context/SocketContext";
import Notifications from "../pages/notifcPage";
import Messages from "../pages/messages";
import Conversation from "../pages/conversation";
import BlockedUsers from "../pages/blockedUsers";
import Settings from "../pages/seetings";
import AdminDashboard from "../pages/adminDashboard";
import BannedAppeal from "../pages/BannedAppeal";
import MatchPage from "../pages/MatchPage";
import VideoCall from "../pages/VideoCall";
import React from "react";

const routes = [
  {
    path: "/",
    element: <HomePage />,
  },
  {
    path: "/match",
    element: <MatchPage />
    ,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  {
    path: "/profile/:userId",
    element: <Profile />,
  },
  {
    path: "/community",
    element: <CategoryTabs />,
  },
  {
    path: "/post/:postId/comments",
    element: <PostWithAllComments />,
  },
  {
    path: "/notifications",
    element: <Notifications />,
  },
  {
    path: "/messages",
    element: <Messages />,
  },
  {
    path: "/messages/:conversationId",
    element: <Conversation />,
  },
  {
    path: "/blocked-users",
    element: <BlockedUsers />,
  },
  {
    path: "/settings",
    element: <Settings />,
  },
  {
    path: "/admin",
    element: <AdminDashboard />,
  },
  {
    path: "/banned",
    element: <BannedAppeal />,
  },
  {
    path: "/video-call/:callId",
    element: <VideoCall />,
  },
];

export default routes;
