import React, { useEffect, useCallback, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Container } from "@mui/material";

import ConversationHeader from "../components/messages/ConversationHeader";
import MessageList from "../components/messages/MessageList";
import MessageComposer from "../components/messages/MessageComposer";

import useDmEvents from "../hooks/useDmEvents";
import {
  getConversationMessages,
  sendDirectMessage,
  markConversationRead,
  deleteDirectMessage,
  deleteConversation,
} from "../utils/api";

import { getDmSocket } from "../utils/dmSocket";
import { displayName } from "../utils/dmFormat";

const addUnique = (list, msg) =>
  list.some((m) => String(m.id) === String(msg.id)) ? list : [...list, msg];

const sendViaSocket = (socket, conversationId, text) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject({ message: "Message timed out. Please try again." }),
      8000,
    );

    socket.emit("dm:send", { conversationId, text }, (res) => {
      clearTimeout(timer);

      if (res && res.ok) {
        resolve(res.message);
      } else {
        reject({
          message: (res && res.error) || "Could not send message.",
        });
      }
    });
  });

const Conversation = () => {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const currentUserId = Number(localStorage.getItem("userId"));

  const [conversationId, setConversationId] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [deletingConversation, setDeletingConversation] = useState(false);

  const bottomRef = useRef(null);
  const skipScroll = useRef(false);

  // Prevent duplicate initial history requests in React StrictMode.
  const historyRequestKeyRef = useRef(null);

  // Authentication
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
    }
  }, [navigate]);

  // Load conversation history using the UUID in the URL.
  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getConversationMessages(publicId, {
        limit: 50,
      });

      setConversationId(Number(data.conversation.id));
      setOtherUser(data.conversation.otherUser);
      setMessages(data.messages);
      setHasMore(data.hasMore);

      await markConversationRead(publicId);
    } catch (err) {
      setError(err?.message || "Could not load this conversation.");
    } finally {
      setLoading(false);
    }
  }, [publicId]);

  useEffect(() => {
    if (historyRequestKeyRef.current === publicId) return;

    historyRequestKeyRef.current = publicId;

    setMessages([]);
    setConversationId(null);
    setOtherUser(null);

    loadHistory();
  }, [publicId, loadHistory]);

  // Join the socket room using the numeric internal ID.
  useEffect(() => {
    if (!Number.isInteger(conversationId)) {
      return undefined;
    }

    const socket = getDmSocket();

    if (!socket) {
      return undefined;
    }

    const join = () =>
      socket.emit("dm:join", { conversationId }, (res) => {
        if (res && !res.ok) {
          setError(res.error || "Could not join this conversation.");
        }
      });

    if (socket.connected) join();

    socket.on("connect", join);

    return () => {
      socket.off("connect", join);
      socket.emit("dm:leave", { conversationId });
    };
  }, [conversationId]);

  // Live message events
  useDmEvents({
    "dm:message": (msg) => {
      if (Number(msg.conversationId) !== conversationId) return;

      setMessages((prev) => addUnique(prev, msg));

      if (Number(msg.senderId) !== currentUserId) {
        markConversationRead(publicId).catch((err) => {
          console.error("Could not mark conversation as read:", err);
        });
      }
    },

    "dm:message:deleted": (msg) => {
      if (Number(msg.conversationId) !== conversationId) return;

      setMessages((prev) =>
        prev.map((m) =>
          String(m.id) === String(msg.id) ? { ...m, ...msg } : m,
        ),
      );
    },

    "video-call:incoming": (data) => {
      console.log("Incoming video call:", data.call);
    },
  });

  // Scroll to newest message
  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }

    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Load older messages using the UUID.
  const loadOlder = async () => {
    if (!messages.length) return;

    setLoadingOlder(true);

    try {
      const data = await getConversationMessages(publicId, {
        limit: 50,
        before: messages[0].id,
      });

      skipScroll.current = true;

      setMessages((prev) => [
        ...data.messages.filter(
          (m) => !prev.some((p) => String(p.id) === String(m.id)),
        ),
        ...prev,
      ]);

      setHasMore(data.hasMore);
    } catch (err) {
      setSendError(err?.message || "Could not load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  };

  // Send message
  const handleSend = async () => {
    const body = text.trim();

    if (!body || sending) return;

    setSending(true);
    setSendError("");

    try {
      const socket = getDmSocket();

      const message =
        socket && socket.connected && Number.isInteger(conversationId)
          ? await sendViaSocket(socket, conversationId, body)
          : await sendDirectMessage(publicId, body);

      setMessages((prev) => addUnique(prev, message));
      setText("");
    } catch (err) {
      setSendError(err?.message || "Could not send message.");
    } finally {
      setSending(false);
    }
  };

  // Enter sends, Shift + Enter creates a new line
  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  // Delete individual message
  const handleDeleteMessage = async (messageId) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm("Delete this message?");

    if (!confirmed) return;

    setDeletingId(messageId);
    setSendError("");

    try {
      const deletedMessage = await deleteDirectMessage(messageId);

      setMessages((prev) =>
        prev.map((m) =>
          String(m.id) === String(messageId) ? { ...m, ...deletedMessage } : m,
        ),
      );
    } catch (err) {
      setSendError(err?.message || "Could not delete message.");
    } finally {
      setDeletingId(null);
    }
  };

  // Delete conversation using its UUID.
  const handleDeleteConversation = async () => {
    if (deletingConversation) return;

    const confirmed = window.confirm(
      `Delete your conversation with ${
        otherUser ? displayName(otherUser) : "this user"
      }?`,
    );

    if (!confirmed) return;

    setDeletingConversation(true);
    setError("");

    try {
      await deleteConversation(publicId);
      navigate("/messages");
    } catch (err) {
      setError(err?.message || "Could not delete conversation.");
      setDeletingConversation(false);
    }
  };

  return (
    <>
      <Container
        maxWidth="md"
        sx={{
          mt: 4,
          px: 0,
          display: "flex",
          flexDirection: "column",
          height: "75vh",
          backgroundColor: "rgba(14, 14, 44, 0.97)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 4,
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
          position: "relative",
          zIndex: 1,
        }}
      >
        <ConversationHeader
          otherUser={otherUser}
          conversationId={conversationId}
          onBack={() => navigate("/messages")}
          onDeleteConversation={handleDeleteConversation}
          deletingConversation={deletingConversation}
        />

        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            p: 2,
            display: "flex",
            flexDirection: "column",
            gap: 1,
          }}
        >
          <MessageList
            messages={messages}
            currentUserId={currentUserId}
            loading={loading}
            error={error}
            onRetry={loadHistory}
            hasMore={hasMore}
            loadingOlder={loadingOlder}
            onLoadOlder={loadOlder}
            onDeleteMessage={handleDeleteMessage}
            deletingId={deletingId}
            bottomRef={bottomRef}
          />
        </Box>

        {!error && (
          <MessageComposer
            text={text}
            onTextChange={setText}
            onSend={handleSend}
            onKeyDown={handleKeyDown}
            sending={sending}
            loading={loading}
            sendError={sendError}
            onClearError={() => setSendError("")}
          />
        )}

        {error && !loading && (
          <Alert severity="error" sx={{ display: "none" }}>
            {error}
          </Alert>
        )}
      </Container>
    </>
  );
};

export default Conversation;
