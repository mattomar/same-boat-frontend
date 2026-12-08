import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Avatar,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
} from "@mui/material";

import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";

import { useDispatch, useSelector } from "react-redux";
import { fetchComments, postComment } from "../store/commentSlice";
import { fetchUserProfile } from "../store/userSlice";
import { useNavigate, useLocation } from "react-router-dom";

const API_URL = "http://localhost:3079/api";

const reportReasons = [
  "Spam",
  "Harassment or bullying",
  "Hate speech",
  "Violence or threats",
  "Inappropriate content",
  "False information",
  "Scam or fraud",
  "Other",
];

const CommentList = ({ comments = [], postId, postOwnerId, onDeleteComment }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const userProfiles = useSelector((state) => state.user.profiles || {});

  const currentUserId = localStorage.getItem("userId");
  const targetCommentId = location.state?.commentId;

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedComment, setSelectedComment] = useState(null);

  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState("");

  const [expandedReplies, setExpandedReplies] = useState({});

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");

  // Get username from included backend data or cached profile.
  const getUsername = (comment) => {
    return (
      comment?.user?.username ||
      userProfiles[comment?.userId]?.username ||
      "Unknown User"
    );
  };

  // Flatten nested comments.
  const flattenComments = (commentList = []) => {
    return commentList.flatMap((comment) => [
      comment,
      ...flattenComments(comment.replies || []),
    ]);
  };

  // Fetch profiles for comment authors.
  useEffect(() => {
    const allComments = flattenComments(comments);

    allComments.forEach((comment) => {
      const username = comment.user?.username;

      if (username && !userProfiles[username]) {
        dispatch(fetchUserProfile(username));
      }
    });
  }, [comments, userProfiles, dispatch]);

  // Find and expand the root comment containing the target.
  useEffect(() => {
    if (!targetCommentId || comments.length === 0) return;

    const findRootComment = (commentList, root = null) => {
      for (const comment of commentList) {
        const currentRoot = root || comment;

        if (String(comment.id) === String(targetCommentId)) {
          return currentRoot;
        }

        const found = findRootComment(comment.replies || [], currentRoot);

        if (found) return found;
      }

      return null;
    };

    const rootComment = findRootComment(comments);

    if (rootComment) {
      setExpandedReplies((prev) => ({
        ...prev,
        [rootComment.id]: true,
      }));
    }
  }, [targetCommentId, comments]);

  // Scroll to and highlight the selected comment.
  useEffect(() => {
    if (!targetCommentId || comments.length === 0) return;

    const timer = setTimeout(() => {
      const target = document.getElementById(`comment-${targetCommentId}`);

      if (!target) return;

      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      target.style.backgroundColor = "rgba(0, 140, 158, 0.15)";
      target.style.borderRadius = "8px";
      target.style.transition = "background-color 0.5s ease";

      setTimeout(() => {
        target.style.backgroundColor = "transparent";
      }, 2500);
    }, 500);

    return () => clearTimeout(timer);
  }, [targetCommentId, comments, expandedReplies]);

  // Navigate to a user's username-based profile.
  const openProfile = (username) => {
    if (!username || username === "Unknown User") return;

    navigate(`/profile/${username}`);
  };

  // Render avatar.
  const renderAvatar = (comment, size = 32) => {
    const username = getUsername(comment);

    const userProfile =
      userProfiles[username] || userProfiles[comment.userId] || comment.user;

    const avatarUrl = userProfile?.profile?.avatarUrl?.trim();

    return (
      <Avatar
        src={avatarUrl || undefined}
        sx={{
          width: size,
          height: size,
          cursor: "pointer",
          flexShrink: 0,
        }}
        onClick={() => openProfile(username)}
      >
        {!avatarUrl && username.charAt(0).toUpperCase()}
      </Avatar>
    );
  };

  // Check deletion permissions.
  const canDeleteComment = (comment) => {
    return (
      Boolean(currentUserId) &&
      (String(currentUserId) === String(comment.userId) ||
        String(currentUserId) === String(postOwnerId))
    );
  };

  // Users cannot report their own comments.
  const canReportComment = (comment) => {
    return (
      Boolean(currentUserId) && String(currentUserId) !== String(comment.userId)
    );
  };

  // Render comment options.
  const renderCommentMenu = (comment) => {
    if (!canDeleteComment(comment) && !canReportComment(comment)) {
      return null;
    }

    return (
      <IconButton
        size="small"
        onClick={(event) => {
          setMenuAnchor(event.currentTarget);
          setSelectedComment(comment);
        }}
        aria-label="Comment options"
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
    );
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setSelectedComment(null);
  };

  const handleDeleteComment = () => {
    if (selectedComment && onDeleteComment) {
      onDeleteComment(selectedComment.id);
    }

    handleCloseMenu();
  };

  // Open report dialog.
  const handleOpenReport = () => {
    setMenuAnchor(null);
    setReportReason("");
    setReportDetails("");
    setReportError("");
    setReportOpen(true);
  };

  // Submit report.
  const handleReportComment = async () => {
    if (!selectedComment || !reportReason) {
      setReportError("Please select a reason for reporting this comment.");
      return;
    }

    try {
      setReportLoading(true);
      setReportError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetType: "comment",
          targetId: selectedComment.id,
          reason: reportReason,
          details: reportDetails,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit report.");
      }

      setReportOpen(false);
      setReportReason("");
      setReportDetails("");
      setReportSuccess("Comment reported successfully. Thank you!");

      handleCloseMenu();
    } catch (error) {
      setReportError(error.message || "Something went wrong.");
    } finally {
      setReportLoading(false);
    }
  };

  // Open reply input and mention the parent author.
  const handleReplyClick = (comment) => {
    const username = getUsername(comment);

    if (replyingTo === comment.id) {
      setReplyingTo(null);
      setReplyContent("");
      setReplyError("");
      return;
    }

    setReplyingTo(comment.id);
    setReplyContent(`@${username} `);
    setReplyError("");
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setReplyContent("");
    setReplyError("");
  };

  // Submit a reply.
  const handleSubmitReply = async (parentCommentId) => {
    const content = replyContent.trim();

    if (!content || submittingReply) return;

    if (!postId) {
      setReplyError("Post ID is missing.");
      return;
    }

    try {
      setSubmittingReply(true);
      setReplyError("");

      await dispatch(
        postComment({
          postId,
          content,
          parentId: parentCommentId,
        }),
      ).unwrap();

      await dispatch(fetchComments(postId)).unwrap();

      setReplyingTo(null);
      setReplyContent("");
    } catch (error) {
      setReplyError(
        typeof error === "string"
          ? error
          : "Could not post reply. Please try again.",
      );
    } finally {
      setSubmittingReply(false);
    }
  };

  // Render clickable username mentions.
  // Render @mentions as clickable usernames.
  const renderCommentContent = (content) => {
    const parts = content.split(/(@[A-Za-z0-9_.-]+)/g);

    return parts.map((part, index) => {
      if (!part.startsWith("@")) {
        return <React.Fragment key={index}>{part}</React.Fragment>;
      }

      const mentionedUsername = part.slice(1);

      return (
        <Typography
          key={index}
          component="span"
          onClick={() => openProfile(mentionedUsername)}
          sx={{
            fontSize: "inherit",
            fontFamily: "inherit",
            lineHeight: "inherit",
            color: "primary.main",
            fontWeight: 600,
            cursor: "pointer",
            "&:hover": {
              textDecoration: "underline",
            },
          }}
        >
          {part}
        </Typography>
      );
    });
  };

  // Render an individual comment.
  const renderComment = (comment, depth = 0, parentComment = null) => {
    const username = getUsername(comment);
    const isReplying = replyingTo === comment.id;

    return (
      <Box
        id={`comment-${comment.id}`}
        key={comment.id}
        sx={{
          mt: depth === 0 ? 0 : 1.5,
          ml: depth === 0 ? 0 : 2,
          scrollMarginTop: "100px",
        }}
      >
        <Box display="flex" alignItems="flex-start" gap={1}>
          {renderAvatar(comment, depth === 0 ? 32 : 28)}

          <Box flex={1} minWidth={0}>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography
                fontWeight={700}
                fontSize="0.875rem"
                sx={{ cursor: "pointer" }}
                onClick={() => openProfile(username)}
              >
                {username}
              </Typography>

              {renderCommentMenu(comment)}
            </Box>

            <Typography
              variant="body2"
              sx={{
                overflowWrap: "anywhere",
                lineHeight: 1.5,
              }}
            >
              {renderCommentContent(comment.content, parentComment)}
            </Typography>

            <Typography
              component="span"
              onClick={() => handleReplyClick(comment)}
              sx={{
                display: "inline-block",
                mt: 0.5,
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "text.secondary",
                cursor: "pointer",
                userSelect: "none",
                "&:hover": {
                  color: "text.primary",
                },
              }}
            >
              Reply
            </Typography>

            {isReplying && (
              <Box mt={1}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  maxRows={3}
                  placeholder={`Reply to ${username}...`}
                  value={replyContent}
                  onChange={(event) => setReplyContent(event.target.value)}
                />

                {replyError && (
                  <Typography variant="caption" color="error">
                    {replyError}
                  </Typography>
                )}

                <Box
                  display="flex"
                  justifyContent="flex-end"
                  alignItems="center"
                  gap={1.5}
                  mt={0.75}
                >
                  <Typography
                    component="span"
                    onClick={handleCancelReply}
                    sx={{
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "text.secondary",
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </Typography>

                  <Typography
                    component="span"
                    onClick={() => handleSubmitReply(comment.id)}
                    sx={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "primary.main",
                      cursor:
                        submittingReply || !replyContent.trim()
                          ? "default"
                          : "pointer",
                      opacity:
                        submittingReply || !replyContent.trim() ? 0.5 : 1,
                    }}
                  >
                    {submittingReply ? "Posting..." : "Post"}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  };

  // Collect all replies recursively.
  const getAllReplies = (comment) => {
    const result = [];

    const collect = (currentComment) => {
      (currentComment.replies || []).forEach((reply) => {
        result.push(reply);
        collect(reply);
      });
    };

    collect(comment);

    return result;
  };

  // Toggle replies.
  const toggleReplies = (commentId) => {
    setExpandedReplies((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  // Render replies in a flat visual list.
  const renderAllReplies = (rootComment) => {
    const allReplies = getAllReplies(rootComment);
    const isExpanded = Boolean(expandedReplies[rootComment.id]);

    const visibleReplies = isExpanded ? allReplies : allReplies.slice(0, 2);

    const parentMap = {};

    const buildParentMap = (comment) => {
      (comment.replies || []).forEach((reply) => {
        parentMap[reply.id] = comment;
        buildParentMap(reply);
      });
    };

    buildParentMap(rootComment);

    return (
      <>
        {visibleReplies.map((reply) => (
          <React.Fragment key={reply.id}>
            {renderComment(reply, 1, parentMap[reply.id])}
          </React.Fragment>
        ))}

        {allReplies.length > 2 && (
          <Typography
            component="span"
            onClick={() => toggleReplies(rootComment.id)}
            sx={{
              display: "inline-block",
              mt: 1,
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "text.secondary",
              cursor: "pointer",
              userSelect: "none",
              "&:hover": {
                color: "text.primary",
              },
            }}
          >
            {isExpanded
              ? "Hide replies"
              : `Show ${allReplies.length - 2} more replies`}
          </Typography>
        )}
      </>
    );
  };

  return (
    <Box mt={2}>
      {reportSuccess && (
        <Alert
          severity="success"
          onClose={() => setReportSuccess("")}
          sx={{ mb: 2 }}
        >
          {reportSuccess}
        </Alert>
      )}

      {comments.length === 0 ? (
        <Typography variant="body2">No comments yet</Typography>
      ) : (
        comments.map((comment, index) => (
          <Box key={comment.id} mb={2}>
            {renderComment(comment)}

            {comment.replies?.length > 0 && (
              <Box
                mt={1}
                ml={2}
                pl={1.5}
                sx={{
                  borderLeft: "1px solid",
                  borderColor: "divider",
                }}
              >
                {renderAllReplies(comment)}
              </Box>
            )}

            {index !== comments.length - 1 && <Divider sx={{ mt: 1.5 }} />}
          </Box>
        ))
      )}

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
      >
        {selectedComment && canDeleteComment(selectedComment) && (
          <MenuItem onClick={handleDeleteComment} sx={{ color: "error.main" }}>
            <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} />
            Delete comment
          </MenuItem>
        )}

        {selectedComment && canReportComment(selectedComment) && (
          <MenuItem onClick={handleOpenReport}>
            <FlagOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
            Report comment
          </MenuItem>
        )}
      </Menu>

      <Dialog
        open={reportOpen}
        onClose={() => {
          if (!reportLoading) {
            setReportOpen(false);
            setSelectedComment(null);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Report Comment</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {selectedComment
              ? `Why are you reporting @${getUsername(selectedComment)}'s comment?`
              : "Why are you reporting this comment?"}
          </Typography>

          {reportError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {reportError}
            </Alert>
          )}

          <TextField
            select
            fullWidth
            label="Reason"
            value={reportReason}
            onChange={(event) => setReportReason(event.target.value)}
            margin="normal"
          >
            {reportReasons.map((reason) => (
              <MenuItem key={reason} value={reason}>
                {reason}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Additional details (optional)"
            value={reportDetails}
            onChange={(event) => setReportDetails(event.target.value)}
            margin="normal"
            placeholder="Tell us a little more about the issue..."
          />
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setReportOpen(false);
              setSelectedComment(null);
            }}
            disabled={reportLoading}
          >
            Cancel
          </Button>

          <Button
            onClick={handleReportComment}
            color="error"
            variant="contained"
            disabled={reportLoading || !reportReason || !selectedComment}
          >
            {reportLoading ? "Submitting..." : "Submit Report"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};;

export default CommentList;
