import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Typography,
  IconButton,
  Button,
  CircularProgress,
  Avatar,
} from "@mui/material";

import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";

import {
  LiveKitRoom,
  RoomAudioRenderer,
  useTracks,
  useLocalParticipant,
  useRoomContext,
  VideoTrack,
} from "@livekit/components-react";

import { Track } from "livekit-client";
import {
  getVideoCallToken,
  getVideoCall,
  cancelVideoCall,
  endVideoCall,
} from "../utils/api";
import { getDmSocket } from "../utils/dmSocket";


const VideoCall = () => {
  const { callId } = useParams();
  const navigate = useNavigate();

  const [callData, setCallData] = useState(null);
  const [callStatus, setCallStatus] = useState("ringing");
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timeoutId;

    const checkCall = async () => {
      try {
        const result = await getVideoCall(callId);
        const call = result.call;

        if (cancelled) return;

        setCallStatus(call.status);

        if (call.status === "accepted") {
          setLoading(true);

          const data = await getVideoCallToken(callId);

          if (!cancelled) {
            setCallData(data);
            setLoading(false);
          }

          return;
        }

        if (
          ["declined", "cancelled", "ended", "missed"].includes(call.status)
        ) {
          const messages = {
            declined: "The other person declined your call.",
            cancelled: "This call was cancelled.",
            ended: "This call has ended.",
            missed: "There was no answer.",
          };

          setError(messages[call.status]);
          setLoading(false);
          return;
        }

        // Still ringing. Check again shortly.
        setLoading(false);
        timeoutId = setTimeout(checkCall, 1500);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not retrieve call status.");
          setLoading(false);
        }
      }
    };
    

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    checkCall();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [callId, navigate]);

  useEffect(() => {
    const dmSocket = getDmSocket();

    if (!dmSocket) {
      console.error("DM socket is not available.");
      return;
    }

    const handleCallEnded = (data) => {
      if (String(data?.call?.id) !== String(callId)) {
        return;
      }

      console.log("This call was ended by a participant.");

      navigate("/messages", { replace: true });
    };

    dmSocket.on("video-call:ended", handleCallEnded);

    return () => {
      dmSocket.off("video-call:ended", handleCallEnded);
    };
  }, [callId, navigate]);

  const handleCancel = async () => {
    try {
      setCancelling(true);
      await cancelVideoCall(callId);
      navigate("/messages", { replace: true });
    } catch (err) {
      console.error("Cancel call error:", err);
      alert(err.message || "Could not cancel the call.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          height: "100vh",
          bgcolor: "#101114",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 2,
        }}
      >
        <CircularProgress sx={{ color: "#3797F0" }} />
        <Typography>Connecting to Same-Boat...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        sx={{
          height: "100vh",
          bgcolor: "#101114",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 2,
          p: 3,
        }}
      >
        <Typography variant="h5">{error}</Typography>
        <Button variant="contained" onClick={() => navigate("/messages")}>
          Back to messages
        </Button>
      </Box>
    );
  }

  // Caller waits here until the recipient accepts.
  if (callStatus === "ringing") {
    return (
      <Box
        sx={{
          height: "100vh",
          bgcolor: "#101114",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 2,
        }}
      >
        <CircularProgress sx={{ color: "#4fbc90" }} />

        <Typography variant="h5">Calling...</Typography>

        <Typography color="gray">
          Waiting for the other person to answer
        </Typography>

        <Button
          variant="contained"
          color="error"
          disabled={cancelling}
          onClick={handleCancel}
        >
          {cancelling ? "Cancelling..." : "Cancel call"}
        </Button>
      </Box>
    );
  }

  if (!callData) return null;

  return (
    <LiveKitRoom
      token={callData.token}
      serverUrl={callData.serverUrl}
      connect={true}
      audio={true}
      video={true}
      onDisconnected={() => navigate("/messages", { replace: true })}
    >
      <RoomAudioRenderer />
      <CallInterface callId={callId} />
    </LiveKitRoom>
  );
};


const CallInterface = ({ callId }) => {
  const navigate = useNavigate();
  const room = useRoomContext();

  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    toggleMicrophone,
    toggleCamera,
  } = useLocalParticipant();

  const tracks = useTracks([Track.Source.Camera], { onlySubscribed: false });

  const remoteTrack = tracks.find((track) => !track.participant.isLocal);

  const localTrack = tracks.find((track) => track.participant.isLocal);

  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");

    const secs = (seconds % 60).toString().padStart(2, "0");

    return `${mins}:${secs}`;
  };

const hangUp = useCallback(async () => {
  try {
    await endVideoCall(callId);
  } catch (error) {
    console.error("Failed to end call on server:", error);
  } finally {
    await room.disconnect();
    navigate("/messages", { replace: true });
  }
}, [callId, room, navigate]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#101114",
        color: "white",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 3,
          py: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 2,
        }}
      >
        <Typography variant="h6" fontWeight={700}>
          Same-Boat
        </Typography>

        <Box
          sx={{
            px: 2,
            py: 1,
            borderRadius: 10,
            bgcolor: "rgba(255,255,255,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: remoteTrack ? "#4CAF50" : "#F0A43A",
            }}
          />

          <Typography variant="body2">
            {remoteTrack ? "Connected" : "Waiting for someone..."}
          </Typography>

          <Typography variant="body2" color="gray">
            {formatTime(elapsed)}
          </Typography>
        </Box>
      </Box>

      {/* Main video */}
      <Box
        sx={{
          flex: 1,
          px: { xs: 1, sm: 3 },
          pb: 14,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
        }}
      >
        <Box
          sx={{
            width: "100%",
            height: "100%",
            maxHeight: "calc(100vh - 150px)",
            borderRadius: { xs: 2, sm: 4 },
            bgcolor: "#1c1c22",
            overflow: "hidden",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {remoteTrack ? (
            <VideoTrack
              trackRef={remoteTrack}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          ) : (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Avatar
                sx={{
                  width: 100,
                  height: 100,
                  bgcolor: "#30303a",
                  fontSize: 40,
                }}
              >
                ?
              </Avatar>

              <Typography variant="h6">Waiting for the other person</Typography>

              <Typography color="gray">
                They'll appear here when they join.
              </Typography>
            </Box>
          )}

          {/* Local video preview */}
          <Box
            sx={{
              position: "absolute",
              right: { xs: 12, sm: 24 },
              bottom: { xs: 12, sm: 24 },
              width: { xs: 110, sm: 200 },
              aspectRatio: "3 / 4",
              bgcolor: "#25252c",
              borderRadius: 3,
              overflow: "hidden",
              border: "2px solid rgba(255,255,255,0.15)",
              boxShadow: "0 8px 30px rgba(0,0,0,0.4)",
            }}
          >
            {localTrack && isCameraEnabled ? (
              <VideoTrack
                trackRef={localTrack}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scaleX(-1)",
                }}
              />
            ) : (
              <Box
                sx={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <VideocamOffIcon sx={{ fontSize: 35, color: "gray" }} />
              </Box>
            )}

            <Typography
              sx={{
                position: "absolute",
                bottom: 8,
                left: 8,
                bgcolor: "rgba(0,0,0,0.5)",
                px: 1,
                py: 0.3,
                borderRadius: 1,
                fontSize: 12,
              }}
            >
              You
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Call controls */}
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          py: 2.5,
          display: "flex",
          justifyContent: "center",
          gap: { xs: 2, sm: 3 },
          alignItems: "center",
          bgcolor: "rgba(16,17,20,0.9)",
          backdropFilter: "blur(12px)",
        }}
      >
        <ControlButton
          active={isMicrophoneEnabled}
          onClick={toggleMicrophone}
          icon={isMicrophoneEnabled ? <MicIcon /> : <MicOffIcon />}
          label={isMicrophoneEnabled ? "Mute" : "Unmute"}
        />

        <ControlButton
          active={isCameraEnabled}
          onClick={toggleCamera}
          icon={isCameraEnabled ? <VideocamIcon /> : <VideocamOffIcon />}
          label={isCameraEnabled ? "Camera off" : "Camera on"}
        />

        <IconButton
          onClick={hangUp}
          sx={{
            width: 64,
            height: 64,
            bgcolor: "#E53945",
            color: "white",
            "&:hover": {
              bgcolor: "#C62828",
            },
          }}
        >
          <CallEndIcon sx={{ fontSize: 30 }} />
        </IconButton>
      </Box>
    </Box>
  );
};

const ControlButton = ({ active, onClick, icon, label }) => (
  <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.7 }}>
    <IconButton
      onClick={onClick}
      sx={{
        width: 54,
        height: 54,
        bgcolor: active ? "#303039" : "#484850",
        color: "white",
        "&:hover": {
          bgcolor: active ? "#41414a" : "#5a5a62",
        },
      }}
    >
      {icon}
    </IconButton>

    <Typography variant="caption" color="gray">
      {label}
    </Typography>
  </Box>
);

export default VideoCall;