import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";
import { getDmSocket } from "../utils/dmSocket";
import { getIncomingCalls } from "../utils/api";
import { useDispatch } from "react-redux";
import {
  addNotification,
  updateConversationFromMessage,
} from "../appDataSlice";

import API_URL from "../utils/serverUrl";
const SocketContext = createContext(null);

const getBrowserId = () => {
  let browserId = localStorage.getItem("sameboatBrowserId");

  if (!browserId) {
    browserId = crypto.randomUUID();
    localStorage.setItem("sameboatBrowserId", browserId);
  }

  return browserId;
};

const getMatchSocket = () => {
  if (!globalThis.__sameBoatMatchSocket) {
    const token = localStorage.getItem("token");

globalThis.__sameBoatMatchSocket = io(API_URL, {
  auth: {
    token,
    browserId: getBrowserId(),
  },
});
  }

  return globalThis.__sameBoatMatchSocket;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [outgoingCall, setOutgoingCall] = useState(null);
  const [acceptedCall, setAcceptedCall] = useState(null);
const dispatch = useDispatch();
  // Prevent dismissed calls from reappearing.
  const dismissedCallIds = useRef(new Set());

  const dismissIncomingCall = (callId) => {
    if (!callId) return;

    dismissedCallIds.current.add(callId);

    setIncomingCall((current) => (current?.id === callId ? null : current));
  };

  useEffect(() => {
const newSocket = getMatchSocket();
const handleNewNotification = (notification) => {
  dispatch(addNotification(notification));
};

newSocket.on("notification:new", handleNewNotification);

setSocket(newSocket);
    newSocket.on("connect", () => {
      console.log("DEFAULT SOCKET CONNECTED:", newSocket.id);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("DEFAULT SOCKET DISCONNECTED:", newSocket.id, reason);
    });

    // Refresh socket authentication after login/logout.
    const handleAuthChange = () => {
      const updatedToken = localStorage.getItem("token");

newSocket.auth = {
  token: updatedToken,
  browserId: getBrowserId(),
};
      newSocket.disconnect();
      newSocket.connect();
    };

    window.addEventListener("auth:login", handleAuthChange);
    window.addEventListener("auth:logout", handleAuthChange);

    // Reuse the shared authenticated /dm connection.
    const dmSocket = getDmSocket();
    const handleConversationUpdated = (data) => {
      if (data?.action !== "message_created") return;

      const currentUserId = localStorage.getItem("userId");

      dispatch(
        updateConversationFromMessage({
          conversationId: data.conversationId,
          lastMessage: data.lastMessage,
          currentUserId,
        }),
      );
    };

    dmSocket.on("dm:conversation:updated", handleConversationUpdated);

    if (!dmSocket) {
      return () => {
        newSocket.disconnect();

        window.removeEventListener("auth:login", handleAuthChange);
        window.removeEventListener("auth:logout", handleAuthChange);
        newSocket.off("notification:new", handleNewNotification);
      };
    }

 
    const handleIncoming = (data) => {
      const call = data?.call;

      if (!call) return;
      if (dismissedCallIds.current.has(call.id)) return;

      setIncomingCall(call);
    };

    const clearMatchingIncomingCall = (callId) => {
      if (!callId) return;

      setIncomingCall((current) =>
        String(current?.id) === String(callId) ? null : current,
      );
    };

    const handleAccepted = (data) => {
      const callId = data?.call?.id;

      if (callId) {
        dismissedCallIds.current.add(callId);
        clearMatchingIncomingCall(callId);
        setAcceptedCall(data.call);
      }
    };

    const handleDeclined = (data) => {
      const callId = data?.call?.id;

      if (callId) {
        dismissedCallIds.current.add(callId);
        clearMatchingIncomingCall(callId);
      }

      setOutgoingCall(null);
    };

    const handleCancelled = (data) => {
      const callId = data?.call?.id;

      if (callId) {
        dismissedCallIds.current.add(callId);
        clearMatchingIncomingCall(callId);
      }
    };

    const handleEnded = (data) => {
      const callId = data?.call?.id;

      if (callId) {
        dismissedCallIds.current.add(callId);
        clearMatchingIncomingCall(callId);
      }

      setOutgoingCall(null);
      setAcceptedCall(null);
    };

    const handleMissed = (data) => {
      const callId = data?.call?.id;

      if (callId) {
        dismissedCallIds.current.add(callId);
        clearMatchingIncomingCall(callId);
      }

      setOutgoingCall(null);
      setAcceptedCall(null);
    };


    const loadIncomingCalls = async () => {
      try {
        const response = await getIncomingCalls();

        console.log("PENDING CALLS RESPONSE:", response);

        const pendingCall = response?.calls?.find(
          (call) => !dismissedCallIds.current.has(call.id),
        );

        setIncomingCall(pendingCall || null);
      } catch (error) {
        console.error("Failed to recover incoming calls:", error);
      }
    };

    // Recover calls when the app loads or reconnects.
    loadIncomingCalls();

    dmSocket.on("connect", loadIncomingCalls);
    dmSocket.on("video-call:incoming", handleIncoming);
    dmSocket.on("video-call:accepted", handleAccepted);
    dmSocket.on("video-call:declined", handleDeclined);
    dmSocket.on("video-call:cancelled", handleCancelled);
    dmSocket.on("video-call:ended", handleEnded);
    dmSocket.on("video-call:missed", handleMissed);

    return () => {
      console.log("CLEANING UP DEFAULT SOCKET:", newSocket.id);

      window.removeEventListener("auth:login", handleAuthChange);
      window.removeEventListener("auth:logout", handleAuthChange);

      dmSocket.off("video-call:incoming", handleIncoming);
      dmSocket.off("video-call:accepted", handleAccepted);
      dmSocket.off("video-call:declined", handleDeclined);
      dmSocket.off("video-call:cancelled", handleCancelled);
      dmSocket.off("video-call:ended", handleEnded);
      dmSocket.off("video-call:missed", handleMissed);
      dmSocket.off("connect", loadIncomingCalls);
      newSocket.off("notification:new", handleNewNotification);
      dmSocket.off("dm:conversation:updated", handleConversationUpdated);
    };
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        incomingCall,
        setIncomingCall,
        dismissIncomingCall,
        outgoingCall,
        setOutgoingCall,
        acceptedCall,
        setAcceptedCall,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};
