import React, { useEffect, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Typography,
  Tooltip,
} from "@mui/material";

import MoreVertIcon from "@mui/icons-material/MoreVert";
import VideocamIcon from "@mui/icons-material/Videocam";

import { useNavigate } from "react-router-dom";
import { displayName } from "../../utils/dmFormat";
import { startVideoCall, cancelVideoCall } from "../../utils/api";
import { useSocket } from "../../context/SocketContext";

const ConversationHeader = ({
  otherUser,
  conversationId,
  onBack,
  onDeleteConversation,
  deletingConversation,
}) => {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [startingCall, setStartingCall] = useState(false);
  const [calling, setCalling] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const navigate = useNavigate();
const { outgoingCall, setOutgoingCall } = useSocket();

  const handleClose = () => setMenuAnchor(null);

  const handleDelete = () => {
    handleClose();
    onDeleteConversation();
  };

  // Start an outgoing call.

const handleVideoCall = async () => {
  try {
    setStartingCall(true);

    const data = await startVideoCall(conversationId);

    setOutgoingCall(data.call);
    navigate(`/video-call/${data.call.id}`);
  } catch (error) {
    console.error("Start video call error:", error);

    if (error.response?.data?.code === "USER_BUSY") {
      alert(error.response.data.message);
    } else {
      alert(
        error.response?.data?.message ||
          error.message ||
          "Could not start video call.",
      );
    }
  } finally {
    setStartingCall(false);
  }
};

  // Cancel an outgoing call while it is ringing.
  const handleCancelCall = async () => {
    if (!outgoingCall) return;

    try {
      setCancelling(true);

      await cancelVideoCall(outgoingCall.id);

      setOutgoingCall(null);
      setCalling(false);
    } catch (error) {
      console.error("Cancel call error:", error);
      alert(error.message || "Could not cancel the call.");
    } finally {
      setCancelling(false);
    }
  };

  
  // Reset calling state when the call is declined or cancelled.
  useEffect(() => {
    if (!outgoingCall) {
      setCalling(false);
    }
  }, [outgoingCall]);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        p: 2,
        borderBottom: "1px solid #555",
        color: "white",
      }}
    >
      <Button
        color="inherit"
        size="small"
        onClick={onBack}
        aria-label="Back to messages"
      >
        &larr; Back
      </Button>

      <Avatar
        src={otherUser?.avatarUrl}
        alt={displayName(otherUser)}
        onClick={() => {
          if (otherUser?.id) {
            navigate(`/profile/${otherUser.username}`);
          }
        }}
        sx={{
          cursor: "pointer",
        }}
      />

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ lineHeight: 1.2 }}>
          {otherUser ? displayName(otherUser) : "Conversation"}
        </Typography>

        {otherUser && (
          <Typography variant="caption" sx={{ color: "gray" }}>
            @{otherUser.username}
          </Typography>
        )}

        {calling && (
          <Typography
            variant="caption"
            sx={{ display: "block", color: "#4fbc90" }}
          >
            Calling... waiting for answer
          </Typography>
        )}
      </Box>

      {calling ? (
        <Button
          size="small"
          variant="outlined"
          color="error"
          onClick={handleCancelCall}
          disabled={cancelling}
        >
          {cancelling ? "Cancelling..." : "Cancel call"}
        </Button>
      ) : (
        <Tooltip title={startingCall ? "Starting call..." : "Video call"}>
          <span>
            <IconButton
              color="inherit"
              aria-label="Start video call"
              onClick={handleVideoCall}
              disabled={!otherUser || deletingConversation || startingCall}
            >
              <VideocamIcon />
            </IconButton>
          </span>
        </Tooltip>
      )}

      <IconButton
        color="inherit"
        aria-label="Conversation options"
        onClick={(event) => setMenuAnchor(event.currentTarget)}
        disabled={deletingConversation || calling}
      >
        <MoreVertIcon />
      </IconButton>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleClose}
      >
        <MenuItem
          onClick={handleDelete}
          disabled={deletingConversation}
          sx={{ color: "error.main" }}
        >
          Delete conversation
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default ConversationHeader;
