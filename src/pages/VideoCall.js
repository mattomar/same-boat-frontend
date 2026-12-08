import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Typography,
  IconButton,
  Button,
  CircularProgress,
  Avatar,
  Tooltip,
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
  useRemoteParticipants,
  useRoomContext,
  useIsMuted,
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

// --------------------------------
// SHARED STYLES
// --------------------------------

const fullScreen = {
  position: "fixed",
  inset: 0,
  bgcolor: "#0e0e2c",
  color: "#fff",
  overflow: "hidden",
};

const centeredScreen = {
  ...fullScreen,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  p: 3,
  textAlign: "center",
};

const fillVideo = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

// --------------------------------
// ROUND BUTTON (same size for every control)
// --------------------------------

const RoundButton = ({
  title,
  onClick,
  off = false,
  danger = false,
  disabled,
  children,
}) => {
  let bg = "rgba(255,255,255,0.14)";
  let hover = "rgba(255,255,255,0.24)";
  let color = "#fff";

  if (danger) {
    bg = "#E53945";
    hover = "#C62828";
  } else if (off) {
    bg = "#fff";
    hover = "#e6e6e6";
    color = "#0e0e2c";
  }

  return (
    <Tooltip title={title} arrow>
      <span>
        <IconButton
          onClick={onClick}
          disabled={disabled}
          sx={{
            width: 56,
            height: 56,
            bgcolor: bg,
            color,
            "&:hover": { bgcolor: hover },
            "&.Mui-disabled": { bgcolor: bg, color, opacity: 0.6 },
          }}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
};

// --------------------------------
// MUTE BADGE (shows when the other person's mic is off)
// --------------------------------

const RemoteMuteBadge = ({ participant }) => {
  const muted = useIsMuted({
    participant,
    source: Track.Source.Microphone,
  });

  if (!muted) return null;

  return (
    <Box
      sx={{
        position: "absolute",
        left: { xs: 12, sm: 24 },
        bottom: 36,
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1.5,
        py: 0.8,
        borderRadius: 10,
        bgcolor: "rgba(14,14,44,0.8)",
        backdropFilter: "blur(8px)",
        border: "1px solid rgba(229,57,69,0.6)",
        zIndex: 4,
      }}
    >
      <MicOffIcon sx={{ fontSize: 18, color: "#ff6b75" }} />

      <Typography variant="body2">Muted</Typography>
    </Box>
  );
};

// --------------------------------
// RINGING SCREEN (caller waits here)
// --------------------------------

const RingingScreen = ({ cancelling, onCancel }) => {
  const videoRef = useRef(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  // Show your own camera while the phone is ringing.
  useEffect(() => {
    let stream = null;
    let stopped = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setPreviewFailed(true);
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((mediaStream) => {
        if (stopped) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = mediaStream;

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      })
      .catch(() => setPreviewFailed(true));

    // Release the camera so LiveKit can use it after the call is accepted.
    return () => {
      stopped = true;

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <Box sx={fullScreen}>
      {!previewFailed && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ ...fillVideo, transform: "scaleX(-1)" }}
        />
      )}

      {/* Dark overlay so the text is readable */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(rgba(14,14,44,0.55), rgba(14,14,44,0.75))",
        }}
      />

      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          textAlign: "center",
          px: 3,
        }}
      >
        <CircularProgress sx={{ color: "#4fbc90" }} />

        <Typography variant="h4" fontWeight={700}>
          Calling...
        </Typography>

        <Typography sx={{ color: "rgba(255,255,255,0.7)" }}>
          Waiting for the other person to answer
        </Typography>
      </Box>

      <Box
        sx={{
          position: "absolute",
          bottom: 32,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <RoundButton
          title="Cancel call"
          danger
          onClick={onCancel}
          disabled={cancelling}
        >
          <CallEndIcon sx={{ fontSize: 28 }} />
        </RoundButton>
      </Box>
    </Box>
  );
};

// --------------------------------
// PAGE
// --------------------------------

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
      <Box sx={centeredScreen}>
        <CircularProgress sx={{ color: "#4fbc90" }} />
        <Typography>Connecting to Same-Boat...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={centeredScreen}>
        <Typography variant="h5">{error}</Typography>

        <Button
          variant="contained"
          onClick={() => navigate("/messages")}
          sx={{
            bgcolor: "#4fbc90",
            color: "#0e0e2c",
            fontWeight: "bold",
            "&:hover": { bgcolor: "#3fa87e" },
          }}
        >
          Back to messages
        </Button>
      </Box>
    );
  }

  // Caller waits here until the recipient accepts.
  if (callStatus === "ringing") {
    return <RingingScreen cancelling={cancelling} onCancel={handleCancel} />;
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

// --------------------------------
// IN-CALL SCREEN
// --------------------------------

const Placeholder = ({ text }) => (
  <Box
    sx={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      bgcolor: "#1e1e3f",
    }}
  >
    <Avatar sx={{ width: 96, height: 96, bgcolor: "#2c2c55" }}>
      <VideocamOffIcon sx={{ fontSize: 44, color: "#8a8aa8" }} />
    </Avatar>

    <Typography sx={{ color: "#aaa" }}>{text}</Typography>
  </Box>
);

const CallInterface = ({ callId }) => {
  const navigate = useNavigate();
  const room = useRoomContext();

  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } =
    useLocalParticipant();

  const remoteParticipants = useRemoteParticipants();

  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false },
  );

  const remoteParticipant = remoteParticipants[0];
  const hasRemote = Boolean(remoteParticipant);

  const remoteTrack = tracks.find((track) => !track.participant.isLocal);
  const localTrack = tracks.find((track) => track.participant.isLocal);

  const remoteCameraOn = Boolean(
    remoteTrack?.publication && !remoteTrack.publication.isMuted,
  );

  const localCameraOn = Boolean(isCameraEnabled && localTrack?.publication);

  const [elapsed, setElapsed] = useState(0);
  const [hangingUp, setHangingUp] = useState(false);

  // The timer only runs while the other person is in the call.
  useEffect(() => {
    if (!hasRemote) return undefined;

    const interval = setInterval(() => {
      setElapsed((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [hasRemote]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");

    const secs = (seconds % 60).toString().padStart(2, "0");

    return `${mins}:${secs}`;
  };

  const toggleMic = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (error) {
      console.error("Could not toggle microphone:", error);
    }
  };

  const toggleCam = async () => {
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
    } catch (error) {
      console.error("Could not toggle camera:", error);
    }
  };

  const hangUp = useCallback(async () => {
    if (hangingUp) return;

    setHangingUp(true);

    try {
      await endVideoCall(callId);
    } catch (error) {
      console.error("Failed to end call on server:", error);
    } finally {
      await room.disconnect();
      navigate("/messages", { replace: true });
    }
  }, [callId, room, navigate, hangingUp]);

  // Main picture: the other person once they join, otherwise yourself.
  let mainView;

  if (hasRemote) {
    mainView = remoteCameraOn ? (
      <VideoTrack trackRef={remoteTrack} style={fillVideo} />
    ) : (
      <Placeholder text="Their camera is off" />
    );
  } else {
    mainView = localCameraOn ? (
      <VideoTrack
        trackRef={localTrack}
        style={{ ...fillVideo, transform: "scaleX(-1)" }}
      />
    ) : (
      <Placeholder text="Your camera is off" />
    );
  }

  return (
    <Box sx={fullScreen}>
      {/* Main video fills the whole screen */}
      <Box sx={{ position: "absolute", inset: 0 }}>{mainView}</Box>

      {/* Waiting message (only until the other person joins) */}
      {!hasRemote && (
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            px: 3,
            py: 1.5,
            borderRadius: 10,
            bgcolor: "rgba(14,14,44,0.75)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            zIndex: 2,
          }}
        >
          <CircularProgress size={18} sx={{ color: "#4fbc90" }} />
          <Typography variant="body1">
            Waiting for the other person to join...
          </Typography>
        </Box>
      )}

      {/* Header */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          px: 3,
          py: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "linear-gradient(rgba(0,0,0,0.55), transparent)",
          zIndex: 3,
        }}
      >
        <Typography variant="h6" fontWeight={700}>
          Same-Boat
        </Typography>

        <Box
          sx={{
            px: 2,
            py: 0.8,
            borderRadius: 10,
            bgcolor: "rgba(14,14,44,0.7)",
            backdropFilter: "blur(8px)",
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
              bgcolor: hasRemote ? "#4fbc90" : "#F0A43A",
            }}
          />

          <Typography variant="body2">
            {hasRemote ? "Connected" : "Waiting..."}
          </Typography>

          {hasRemote && (
            <Typography variant="body2" sx={{ color: "#aaa" }}>
              {formatTime(elapsed)}
            </Typography>
          )}
        </Box>
      </Box>

      {/* The other person's mute badge */}
      {remoteParticipant && <RemoteMuteBadge participant={remoteParticipant} />}

      {/* Your small preview (only once the other person is in the call) */}
      {hasRemote && (
        <Box
          sx={{
            position: "absolute",
            right: { xs: 12, sm: 24 },
            bottom: 112,
            width: { xs: 100, sm: 180 },
            aspectRatio: "3 / 4",
            bgcolor: "#1e1e3f",
            borderRadius: 3,
            overflow: "hidden",
            border: "2px solid rgba(255,255,255,0.2)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.45)",
            zIndex: 3,
          }}
        >
          {localCameraOn ? (
            <VideoTrack
              trackRef={localTrack}
              style={{ ...fillVideo, transform: "scaleX(-1)" }}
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
              <VideocamOffIcon sx={{ fontSize: 32, color: "#8a8aa8" }} />
            </Box>
          )}

          <Typography
            sx={{
              position: "absolute",
              left: 6,
              bottom: 6,
              px: 1,
              borderRadius: 1,
              fontSize: 12,
              bgcolor: "rgba(14,14,44,0.7)",
            }}
          >
            You
          </Typography>

          {/* Your own mic is muted */}
          {!isMicrophoneEnabled && (
            <Box
              sx={{
                position: "absolute",
                top: 6,
                right: 6,
                width: 26,
                height: 26,
                borderRadius: "50%",
                bgcolor: "#E53945",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MicOffIcon sx={{ fontSize: 16, color: "#fff" }} />
            </Box>
          )}
        </Box>
      )}

      {/* Controls: one floating pill, all buttons the same size */}
      <Box
        sx={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 2,
          px: 3,
          py: 1.5,
          borderRadius: 10,
          bgcolor: "rgba(30,30,63,0.85)",
          backdropFilter: "blur(12px)",
          zIndex: 4,
        }}
      >
        <RoundButton
          title={isMicrophoneEnabled ? "Mute" : "Unmute"}
          off={!isMicrophoneEnabled}
          onClick={toggleMic}
        >
          {isMicrophoneEnabled ? <MicIcon /> : <MicOffIcon />}
        </RoundButton>

        <RoundButton
          title={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
          off={!isCameraEnabled}
          onClick={toggleCam}
        >
          {isCameraEnabled ? <VideocamIcon /> : <VideocamOffIcon />}
        </RoundButton>

        <RoundButton
          title="End call"
          danger
          onClick={hangUp}
          disabled={hangingUp}
        >
          <CallEndIcon sx={{ fontSize: 28 }} />
        </RoundButton>
      </Box>
    </Box>
  );
};

export default VideoCall;
