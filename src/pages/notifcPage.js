import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  List,
  ListItem,
  CircularProgress,
  Avatar,
  Button,
  Divider,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import {
  getNotifications,
  acceptFriendRequest,
  declineFriendRequest,
  markAllNotificationsRead,
} from "../utils/api";
import { formatTimestamp } from "../utils/dmFormat";
import {
  PersonAddAlt1,
  CheckCircleOutline,
  CancelOutlined,
  NotificationsNone,
} from "@mui/icons-material";

const ACCENT = "#4fbc90";
const ACCENT_DARK = "#3fa87e";

// Shared in-memory cache survives page navigation.
const notificationCache = new Map();

const typeStyle = {
  friend_request: {
    icon: <PersonAddAlt1 />,
    title: "Friend Request",
    bg: "rgba(79, 188, 144, 0.18)",
    color: "#4fbc90",
  },
  friend_accepted: {
    icon: <CheckCircleOutline />,
    title: "Friend Request Accepted",
    bg: "rgba(79, 188, 144, 0.18)",
    color: "#4fbc90",
  },
  friend_declined: {
    icon: <CancelOutlined />,
    title: "Friend Request Declined",
    bg: "rgba(239, 83, 80, 0.18)",
    color: "#ef5350",
  },
  appeal_accepted: {
    icon: <CheckCircleOutline />,
    title: "Appeal Accepted",
    bg: "rgba(79, 188, 144, 0.18)",
    color: "#4fbc90",
  },
  appeal_rejected: {
    icon: <CancelOutlined />,
    title: "Appeal Rejected",
    bg: "rgba(239, 83, 80, 0.18)",
    color: "#ef5350",
  },
};

const fallbackStyle = {
  icon: <NotificationsNone />,
  title: "Notification",
  bg: "rgba(255, 255, 255, 0.1)",
  color: "#c8c8e0",
};

const senderNameOf = (n) =>
  (n.message || "").replace(/ sent you a friend request$/, "") || "this user";

const Notifications = () => {
  const navigate = useNavigate();

  const currentUserId = localStorage.getItem("userId");
  const cacheKey = currentUserId || "unknown";

  const cached = notificationCache.get(cacheKey);

  const [notifications, setNotifications] = useState(
    cached?.notifications || [],
  );
  const [loading, setLoading] = useState(!cached?.loaded);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const saveNotifications = useCallback(
    (next) => {
      setNotifications(next);
      notificationCache.set(cacheKey, {
        notifications: next,
        loaded: true,
      });
    },
    [cacheKey],
  );

  const loadNotifications = useCallback(async () => {
    try {
      const data = await getNotifications();
      const list = Array.isArray(data) ? data : [];

      const hasUnread = list.some((n) => !n.isRead);

      if (hasUnread) {
        await markAllNotificationsRead();
      }

      const readList = list.map((n) => ({
        ...n,
        isRead: true,
      }));

      saveNotifications(readList);
      setError("");
    } catch (err) {
      setError(err?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [saveNotifications]);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    // Only fetch on the first visit.
    if (!notificationCache.get(cacheKey)?.loaded) {
      loadNotifications();
    } else {
      setLoading(false);
    }
  }, [cacheKey, loadNotifications, navigate]);

  const handleAccept = async (notification) => {
    if (busyId === notification.id) return;

    setBusyId(notification.id);

    try {
      const res = await acceptFriendRequest(notification.friendRequestId);

      const message =
        res?.notificationMessage ||
        `You accepted ${senderNameOf(notification)}'s friend request`;

      saveNotifications(
        notifications.map((n) =>
          n.id === notification.id
            ? {
                ...n,
                type: "friend_accepted",
                message,
                handled: true,
                isRead: true,
              }
            : n,
        ),
      );
    } catch (err) {
      setError(err?.message || "Failed to accept friend request.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (notification) => {
    if (busyId === notification.id) return;

    setBusyId(notification.id);

    try {
      const res = await declineFriendRequest(notification.friendRequestId);

      const message =
        res?.notificationMessage ||
        `You declined ${senderNameOf(notification)}'s friend request`;

      saveNotifications(
        notifications.map((n) =>
          n.id === notification.id
            ? {
                ...n,
                type: "friend_declined",
                message,
                handled: true,
                isRead: true,
              }
            : n,
        ),
      );
    } catch (err) {
      setError(err?.message || "Failed to decline friend request.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          mt: 8,
        }}
      >
        <CircularProgress sx={{ color: ACCENT }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        maxWidth: 650,
        mx: "auto",
        mt: 4,
        mb: 5,
        px: 3,
        py: 3,
        backgroundColor: "rgba(14, 14, 44, 0.97)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 4,
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
        color: "white",
      }}
    >
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: "white" }}>
        Notifications
      </Typography>

      {error && (
        <Typography sx={{ color: "#ff8a80", mb: 2 }}>{error}</Typography>
      )}

      {notifications.length === 0 ? (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <Typography variant="body1" sx={{ color: "gray" }}>
            No notifications yet
          </Typography>
        </Box>
      ) : (
        <List sx={{ p: 0 }}>
          {notifications.map((n, index) => {
            const style = typeStyle[n.type] || fallbackStyle;
            const when = formatTimestamp(n.createdAt);

            return (
              <React.Fragment key={n.id}>
                <ListItem
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 2,
                    px: 2,
                    py: 2,
                    borderRadius: 3,
                    backgroundColor: n.isRead
                      ? "transparent"
                      : "rgba(79, 188, 144, 0.1)",
                    borderLeft: n.isRead
                      ? "3px solid transparent"
                      : `3px solid ${ACCENT}`,
                    transition: "background-color 0.2s ease",
                    "&:hover": {
                      backgroundColor: n.isRead
                        ? "rgba(255, 255, 255, 0.06)"
                        : "rgba(79, 188, 144, 0.16)",
                    },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 44,
                      height: 44,
                      flexShrink: 0,
                      backgroundColor: style.bg,
                      color: style.color,
                    }}
                  >
                    {style.icon}
                  </Avatar>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Typography sx={{ fontWeight: 600, color: "white" }}>
                        {style.title}
                      </Typography>

                      {when && (
                        <Typography
                          variant="caption"
                          sx={{ color: "gray", flexShrink: 0 }}
                        >
                          {when}
                        </Typography>
                      )}
                    </Box>

                    <Typography
                      variant="body2"
                      sx={{
                        color: "#c8c8e0",
                        wordBreak: "break-word",
                        cursor: [
                          "mention",
                          "comment",
                          "friend_request",
                          "friend_accepted",
                          "friend_declined",
                        ].includes(n.type)
                          ? "pointer"
                          : "default",
                        "&:hover": {
                          color: ACCENT,
                          textDecoration: "underline",
                        },
                      }}
                      onClick={() => {
                        if (
                          ["mention", "comment"].includes(n.type) &&
                          n.postId
                        ) {
                          navigate(`/post/${n.postId}/comments`, {
                            state: { commentId: n.commentId },
                          });
                        } else if (
                          [
                            "friend_request",
                            "friend_accepted",
                            "friend_declined",
                          ].includes(n.type) &&
                          n.senderUsername
                        ) {
                          navigate(`/profile/${n.senderUsername}`);
                        }
                      }}
                    >
                      {n.message}
                    </Typography>

                    {n.type === "friend_request" &&
                      n.friendRequestId &&
                      !n.handled && (
                        <Box sx={{ display: "flex", gap: 1, mt: 1.5 }}>
                          <Button
                            size="small"
                            variant="contained"
                            disabled={busyId === n.id}
                            onClick={() => handleAccept(n)}
                            sx={{
                              textTransform: "none",
                              borderRadius: 2,
                              px: 2,
                              fontWeight: 600,
                              backgroundColor: ACCENT,
                              color: "#0e0e2c",
                              "&:hover": {
                                backgroundColor: ACCENT_DARK,
                              },
                            }}
                          >
                            Accept
                          </Button>

                          <Button
                            size="small"
                            variant="outlined"
                            disabled={busyId === n.id}
                            onClick={() => handleDecline(n)}
                            sx={{
                              textTransform: "none",
                              borderRadius: 2,
                              px: 2,
                              fontWeight: 600,
                              color: "#ff8a80",
                              borderColor: "rgba(255, 138, 128, 0.6)",
                              "&:hover": {
                                borderColor: "#ff8a80",
                                backgroundColor: "rgba(255, 138, 128, 0.1)",
                              },
                            }}
                          >
                            Decline
                          </Button>
                        </Box>
                      )}
                  </Box>
                </ListItem>

                {index < notifications.length - 1 && (
                  <Divider
                    sx={{
                      ml: 8,
                      borderColor: "rgba(255, 255, 255, 0.1)",
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </List>
      )}
    </Box>
  );
};

export default Notifications;
