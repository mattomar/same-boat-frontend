import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, CircularProgress } from "@mui/material";

import { blockUser, unblockUser } from "../utils/api";
import { setBlockStatus } from "../store/blockSlice";

const BlockButton = ({ userId, onBlockStatusChange }) => {
  const dispatch = useDispatch();

  const [submitting, setSubmitting] = useState(false);

  const blockStatus = useSelector((state) =>
    userId ? state.blocks.byUserId[String(userId)] : null,
  );

  const loading = useSelector((state) =>
    userId ? state.blocks.status[String(userId)] !== "succeeded" : true,
  );

  const blockedByMe = Boolean(blockStatus?.blockedByMe);
  const blockedMe = Boolean(blockStatus?.blockedMe);

  const handleBlock = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to block this user? They won't be able to interact with you.",
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);

      await blockUser(userId);

      dispatch(
        setBlockStatus({
          userId,
          blockedByMe: true,
          blockedMe,
        }),
      );

      onBlockStatusChange?.(true);
    } catch (err) {
      console.error("Error blocking user:", err);
      alert("Could not block this user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to unblock this user?",
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);

      await unblockUser(userId);

      dispatch(
        setBlockStatus({
          userId,
          blockedByMe: false,
          blockedMe,
        }),
      );

      onBlockStatusChange?.(false);
    } catch (err) {
      console.error("Error unblocking user:", err);
      alert("Could not unblock this user.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <CircularProgress size={22} />;
  }

  if (blockedMe) {
    return null;
  }

  return (
    <Button
      variant="outlined"
      color="error"
      disabled={submitting}
      onClick={blockedByMe ? handleUnblock : handleBlock}
    >
      {submitting ? "Please wait..." : blockedByMe ? "Unblock" : "Block"}
    </Button>
  );
};

export default BlockButton;
