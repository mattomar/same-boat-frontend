import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { createPortal } from "react-dom";
import { acceptVideoCall, declineVideoCall } from "../utils/api";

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
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 99999,
        padding: 20,
        background: "#171735",
        color: "white",
        border: "1px solid white",
        borderRadius: 12,
      }}
    >
      <h3>Incoming video call</h3>
      <p>Someone is calling you</p>

      <button disabled={loading} onClick={handleAccept}>
        Accept
      </button>

      <button disabled={loading} onClick={handleDecline}>
        Decline
      </button>
    </div>,
    document.body,
  );
};

export default IncomingCallNotification;
