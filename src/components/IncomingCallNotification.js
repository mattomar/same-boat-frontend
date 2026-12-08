import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import { keyframes } from "@mui/system";
import VideocamIcon from "@mui/icons-material/Videocam";
import CallEndIcon from "@mui/icons-material/CallEnd";

import { useSocket } from "../context/SocketContext";
import { acceptVideoCall, declineVideoCall } from "../utils/api";

const slideIn = keyframes`
  from { opacity: 0; transform: translateY(-24px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const pulse = keyframes`
  0%   { box-shadow: 0 0 0 0 rgba(79, 188, 144, 0.55); }
  70%  { box-shadow: 0 0 0 18px rgba(79, 188, 144, 0); }
  100% { box-shadow: 0 0 0 0 rgba(79, 188, 144, 0); }
`;

const shake = keyframes`
  0%, 100% { transform: rotate(0deg); }
  20%      { transform: rotate(-12deg); }
  40%      { transform: rotate(10deg); }
  60%      { transform: rotate(-8deg); }
  80%      { transform: rotate(6deg); }
`;

const CallButton = ({
  title,
  color,
  hoverColor,
  onClick,
  disabled,
  children,
}) => (
  <Tooltip title={title} arrow>
    <span>
      <IconButton
        onClick={onClick}
        disabled={disabled}
        sx={{
          width: 56,
          height: 56,
          bgcolor: color,
          color: "#fff",
          "&:hover": { bgcolor: hoverColor },
          "&.Mui-disabled": { bgcolor: color, color: "#fff", opacity: 0.5 },
        }}
      >
        {children}
      </IconButton>
    </span>
  </Tooltip>
);

const IncomingCallNotification = () => {
  const { incomingCall, setIncomingCall, dismissIncomingCall } = useSocket();

  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [hiddenCallId, setHiddenCallId] = useState(null);

  if (!incomingCall) return null;

  // Never display a call that has already been dismissed.
  if (String(incomingCall.id) === String(hiddenCallId)) {
    return null;
  }

  const handleAccept = async () => {
    if (loading) return;

    const callId = incomingCall.id;

    try {
      setLoading(true);

      const response = await acceptVideoCall(callId);
      console.log("ACCEPT RESPONSE:", response);

      setHiddenCallId(callId);
      dismissIncomingCall(callId);

      navigate(`/video-call/${callId}`);
    } catch (error) {
      console.error("Failed to accept call:", error);
      alert(error.message || "Could not accept the call.");
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    if (loading) return;

    const callId = incomingCall.id;

    // Hide immediately, before making the API request.
    setHiddenCallId(callId);
    setIncomingCall(null);
    dismissIncomingCall(callId);

    try {
      setLoading(true);
      await declineVideoCall(callId);
      console.log("Call declined:", callId);
    } catch (error) {
      console.error("Failed to decline call:", error);
      alert(error.message || "Could not decline the call.");
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <Box
      sx={{
        position: "fixed",
        top: { xs: 12, sm: 24 },
        right: { xs: 12, sm: 24 },
        left: { xs: 12, sm: "auto" },
        width: { xs: "auto", sm: 340 },
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 2,
        borderRadius: 4,
        bgcolor: "rgba(30, 30, 63, 0.96)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(79, 188, 144, 0.45)",
        boxShadow: "0 16px 48px rgba(0, 0, 0, 0.5)",
        color: "#fff",
        animation: `${slideIn} 0.35s ease-out`,
      }}
    >
      {/* Pulsing icon */}
      <Box
        sx={{
          flexShrink: 0,
          width: 52,
          height: 52,
          borderRadius: "50%",
          bgcolor: "#4fbc90",
          color: "#0e0e2c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          animation: `${pulse} 1.5s infinite`,
        }}
      >
        <VideocamIcon sx={{ animation: `${shake} 1.5s infinite` }} />
      </Box>

      {/* Text */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" fontWeight={700} noWrap>
          Incoming video call
        </Typography>

        <Typography variant="body2" sx={{ color: "#aaa" }} noWrap>
          Someone is calling you
        </Typography>
      </Box>

      {/* Buttons */}
      <Box sx={{ display: "flex", gap: 1.5, flexShrink: 0 }}>
        <CallButton
          title="Decline"
          color="#E53945"
          hoverColor="#C62828"
          onClick={handleDecline}
          disabled={loading}
        >
          <CallEndIcon />
        </CallButton>

        <CallButton
          title="Accept"
          color="#4fbc90"
          hoverColor="#3fa87e"
          onClick={handleAccept}
          disabled={loading}
        >
          <VideocamIcon />
        </CallButton>
      </Box>
    </Box>,
    document.body,
  );
};

export default IncomingCallNotification;
