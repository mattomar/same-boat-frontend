import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PhoneMissedIcon from "@mui/icons-material/PhoneMissed";
import VideocamIcon from "@mui/icons-material/Videocam";
import { formatTimestamp } from "../../utils/dmFormat";

const formatCallDuration = (seconds) => {
  const total = Math.max(0, Number(seconds) || 0);

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const MessageList = ({
  messages,
  currentUserId,
  loading,
  error,
  onRetry,
  hasMore,
  loadingOlder,
  onLoadOlder,
  onDeleteMessage,
  deletingId,
  bottomRef,
}) => {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const handleMenuOpen = (event, messageId) => {
    setMenuAnchor(event.currentTarget);
    setSelectedMessage(messageId);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedMessage(null);
  };

  const handleMenuDelete = () => {
    const messageId = selectedMessage;
    handleMenuClose();

    if (messageId !== null) {
      onDeleteMessage(messageId);
    }
  };

  const bubble = (mine) => ({
    maxWidth: "75%",
    px: 1.5,
    py: 1,
    borderRadius: 3,
    color: "white",
    wordBreak: "break-word",
    whiteSpace: "pre-wrap",
    background: mine ? "rgba(0, 229, 255, 0.18)" : "rgba(255, 255, 255, 0.08)",
    border: mine
      ? "1px solid rgba(0, 229, 255, 0.6)"
      : "1px solid rgba(255, 255, 255, 0.15)",
    boxShadow: mine ? "0 0 8px rgba(0, 229, 255, 0.35)" : "none",
  });

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box textAlign="center" py={4}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>

        <Button variant="outlined" color="inherit" onClick={onRetry}>
          Retry
        </Button>
      </Box>
    );
  }

  return (
    <>
      {hasMore && (
        <Button
          size="small"
          color="inherit"
          onClick={onLoadOlder}
          disabled={loadingOlder}
          sx={{ alignSelf: "center" }}
        >
          {loadingOlder ? "Loading..." : "Load older messages"}
        </Button>
      )}

      {messages.length === 0 && (
        <Typography
          variant="body2"
          sx={{
            color: "gray",
            textAlign: "center",
            py: 4,
          }}
        >
          No messages yet. Say hi!
        </Typography>
      )}

      {messages.map((m) => {
        const mine = Number(m.senderId) === Number(currentUserId);
        const deleted = Boolean(m.deletedAt);

        // Call history entries
        if (m.type === "missed_call" || m.type === "video_call") {
          const missed = m.type === "missed_call";

          return (
            <Box
              key={m.id}
              sx={{
                display: "flex",
                justifyContent: mine ? "flex-end" : "flex-start",
                width: "100%",
                py: 0.75,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.25,
                  px: 2,
                  py: 1,
                  borderRadius: 3,
                  backgroundColor: "rgba(255,255,255,0.055)",
                  border: "1px solid rgba(255,255,255,0.09)",
                  maxWidth: "85%",
                }}
              >
                {missed ? (
                  <PhoneMissedIcon sx={{ color: "#ff6b6b", fontSize: 21 }} />
                ) : (
                  <VideocamIcon sx={{ color: "#66bb6a", fontSize: 21 }} />
                )}

                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: missed ? "#ff8585" : "white",
                      fontWeight: 600,
                    }}
                  >
                    {missed ? "Missed video call" : "Video call"}
                  </Typography>

                  {!missed && (
                    <Typography variant="caption" sx={{ color: "gray" }}>
                      {formatCallDuration(m.callDurationSeconds)}
                    </Typography>
                  )}

                  <Typography
                    variant="caption"
                    display="block"
                    sx={{ color: "gray" }}
                  >
                    {formatTimestamp(m.createdAt)}
                  </Typography>
                </Box>
              </Box>
            </Box>
          );
        }

        // Regular messages
        return (
          <Box
            key={m.id}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: mine ? "flex-end" : "flex-start",
              width: "100%",
              "&:hover .message-menu-button": {
                opacity: 1,
              },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                maxWidth: "100%",
              }}
            >
              {mine && !deleted && (
                <IconButton
                  className="message-menu-button"
                  size="small"
                  aria-label="Message options"
                  onClick={(event) => handleMenuOpen(event, m.id)}
                  sx={{
                    color: "gray",
                    opacity: { xs: 1, sm: 0 },
                    transition: "opacity 0.2s",
                    "&:hover": {
                      color: "white",
                      backgroundColor: "rgba(255,255,255,0.1)",
                    },
                  }}
                >
                  <MoreVertIcon fontSize="small" />
                </IconButton>
              )}

              <Box
                sx={{
                  ...bubble(mine),
                  ...(deleted && {
                    color: "gray",
                    fontStyle: "italic",
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    boxShadow: "none",
                  }),
                }}
              >
                {deleted ? "This message was deleted." : m.text}
              </Box>
            </Box>

            <Typography
              variant="caption"
              sx={{
                color: "gray",
                mt: 0.25,
                mr: mine ? 0.5 : 0,
              }}
            >
              {formatTimestamp(m.createdAt)}
            </Typography>
          </Box>
        );
      })}

      <div ref={bottomRef} />

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem
          onClick={handleMenuDelete}
          disabled={deletingId !== null}
          sx={{ color: "error.main" }}
        >
          Delete message
        </MenuItem>
      </Menu>
    </>
  );
};

export default MessageList;
