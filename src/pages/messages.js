import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";

import UserSearch from "../components/userSearch";
import useDmEvents from "../hooks/useDmEvents";

import {
  acceptMessageRequest,
  declineMessageRequest,
  getConversations,
  getIncomingMessageRequests,
  getOutgoingMessageRequests,
} from "../utils/api";

import {
  fetchInitialAppData,
  setConversations,
  setIncomingRequests,
  setOutgoingRequests,
} from "../appDataSlice";

import { displayName, formatTimestamp } from "../utils/dmFormat";

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const panelSx = {
  mt: 4,
  px: 3,
  py: 3,
  backgroundColor: "#0e0e2c",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: 4,
  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
  color: "white",
};

const rowSx = {
  mb: 1,
  borderRadius: 2,
  backgroundColor: "#171735",
  "&:hover": {
    backgroundColor: "#222247",
  },
};

const statusColor = {
  pending: "warning",
  accepted: "success",
  declined: "error",
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

const Messages = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const currentUserId = Number(localStorage.getItem("userId"));

  const {
    conversations,
    incomingRequests: incoming,
    outgoingRequests: outgoing,
    status,
    error: appDataError,
  } = useSelector((state) => state.appData);

  const [tab, setTab] = useState(0);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [newMessageOpen, setNewMessageOpen] = useState(false);

  // --------------------------------------------------
  // INITIALIZATION
  // AppDataInitializer normally handles this.
  // This is a fallback if Messages mounts before initialization.
  // --------------------------------------------------

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    if (status === "idle" || status === "failed") {
      dispatch(fetchInitialAppData());
    }
  }, [dispatch, navigate, status]);

  // --------------------------------------------------
  // TARGETED REFRESHES
  // Update Redux instead of local component state.
  // --------------------------------------------------

  const refreshConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      dispatch(setConversations(data));
    } catch (err) {
      setError(err?.message || "Could not refresh conversations.");
    }
  }, [dispatch]);

  const refreshIncoming = useCallback(async () => {
    try {
      const data = await getIncomingMessageRequests();
      dispatch(setIncomingRequests(data));
    } catch (err) {
      setError(err?.message || "Could not refresh incoming requests.");
    }
  }, [dispatch]);

  const refreshOutgoing = useCallback(async () => {
    try {
      const data = await getOutgoingMessageRequests();
      dispatch(setOutgoingRequests(data));
    } catch (err) {
      setError(err?.message || "Could not refresh outgoing requests.");
    }
  }, [dispatch]);

  // Refresh all three only when explicitly needed.
  const loadAll = useCallback(async () => {
    try {
      const [c, i, o] = await Promise.all([
        getConversations(),
        getIncomingMessageRequests(),
        getOutgoingMessageRequests(),
      ]);

      dispatch(setConversations(c));
      dispatch(setIncomingRequests(i));
      dispatch(setOutgoingRequests(o));

      setError("");
    } catch (err) {
      setError(err?.message || "Could not load your messages.");
    }
  }, [dispatch]);

  // --------------------------------------------------
  // SOCKET EVENTS
  // --------------------------------------------------

  useDmEvents({
    "dm:conversation:updated": refreshConversations,

    "dm:request:new": refreshIncoming,

    "dm:request:accepted": () => {
      refreshConversations();
      refreshIncoming();
      refreshOutgoing();
    },

    "dm:request:declined": refreshOutgoing,
    "dm:conversation:updated": refreshConversations,
  });

  // --------------------------------------------------
  // COUNTS
  // --------------------------------------------------

  const unreadTotal = conversations.filter(
    (c) => (c.unreadCount || 0) > 0,
  ).length;

  // --------------------------------------------------
  // REQUEST ACTIONS
  // --------------------------------------------------

  const respond = async (request, accept) => {
    setBusyId(request.id);
    setError("");

    try {
      if (accept) {
        const res = await acceptMessageRequest(request.id);

        if (!res.publicId) {
          throw new Error("Conversation public ID was not returned.");
        }

        await loadAll();

        navigate(`/messages/${res.publicId}`);
        return;
      }

      await declineMessageRequest(request.id);

      await refreshIncoming();
    } catch (err) {
      setError(err?.message || "Could not update that request.");
    } finally {
      setBusyId(null);
    }
  };

  // --------------------------------------------------
  // EMPTY STATE
  // --------------------------------------------------

  const empty = (text) => (
    <Typography
      variant="body2"
      sx={{
        color: "gray",
        textAlign: "center",
        py: 4,
      }}
    >
      {text}
    </Typography>
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      <Container maxWidth="md" sx={panelSx}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={2}
        >
          <Typography variant="h5">Messages</Typography>

          <Box display="flex" gap={1}>
            <IconButton
              onClick={() => setNewMessageOpen(true)}
              aria-label="New message"
              sx={{
                color: "white",
                border: "1px solid rgba(255,255,255,0.25)",
                borderRadius: 2,
                "&:hover": {
                  backgroundColor: "rgba(255,255,255,0.1)",
                },
              }}
            >
              <AddIcon />
            </IconButton>
          </Box>
        </Box>

        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          textColor="inherit"
          variant="fullWidth"
          sx={{
            borderBottom: "1px solid #555",
            mb: 2,
          }}
        >
          <Tab
            label={
              <Badge
                color="error"
                badgeContent={unreadTotal}
                max={99}
                sx={{ pr: unreadTotal ? 2 : 0 }}
              >
                Chats
              </Badge>
            }
          />

          <Tab
            label={
              <Badge
                color="error"
                badgeContent={incoming.length}
                sx={{ pr: incoming.length ? 2 : 0 }}
              >
                Requests
              </Badge>
            }
          />

          <Tab label="Sent" />
        </Tabs>

        {(error || (status === "failed" && appDataError)) && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setError("");
                  dispatch(fetchInitialAppData());
                }}
              >
                Retry
              </Button>
            }
          >
            {error || appDataError}
          </Alert>
        )}

        {status === "loading" ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {tab === 0 &&
              (conversations.length === 0 ? (
                empty("No conversations yet. Tap + to start a conversation.")
              ) : (
                <List disablePadding>
                  {conversations.map((c) => {
const last = c.lastMessage;

const preview = !last
  ? "No messages yet"
  : last.deletedAt
    ? `${last.senderId === currentUserId ? "You: " : ""}This message was deleted.`
    : `${last.senderId === currentUserId ? "You: " : ""}${last.text || ""}`;

                    return (
                      <ListItemButton
                        key={c.id}
                        onClick={() => navigate(`/messages/${c.publicId}`)}
                        sx={rowSx}
                      >
                        <ListItemAvatar>
                          <Avatar src={c.otherUser?.avatarUrl || undefined}>
                            {displayName(c.otherUser)[0]}
                          </Avatar>
                        </ListItemAvatar>

                        <ListItemText
                          primary={displayName(c.otherUser)}
                          secondary={preview}
                          primaryTypographyProps={{
                            color: "white",
                            fontWeight: c.unreadCount > 0 ? 700 : 400,
                          }}
                          secondaryTypographyProps={{
                            color: c.unreadCount > 0 ? "white" : "gray",
                            fontWeight: c.unreadCount > 0 ? 600 : 400,
                            noWrap: true,
                          }}
                        />

                        {c.unreadCount > 0 && (
                          <Box
                            sx={{
                              width: 9,
                              height: 9,
                              borderRadius: "50%",
                              bgcolor: "#3797F0",
                              flexShrink: 0,
                              ml: 1,
                            }}
                          />
                        )}

                        <Typography
                          variant="caption"
                          sx={{ color: "gray", ml: 2 }}
                        >
                          {formatTimestamp(last?.createdAt || c.lastMessageAt)}
                        </Typography>
                      </ListItemButton>
                    );
                  })}
                </List>
              ))}

            {tab === 1 &&
              (incoming.length === 0 ? (
                empty("No message requests.")
              ) : (
                <List disablePadding>
                  {incoming.map((r) => (
                    <ListItem
                      key={r.id}
                      alignItems="flex-start"
                      sx={{
                        ...rowSx,
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar src={r.sender?.avatarUrl || undefined}>
                          {displayName(r.sender)[0]}
                        </Avatar>
                      </ListItemAvatar>

                      <ListItemText
                        primary={`${displayName(
                          r.sender,
                        )} (@${r.sender?.username})`}
                        secondary={r.initialMessage}
                        primaryTypographyProps={{
                          color: "white",
                        }}
                        secondaryTypographyProps={{
                          color: "gray",
                          sx: { wordBreak: "break-word" },
                        }}
                        sx={{ minWidth: 200, flex: 1 }}
                      />

                      <Box display="flex" gap={1}>
                        <Button
                          variant="contained"
                          size="small"
                          disabled={busyId === r.id}
                          onClick={() => respond(r, true)}
                        >
                          Accept
                        </Button>

                        <Button
                          variant="outlined"
                          color="inherit"
                          size="small"
                          disabled={busyId === r.id}
                          onClick={() => respond(r, false)}
                        >
                          Decline
                        </Button>
                      </Box>
                    </ListItem>
                  ))}
                </List>
              ))}

            {tab === 2 &&
              (outgoing.length === 0 ? (
                empty("You haven't sent any message requests.")
              ) : (
                <List disablePadding>
                  {outgoing.map((r) => (
                    <ListItem
                      key={r.id}
                      sx={rowSx}
                      secondaryAction={
                        <Chip
                          size="small"
                          label={r.status}
                          color={statusColor[r.status] || "default"}
                          onClick={
                            r.status === "accepted" && r.publicId
                              ? () => navigate(`/messages/${r.publicId}`)
                              : undefined
                          }
                        />
                      }
                    >
                      <ListItemAvatar>
                        <Avatar src={r.receiver?.avatarUrl || undefined}>
                          {displayName(r.receiver)[0]}
                        </Avatar>
                      </ListItemAvatar>

                      <ListItemText
                        primary={displayName(r.receiver)}
                        secondary={r.initialMessage}
                        primaryTypographyProps={{
                          color: "white",
                        }}
                        secondaryTypographyProps={{
                          color: "gray",
                          noWrap: true,
                        }}
                        sx={{ pr: 10 }}
                      />
                    </ListItem>
                  ))}
                </List>
              ))}
          </>
        )}
      </Container>

      <Dialog
        open={newMessageOpen}
        onClose={() => setNewMessageOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            backgroundColor: "#202020",
            color: "white",
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          New message
          <IconButton
            onClick={() => setNewMessageOpen(false)}
            sx={{ color: "white" }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            borderColor: "rgba(255,255,255,0.12)",
          }}
        >
          <UserSearch />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Messages;
