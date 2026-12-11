import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  Avatar,
  Alert,
  CircularProgress,
} from "@mui/material";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { useSocket } from "../context/SocketContext";
import FriendButton from "../components/friendButton";
import MatchVideo from "../components/matchVideo";
import {
  getFriendStatus,
  acceptFriendRequest,
  declineFriendRequest,
} from "../utils/api";
import { setFriendStatus } from "../store/friendSlice";
import { displayName } from "../utils/dmFormat";

// Shared across mounts on purpose. React StrictMode / hot reload unmounts and
// immediately remounts the page; we only tell the server "leave" if the page
// is still gone a moment later.
let pendingLeaveTimer = null;

const MatchPage = () => {
  const { socket } = useSocket();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState(null);
  const [status, setStatus] = useState("Connecting to server...");
  const [notice, setNotice] = useState("");
  const [matchBlocked, setMatchBlocked] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Video session for the current match (set automatically on match).
  const [videoSession, setVideoSession] = useState(null);

  const typingTimeout = useRef(null);
  const matchedRoomRef = useRef(null);

  const partnerRef = useRef(null);
  const friendStatusVersion = useRef(0);

  const [reveal, setReveal] = useState({
    available: false,
    status: "none",
    partner: null,
  });

  const [revealError, setRevealError] = useState("");
  const [friendInfo, setFriendInfo] = useState(null);

  // Read the current partner's friendship status from Redux.
  const reduxFriendStatus = useSelector((state) =>
    reveal.partner?.id ? state.friends.relations[reveal.partner.id] : undefined,
  );

  // Keep the latest partner available to stable socket listeners.
  partnerRef.current = reveal.partner;

  // --------------------------------
  // FRIEND STATUS
  // --------------------------------

  const updateFriendStatus = useCallback(
    (userId, status, requestId = null) => {
      if (!userId) return;

      friendStatusVersion.current += 1;

      setFriendInfo({ status, requestId });

      dispatch(
        setFriendStatus({
          userId,
          status,
        }),
      );
    },
    [dispatch],
  );

  // --------------------------------
  // REMOVE REQUEST POPUP WHEN FRIENDS
  // --------------------------------

  useEffect(() => {
    if (reduxFriendStatus !== "friends" || !reveal.partner?.username) {
      return;
    }

    const partnerUsername = reveal.partner.username;

    setMessages((previous) =>
      previous.filter(
        (msg) =>
          !(msg.friendRequestId && msg.senderUsername === partnerUsername),
      ),
    );
  }, [reduxFriendStatus, reveal.partner?.username]);

  // --------------------------------
  // RESET CHAT
  // --------------------------------

  const resetChat = useCallback(() => {
    setMessages([]);
    setInput("");
    setIsTyping(false);

    // Unmounting MatchVideo disconnects from the LiveKit room.
    setVideoSession(null);

    setReveal({
      available: false,
      status: "none",
      partner: null,
    });

    setRevealError("");
    setFriendInfo(null);

    partnerRef.current = null;

    friendStatusVersion.current += 1;

    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
      typingTimeout.current = null;
    }
  }, []);

  // --------------------------------
  // JOIN A MATCH
  // --------------------------------

  const handleMatched = useCallback(
    (newRoom) => {
      if (!socket || !newRoom || matchedRoomRef.current === newRoom) return;

      matchedRoomRef.current = newRoom;

      setMatchBlocked(false);
      setRoom(newRoom);
      setStatus("Connected!");
      setNotice("");
      resetChat();

      // Start video automatically as soon as we are matched.
      socket.emit("video:token", { room: newRoom }, (res) => {
        // Ignore the result if this match already ended while waiting.
        if (matchedRoomRef.current !== newRoom) return;

        if (res && res.ok) {
          setVideoSession({
            serverUrl: res.serverUrl,
            token: res.token,
          });
        } else {
          setNotice(
            (res && res.error) || "Video unavailable. Text chat still works.",
          );
        }
      });

      console.log("Matched in room:", newRoom);
    },
    [socket, resetChat],
  );

  // --------------------------------
  // MATCHMAKING
  // --------------------------------

  useEffect(() => {
    if (!socket) return;

    // The page came back right after unmounting (StrictMode / hot reload):
    // cancel the pending "leave" so a fresh match isn't torn down.
    if (pendingLeaveTimer) {
      clearTimeout(pendingLeaveTimer);
      pendingLeaveTimer = null;
    }

    const onConnect = () => {
      setConnected(true);
      setMatchBlocked(false);
      setStatus("Finding someone...");
      socket.emit("find-match");
    };

    const onDisconnect = () => {
      setConnected(false);
      setRoom(null);
      matchedRoomRef.current = null;
      setMatchBlocked(false);
      setStatus("Disconnected. Trying to reconnect...");
      resetChat();
    };

    const onWaiting = () => {
      setRoom(null);
      matchedRoomRef.current = null;
      setMatchBlocked(false);
      setStatus("Looking for someone to talk to...");
    };

    // Another tab in this browser already owns matchmaking.
    const onAlreadyActive = () => {
      setRoom(null);
      matchedRoomRef.current = null;
      setMatchBlocked(true);
      setStatus("Matchmaking already active in another tab.");
      setNotice(
        "You're already searching or chatting in another tab in this browser. Return to that tab to continue.",
      );
      resetChat();
    };

    const onMatched = ({ room: newRoom } = {}) => {
      handleMatched(newRoom);
    };

    const onMatchEnded = ({ room: endedRoom, reason } = {}) => {
      // Ignore a late/old "ended" event for a room we are no longer in.
      // Otherwise it would wipe the new match we just joined.
      if (
        endedRoom &&
        matchedRoomRef.current &&
        endedRoom !== matchedRoomRef.current
      ) {
        return;
      }

      matchedRoomRef.current = null;
      setRoom(null);

      resetChat();

      if (reason === "you-next") {
        setNotice("Finding someone new...");
      } else {
        setNotice("Your stranger disconnected. Finding someone new...");
      }

      setStatus("Looking for someone to talk to...");
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("waiting", onWaiting);
    socket.on("match:already-active", onAlreadyActive);
    socket.on("matched", onMatched);
    socket.on("match-ended", onMatchEnded);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("waiting", onWaiting);
      socket.off("match:already-active", onAlreadyActive);
      socket.off("matched", onMatched);
      socket.off("match-ended", onMatchEnded);

      // Leaving this page must end the match on the server too, because the
      // socket lives in SocketProvider and stays connected. It is delayed a
      // little so a quick remount can cancel it (see top of the file).
      if (pendingLeaveTimer) {
        clearTimeout(pendingLeaveTimer);
      }

      pendingLeaveTimer = setTimeout(() => {
        pendingLeaveTimer = null;

        if (socket.connected) {
          socket.emit("leave-match");
        }
      }, 250);

      matchedRoomRef.current = null;

      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
    };
  }, [socket, resetChat, handleMatched]);

  // --------------------------------
  // SAFETY NET: while searching, ask the server if we're actually in a room.
  // Fixes "stuck on Looking" if a "matched" event was ever missed.
  // --------------------------------

  useEffect(() => {
    if (!socket || !connected || room || matchBlocked) return;

    const interval = setInterval(() => {
      socket.emit("match:sync", {}, (res) => {
        if (res && res.room) {
          handleMatched(res.room);
        }
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [socket, connected, room, matchBlocked, handleMatched]);

  // --------------------------------
  // CHAT EVENT LISTENERS
  // --------------------------------

  useEffect(() => {
    if (!socket || !room) return;

    const onChatMessage = ({ message, sender }) => {
      setMessages((previous) => [...previous, { message, sender }]);
      setIsTyping(false);
    };

    const onPartnerTyping = ({ sender }) => {
      if (sender === socket.id) return;

      setIsTyping(true);

      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }

      typingTimeout.current = setTimeout(() => {
        setIsTyping(false);
      }, 7000);
    };

    const onRevealRequested = () => {
      setReveal((previous) => ({
        ...previous,
        available: true,
        status: "requested_by_them",
      }));
    };

    const onRevealAccepted = ({ partner }) => {
      setRevealError("");

      if (partner?.id) {
        updateFriendStatus(partner.id, "none", null);
      }

      setReveal({
        available: true,
        status: "revealed",
        partner,
      });
    };

    const onRevealDeclined = () => {
      setReveal((previous) => ({
        ...previous,
        status: "declined",
      }));
    };

    const onFriendRequestReceived = ({ senderUsername, friendRequestId }) => {
      setMessages((previous) => [
        ...previous,
        {
          type: "system",
          message: `${senderUsername} sent you a friend request.`,
          friendRequestId,
          senderUsername,
          handled: false,
          processing: false,
        },
      ]);

      const partner = partnerRef.current;

      if (partner && partner.username === senderUsername) {
        updateFriendStatus(partner.id, "pending_received", friendRequestId);
      }
    };

    const onFriendRequestResponded = ({ status, userId }) => {
      const partner = partnerRef.current;

      if (!partner || Number(partner.id) !== Number(userId)) {
        return;
      }

      updateFriendStatus(
        partner.id,
        status === "accepted" ? "friends" : "none",
        null,
      );
    };

    socket.on("chat message", onChatMessage);
    socket.on("partner-typing", onPartnerTyping);

    socket.on("reveal:requested", onRevealRequested);
    socket.on("reveal:accepted", onRevealAccepted);
    socket.on("reveal:declined", onRevealDeclined);

    socket.on("friend-request-received", onFriendRequestReceived);
    socket.on("friend-request-responded", onFriendRequestResponded);

    socket.emit("reveal:state", { room }, (state) => {
      if (!state) return;

      if (state.status === "revealed" && state.partner?.id) {
        updateFriendStatus(state.partner.id, "none", null);
      }

      setReveal({
        available: !!state.available,
        status: state.status || "none",
        partner: state.partner || null,
      });
    });

    return () => {
      socket.off("chat message", onChatMessage);
      socket.off("partner-typing", onPartnerTyping);

      socket.off("reveal:requested", onRevealRequested);
      socket.off("reveal:accepted", onRevealAccepted);
      socket.off("reveal:declined", onRevealDeclined);

      socket.off("friend-request-received", onFriendRequestReceived);
      socket.off("friend-request-responded", onFriendRequestResponded);

      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
    };
  }, [socket, room, updateFriendStatus]);

  // --------------------------------
  // LOAD FRIEND STATUS
  // --------------------------------

  useEffect(() => {
    if (reveal.status !== "revealed" || !reveal.partner?.id) {
      return;
    }

    const partnerId = reveal.partner.id;

    updateFriendStatus(partnerId, "none", null);

    const requestVersion = friendStatusVersion.current;
    let cancelled = false;

    getFriendStatus(partnerId)
      .then((data) => {
        if (cancelled || requestVersion !== friendStatusVersion.current) {
          return;
        }

        const updatedInfo = {
          status: data.status || "none",
          requestId: data.requestId || null,
        };

        setFriendInfo(updatedInfo);

        dispatch(
          setFriendStatus({
            userId: partnerId,
            status: updatedInfo.status,
          }),
        );
      })
      .catch((error) => {
        console.error("Could not load friend status:", error);

        if (!cancelled && requestVersion === friendStatusVersion.current) {
          setFriendInfo({
            status: "none",
            requestId: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reveal.status, reveal.partner?.id, updateFriendStatus, dispatch]);

  // --------------------------------
  // RESPOND TO FRIEND REQUEST
  // --------------------------------

  const respondFriendRequest = async (message, accept) => {
    if (!message.friendRequestId || message.processing || message.handled) {
      return;
    }

    setMessages((previous) =>
      previous.map((msg) =>
        msg.friendRequestId === message.friendRequestId
          ? { ...msg, processing: true }
          : msg,
      ),
    );

    try {
      if (accept) {
        await acceptFriendRequest(message.friendRequestId);

        const partner = partnerRef.current;

        if (partner && partner.username === message.senderUsername) {
          updateFriendStatus(partner.id, "friends", null);
        }
      } else {
        await declineFriendRequest(message.friendRequestId);

        const partner = partnerRef.current;

        if (partner && partner.username === message.senderUsername) {
          updateFriendStatus(partner.id, "none", null);
        }
      }

      const confirmation = {
        type: "system",
        message: accept
          ? `You accepted ${message.senderUsername}'s friend request.`
          : `You declined ${message.senderUsername}'s friend request.`,
        temporary: true,
        id: `friend-response-${message.friendRequestId}`,
      };

      setMessages((previous) => [
        ...previous.filter(
          (msg) => msg.friendRequestId !== message.friendRequestId,
        ),
        confirmation,
      ]);

      setTimeout(() => {
        setMessages((previous) =>
          previous.filter((msg) => msg.id !== confirmation.id),
        );
      }, 4000);
    } catch (error) {
      console.error("Failed to respond to friend request:", error);

      setMessages((previous) =>
        previous.map((msg) =>
          msg.friendRequestId === message.friendRequestId
            ? { ...msg, processing: false }
            : msg,
        ),
      );
    }
  };

  // --------------------------------
  // CHAT ACTIONS
  // --------------------------------

  const handleInputChange = (e) => {
    const value = e.target.value;

    setInput(value);

    if (!socket || !room) return;

    if (value.trim() !== "") {
      socket.emit("typing", { room });
    } else {
      setIsTyping(false);
    }
  };

  const sendMessage = () => {
    if (!socket || !room || !input.trim()) return;

    socket.emit("chat message", {
      room,
      message: input.trim(),
    });

    setInput("");
  };

  const handleNext = () => {
    if (!socket || !room) return;

    setNotice("Finding someone new...");
    socket.emit("next", { room });
  };

  // --------------------------------
  // REVEAL NAMES
  // --------------------------------

  const requestReveal = () => {
    setRevealError("");

    socket.emit("reveal:request", { room }, (res) => {
      if (res && res.ok) {
        setReveal((previous) => ({
          ...previous,
          status: "requested_by_me",
        }));
      } else {
        setRevealError(
          (res && res.error) || "Could not send the reveal request.",
        );
      }
    });
  };

  const respondReveal = (accept) => {
    setRevealError("");

    socket.emit("reveal:respond", { room, accept }, (res) => {
      if (!res || !res.ok) {
        setRevealError(
          (res && res.error) || "Could not respond to the reveal request.",
        );
      } else if (!accept) {
        setReveal((previous) => ({
          ...previous,
          status: "declined",
        }));
      }
    });
  };

  const partnerLabel = reveal.partner
    ? displayName(reveal.partner)
    : "Stranger";

  // --------------------------------
  // REVEAL PANEL
  // --------------------------------

  const revealPanel = () => {
    if (!reveal.available) return null;

    let body = null;

    if (reveal.status === "none") {
      body = (
        <>
          <Typography variant="body2" sx={{ flexGrow: 1 }}>
            You're both logged in. Want to reveal who you are?
          </Typography>

          <Button
            variant="outlined"
            size="small"
            onClick={requestReveal}
            sx={{ color: "#4fbc90", borderColor: "#4fbc90" }}
          >
            Reveal names
          </Button>
        </>
      );
    } else if (reveal.status === "requested_by_me") {
      body = (
        <Typography variant="body2" sx={{ fontStyle: "italic" }}>
          Reveal request sent. Waiting for the stranger to accept...
        </Typography>
      );
    } else if (reveal.status === "requested_by_them") {
      body = (
        <>
          <Typography variant="body2" sx={{ flexGrow: 1 }}>
            The stranger wants to reveal names with you.
          </Typography>

          <Button
            variant="contained"
            size="small"
            onClick={() => respondReveal(true)}
            sx={{
              bgcolor: "#4fbc90",
              color: "#0e0e2c",
              "&:hover": { bgcolor: "#3fa87e" },
            }}
          >
            Accept
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="inherit"
            onClick={() => respondReveal(false)}
          >
            Decline
          </Button>
        </>
      );
    } else if (reveal.status === "declined") {
      body = (
        <Typography variant="body2" sx={{ color: "#aaa" }}>
          Names stay hidden. You can keep chatting anonymously.
        </Typography>
      );
    } else if (reveal.status === "revealed" && reveal.partner) {
      const p = reveal.partner;

      body = (
        <>
          <Avatar
            src={p.avatarUrl || undefined}
            onClick={() =>
              window.open(
                `/profile/${p.username}`,
                "_blank",
                "noopener,noreferrer",
              )
            }
            sx={{
              width: 40,
              height: 40,
              cursor: "pointer",
            }}
          >
            {displayName(p)[0]}
          </Avatar>

          <Box sx={{ flexGrow: 1, minWidth: 120 }}>
            <Typography variant="subtitle2">{displayName(p)}</Typography>

            <Typography variant="caption" sx={{ color: "#aaa" }}>
              @{p.username}
            </Typography>
          </Box>

          {friendInfo && (
            <FriendButton
              key={`${p.id}-${friendInfo.status}-${friendInfo.requestId}`}
              userId={p.id}
              requestId={friendInfo.requestId}
              initialStatus={friendInfo.status}
            />
          )}

          <Button
            component="a"
            href={`/profile/${p.username}`}
            target="_blank"
            rel="noopener noreferrer"
            size="small"
            color="inherit"
            variant="outlined"
          >
            Open profile
          </Button>
        </>
      );
    }

    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2,
          p: 1.5,
          bgcolor: "#1e1e3f",
          border: "1px solid #4fbc90",
          borderRadius: 2,
        }}
      >
        {body}

        {revealError && (
          <Alert
            severity="error"
            sx={{ width: "100%" }}
            onClose={() => setRevealError("")}
          >
            {revealError}
          </Alert>
        )}
      </Box>
    );
  };

  // --------------------------------
  // SEARCHING SCREEN
  // --------------------------------

  // Same full-screen behaviour as the chat screen on phones and tablets
  const fullScreen = {
    position: { xs: "fixed", lg: "static" },
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2001,
    height: { xs: "100dvh", lg: "100vh" },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    px: 2,
    bgcolor: "#0e0e2c",
    color: "#fff",
  };

  if (!socket || !connected) {
    return (
      <Box sx={fullScreen}>
        <CircularProgress color="inherit" />
      </Box>
    );
  }

  if (!room) {
    return (
      // The background stays solid; only the content fades in
      <Box sx={fullScreen}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <Typography variant="h4" sx={{ mb: 2 }}>
            {matchBlocked ? "Already Active" : "Finding Someone"}
          </Typography>

          <Typography variant="body1" sx={{ mb: 4 }}>
            {status}
          </Typography>

          {notice && (
            <Alert
              severity={matchBlocked ? "warning" : "info"}
              sx={{ mb: 3, bgcolor: "#1e1e3f", color: "#fff", maxWidth: 480 }}
            >
              {notice}
            </Alert>
          )}

          {!matchBlocked && <CircularProgress color="inherit" />}

          {matchBlocked && (
            <Button
              sx={{ mt: 2, color: "#4fbc90" }}
              onClick={() => {
                setMatchBlocked(false);
                setNotice("");
                setStatus("Finding someone...");
                socket.emit("find-match");
              }}
            >
              Try again
            </Button>
          )}

          <Button sx={{ mt: 4, color: "#aaa" }} onClick={() => navigate("/")}>
            Leave matchmaking
          </Button>
        </motion.div>
      </Box>
    );
  }

  // --------------------------------
  // --------------------------------
  // CONNECTED CHAT SCREEN
  // --------------------------------
  // --------------------------------
  // CONNECTED CHAT SCREEN
  // --------------------------------

  const primaryButton = {
    bgcolor: "#4fbc90",
    color: "#0e0e2c",
    fontWeight: "bold",
    "&:hover": { bgcolor: "#3fa87e" },
  };

  return (
    <Box
      sx={{
        // Mobile: full screen, so no outer padding or navbar gets in the way
        position: { xs: "fixed", lg: "static" },
        top: 0,
        left: 0,
        right: 0,
        zIndex: 2001, // above the desktop navbar on tablets
        height: { xs: "100dvh", lg: "100vh" },
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        p: { xs: 0, lg: 2 },
        bgcolor: "#0e0e2c",
        color: "#fff",
      }}
    >
      {/* HEADER */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 1.5, lg: 0 },
          py: { xs: 0.75, lg: 0 },
          mb: { xs: 0, lg: 2 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: { xs: 16, lg: 24 } }}>
            Chatting with {partnerLabel}
          </Typography>
          <Typography
            variant="caption"
            sx={{ color: "#aaa", display: { xs: "none", lg: "block" } }}
          >
            Connected to a stranger
          </Typography>
        </Box>

        <Button variant="contained" onClick={handleNext} sx={primaryButton}>
          Next
        </Button>
      </Box>

      {notice && (
        <Alert
          severity="info"
          sx={{ mb: { xs: 0, lg: 2 }, bgcolor: "#1e1e3f", color: "#fff" }}
          onClose={() => setNotice("")}
        >
          {notice}
        </Alert>
      )}

      {revealPanel()}

      {/* VIDEO: takes most of the screen on mobile */}
      {videoSession && (
        <Box
          sx={{
            flex: { xs: "1 1 0", lg: "0 0 auto" },
            minHeight: 0,
            "@media (max-width: 1199.95px)": {
              "& > *": { width: "100%", height: "100%", margin: 0 },
              "& video": {
                width: "100% !important",
                height: "100% !important",
                objectFit: "cover",
              },
            },
          }}
        >
          <MatchVideo
            serverUrl={videoSession.serverUrl}
            token={videoSession.token}
          />
        </Box>
      )}

      {/* CHAT: small strip on mobile when video is on */}
      <Box
        sx={{
          flex: {
            xs: videoSession ? "0 0 24%" : "1 1 0",
            sm: videoSession ? "0 0 18%" : "1 1 0",
            lg: "1 1 0",
          },
          minHeight: 0,
          overflowY: "auto",
          // column-reverse keeps the newest message in view
          display: "flex",
          flexDirection: "column-reverse",
          p: { xs: 1, lg: 2 },
          borderRadius: { xs: 0, lg: 2 },
          bgcolor: "#1e1e3f",
        }}
      >
        <Box sx={{ mb: "auto" }}>
          {messages.map((msg, i) => {
            if (msg.type === "system") {
              return (
                <Box key={i} sx={{ textAlign: "center", mb: 1 }}>
                  <Box
                    sx={{
                      display: "inline-block",
                      maxWidth: "90%",
                      bgcolor: "rgba(79, 188, 144, 0.12)",
                      border: "1px solid rgba(79, 188, 144, 0.35)",
                      borderRadius: 3,
                      px: 2,
                      py: 1,
                    }}
                  >
                    <Typography variant="body2" sx={{ color: "#4fbc90" }}>
                      {msg.message}
                    </Typography>

                    {msg.friendRequestId && !msg.handled && (
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                          gap: 1,
                          mt: 1,
                        }}
                      >
                        <Button
                          size="small"
                          variant="contained"
                          disabled={msg.processing}
                          onClick={() => respondFriendRequest(msg, true)}
                          sx={{ ...primaryButton, textTransform: "none" }}
                        >
                          {msg.processing ? "Please wait..." : "Accept"}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={msg.processing}
                          onClick={() => respondFriendRequest(msg, false)}
                          sx={{
                            color: "#ff8a80",
                            borderColor: "rgba(255, 138, 128, 0.6)",
                            textTransform: "none",
                          }}
                        >
                          Decline
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            }

            const isOwn = msg.sender === socket.id;

            return (
              <Box
                key={i}
                sx={{
                  display: "flex",
                  justifyContent: isOwn ? "flex-end" : "flex-start",
                  mb: 0.75,
                }}
              >
                <Box
                  sx={{
                    maxWidth: { xs: "80%", lg: "70%" },
                    bgcolor: isOwn ? "#4fbc90" : "#2c2c55",
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 2,
                    overflowWrap: "anywhere",
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: "bold" }}>
                    {isOwn ? "You" : partnerLabel}
                  </Typography>
                  <Typography variant="body2">{msg.message}</Typography>
                </Box>
              </Box>
            );
          })}

          {isTyping && (
            <Typography
              variant="caption"
              sx={{ color: "#ccc", fontStyle: "italic" }}
            >
              {partnerLabel} is typing...
            </Typography>
          )}
        </Box>
      </Box>

      {/* INPUT */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          p: 1,
          pb: "calc(8px + env(safe-area-inset-bottom, 0px))",
          mt: { xs: 0, lg: 2 },
          bgcolor: "#1e1e3f",
          borderRadius: { xs: 0, lg: 2 },
        }}
      >
        <TextField
          fullWidth
          size="small"
          value={input}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Type a message..."
          InputProps={{
            sx: {
              bgcolor: "#2c2c55",
              color: "#fff",
              borderRadius: 2,
              "& fieldset": { borderColor: "#4fbc90" },
              "&:hover fieldset": { borderColor: "#4fbc90" },
            },
          }}
        />
        <Button variant="contained" onClick={sendMessage} sx={primaryButton}>
          Send
        </Button>
      </Box>
    </Box>
  );
};;

export default MatchPage;