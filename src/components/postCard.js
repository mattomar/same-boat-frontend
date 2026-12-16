import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserProfile } from "../store/userSlice";
import { fetchComments, deleteComment } from "../store/commentSlice";
import { deletePost, setPostLike } from "../store/postSlice";
import {
  Paper,
  Typography,
  Avatar,
  Box,
  Divider,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  Alert,
  Snackbar,
  CircularProgress,
} from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";

import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";

import axios from "axios";
import { useNavigate } from "react-router-dom";
import CommentInput from "../components/commentInput";
import CommentList from "../components/commentList";

import API_URL from "../utils/serverUrl";

const REPORT_REASONS = [
  "Spam",
  "Harassment or bullying",
  "Hate speech",
  "Violence or threats",
  "Inappropriate content",
  "False information",
  "Scam or fraud",
  "Other",
];

const LONG_POST_LENGTH = 400;

// Usernames whose profile was already requested, shared by every card so the
// same profile isn't fetched again and again.
const requestedProfiles = new Set();

const flattenComments = (comments = []) => {
  return comments.flatMap((comment) => [
    comment,
    ...flattenComments(comment.replies || []),
  ]);
};

const timeAgo = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  const sameYear = date.getFullYear() === new Date().getFullYear();

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
};

const getYouTubeEmbedUrl = (url) => {
  if (!url) return null;

  try {
    const parsedUrl = new URL(url);
    let videoId = null;

    if (parsedUrl.hostname.includes("youtu.be")) {
      videoId = parsedUrl.pathname.slice(1).split("/")[0];
    } else if (
      parsedUrl.hostname.includes("youtube.com") ||
      parsedUrl.hostname.includes("youtube-nocookie.com")
    ) {
      if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      } else if (
        parsedUrl.pathname.startsWith("/embed/") ||
        parsedUrl.pathname.startsWith("/shorts/")
      ) {
        videoId = parsedUrl.pathname.split("/")[2];
      }
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
};

const PostImage = ({ src, alt }) => (
  <Box sx={{ mb: 3 }}>
    <Box
      component="a"
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      sx={{ display: "block" }}
    >
      <Box
        component="img"
        src={src}
        alt={alt}
        loading="lazy"
        sx={{
          display: "block",
          width: "100%",
          maxHeight: 380,
          objectFit: "contain",
          borderRadius: "12px",
          backgroundColor: "#f4f4f5",
        }}
      />
    </Box>
  </Box>
);

const PostCard = ({ post, showAllComments }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const currentUserId = localStorage.getItem("userId");
  const token = localStorage.getItem("token");

  const [postMenuAnchor, setPostMenuAnchor] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // Report dialog
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  // Delete confirmation: null | { type: "post" } | { type: "comment", commentId }
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Toast (success / error messages)
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message, severity = "success") => {
    setToast({ open: true, message, severity });
  };

  const isPostOwner =
    currentUserId != null && String(currentUserId) === String(post.user?.id);

  const userProfiles = useSelector((state) => state.user.profiles);

  const username = post.user?.username;
  const userProfile = username ? userProfiles[username] : null;

  const comments = useSelector(
    (state) => state.comments.commentsByPost[post.id],
  );

  const currentPost = useSelector((state) => {
    const postId = String(post.id);

    const findPost = (posts) =>
      posts?.find((item) => String(item.id) === postId);

    // Prefer the currently displayed posts, then cached feeds and profiles.
    return (
      findPost(state.posts.posts) ||
      Object.values(state.posts.feedCache)
        .map((feed) => findPost(feed))
        .find(Boolean) ||
      Object.values(state.posts.userPostsById)
        .map((posts) => findPost(posts))
        .find(Boolean) ||
      post
    );
  });

  const isLiked = Boolean(currentPost.isLiked);
  const likesCount = currentPost.likesCount || 0;

  const isLikeLoading =
    useSelector((state) => state.posts.likeStatus[String(post.id)]) ===
    "loading";

  const totalComments = useMemo(
    () => flattenComments(comments).length,
    [comments],
  );

  const embedUrl = useMemo(
    () => getYouTubeEmbedUrl(post.youtubeUrl),
    [post.youtubeUrl],
  );

  // --------------------------------
  // LOAD COMMENTS
  // --------------------------------

  useEffect(() => {
    if (post.id) {
      dispatch(fetchComments(post.id));
    }
  }, [dispatch, post.id]);

  // --------------------------------
  // LOAD PROFILES (post author + every comment author)
  // --------------------------------

  useEffect(() => {
    const usernames = new Set();

    if (post.user?.username) {
      usernames.add(post.user.username);
    }

    flattenComments(comments).forEach((comment) => {
      if (comment.user?.username) {
        usernames.add(comment.user.username);
      }
    });

    usernames.forEach((name) => {
      if (userProfiles[name] || requestedProfiles.has(name)) return;

      requestedProfiles.add(name);

      const result = dispatch(fetchUserProfile(name));

      // If the request fails, allow it to be requested again later.
      if (result && typeof result.then === "function") {
        result
          .then((action) => {
            if (action?.error) requestedProfiles.delete(name);
          })
          .catch(() => requestedProfiles.delete(name));
      }
    });
  }, [dispatch, post.user?.username, comments, userProfiles]);

  // --------------------------------
  // NAVIGATION
  // --------------------------------

  const handleUserClick = () => {
    if (!username) return;

    navigate(`/profile/${username}`);
  };

  const handleShowMore = () => {
    navigate(`/post/${post.id}/comments`);
  };

  // --------------------------------
  // REPORT
  // --------------------------------

  const handleOpenReportDialog = () => {
    setPostMenuAnchor(null);

    if (!token) {
      navigate("/login");
      return;
    }

    setReportReason("");
    setReportDetails("");
    setReportError("");
    setReportDialogOpen(true);
  };

  const handleCloseReportDialog = () => {
    if (reportLoading) return;

    setReportDialogOpen(false);
  };

  const handleSubmitReport = async () => {
    if (!reportReason) {
      setReportError("Please select a reason for reporting this post.");
      return;
    }

    setReportLoading(true);
    setReportError("");

    try {
      await axios.post(
        `${API_URL}/api/reports`,
        {
          targetType: "post",
          targetId: post.id,
          reason: reportReason,
          details: reportDetails,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setReportDialogOpen(false);
      setReportReason("");
      setReportDetails("");
      showToast("Report submitted. Thank you for letting us know.");
    } catch (error) {
      console.error("Failed to submit report:", error);

      if (error.response?.status === 409) {
        setReportError("You have already reported this post.");
      } else {
        setReportError(
          error.response?.data?.error ||
            "Could not submit your report. Please try again.",
        );
      }
    } finally {
      setReportLoading(false);
    }
  };

  // --------------------------------
  // DELETE (post or comment)
  // --------------------------------

  const handleRequestDeletePost = () => {
    setPostMenuAnchor(null);
    setConfirmTarget({ type: "post" });
  };

  const handleRequestDeleteComment = (commentId) => {
    setConfirmTarget({ type: "comment", commentId });
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget || deleting) return;

    setDeleting(true);

    try {
      if (confirmTarget.type === "post") {
        await dispatch(deletePost(post.id)).unwrap();
      } else {
await dispatch(
  deleteComment({
    commentId: confirmTarget.commentId,
    postId: post.id,
  }),
).unwrap();
      }

      setConfirmTarget(null);
    } catch (error) {
      console.error("Failed to delete:", error);

      setConfirmTarget(null);

      showToast(
        typeof error === "string"
          ? error
          : error?.message ||
              `Could not delete the ${confirmTarget.type}. Please try again.`,
        "error",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleLike = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    if (isLikeLoading) return;

    try {
      await dispatch(
        setPostLike({
          postId: post.id,
          isLiked,
        }),
      ).unwrap();
    } catch (error) {
      showToast(
        typeof error === "string"
          ? error
          : "Could not update your like. Please try again.",
        "error",
      );
    }
  };

  // --------------------------------
  // DERIVED VALUES
  // --------------------------------

  const displayUsername = userProfile?.username || username || "Unknown user";

  const avatarUrl = userProfile?.profile?.avatarUrl?.trim();
  const isAvatarValid = avatarUrl && avatarUrl !== "null";

  const postedAgo = timeAgo(post.createdAt);

  const isLongPost = (post.content || "").length > LONG_POST_LENGTH;
  const clampContent = isLongPost && !expanded && !showAllComments;

  const visibleComments = comments
    ? showAllComments
      ? comments
      : comments.slice(0, 2)
    : [];

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: "16px",
        color: "#222222",
        backgroundColor: "#ffffff",
        border: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        height: "100%",
        boxSizing: "border-box",
        transition: "box-shadow 0.2s ease, transform 0.2s ease",
        "&:hover": {
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
        },
      }}
    >
      {/* Author */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 1,
          mb: 2.5,
        }}
      >
        <Box
          onClick={handleUserClick}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            minWidth: 0,
            cursor: username ? "pointer" : "default",
            "&:hover .author-name": {
              color: username ? "#008c9e" : undefined,
            },
          }}
        >
          <Avatar
            src={isAvatarValid ? avatarUrl : undefined}
            alt={displayUsername}
            sx={{
              width: 44,
              height: 44,
              fontSize: "1rem",
              fontWeight: 600,
              color: "#333333",
              backgroundColor: "#eeeeee",
            }}
          >
            {!isAvatarValid && displayUsername.charAt(0).toUpperCase()}
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              className="author-name"
              variant="body1"
              noWrap
              sx={{
                color: "#222222",
                fontSize: "1rem",
                fontWeight: 700,
                lineHeight: 1.25,
                transition: "color 0.2s ease",
              }}
            >
              {displayUsername}
            </Typography>

            {postedAgo && (
              <Typography
                variant="caption"
                sx={{ color: "#888888", lineHeight: 1.2 }}
              >
                {postedAgo}
              </Typography>
            )}
          </Box>
        </Box>

        <IconButton
          size="small"
          aria-label="Post options"
          onClick={(event) => setPostMenuAnchor(event.currentTarget)}
        >
          <MoreVertIcon />
        </IconButton>

        <Menu
          anchorEl={postMenuAnchor}
          open={Boolean(postMenuAnchor)}
          onClose={() => setPostMenuAnchor(null)}
        >
          {isPostOwner ? (
            <MenuItem
              onClick={handleRequestDeletePost}
              sx={{ color: "error.main" }}
            >
              <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} />
              Delete post
            </MenuItem>
          ) : (
            <MenuItem onClick={handleOpenReportDialog}>
              <FlagOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
              Report post
            </MenuItem>
          )}
        </Menu>
      </Box>

      {/* Main Post */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h5"
          sx={{
            fontSize: { xs: "1.4rem", sm: "1.6rem" },
            fontWeight: 700,
            lineHeight: 1.4,
            mb: 1.5,
            color: "#1a1a1a",
            overflowWrap: "anywhere",
          }}
        >
          {post.title}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            fontSize: { xs: "1.05rem", sm: "1.1rem" },
            lineHeight: 1.85,
            color: "#333333",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            ...(clampContent && {
              display: "-webkit-box",
              WebkitLineClamp: 6,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }),
          }}
        >
          {post.content}
        </Typography>

        {isLongPost && !showAllComments && (
          <Button
            size="small"
            onClick={() => setExpanded((previous) => !previous)}
            sx={{
              mt: 0.5,
              px: 0,
              minWidth: 0,
              textTransform: "none",
              fontWeight: 600,
              color: "#008c9e",
              "&:hover": { backgroundColor: "transparent", opacity: 0.8 },
            }}
          >
            {expanded ? "Show less" : "Read more"}
          </Button>
        )}
      </Box>

      {/* Post Image */}
      {post.photoUrl && <PostImage src={post.photoUrl} alt="Post image" />}

      {/* Post GIF */}
      {post.gifUrl && <PostImage src={post.gifUrl} alt="Post GIF" />}

      {/* YouTube Video */}
      {post.youtubeUrl && (
        <Box sx={{ mb: 3 }}>
          {embedUrl ? (
            <Box
              sx={{
                position: "relative",
                width: "100%",
                paddingTop: "56.25%",
                borderRadius: "12px",
                overflow: "hidden",
                backgroundColor: "#000",
              }}
            >
              <Box
                component="iframe"
                src={embedUrl}
                title="YouTube video"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                sx={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  border: 0,
                }}
              />
            </Box>
          ) : (
            <Typography variant="body2" color="error">
              Invalid YouTube URL
            </Typography>
          )}
        </Box>
      )}

      {/* Like action */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.5,
          mb: 1.5,
        }}
      >
        <IconButton
          onClick={handleToggleLike}
          disabled={isLikeLoading}
          aria-label={isLiked ? "Unlike post" : "Like post"}
          sx={{
            color: isLiked ? "#e53955" : "#777777",
            "&:hover": {
              backgroundColor: "rgba(229,57,85,0.08)",
            },
          }}
        >
          {isLikeLoading ? (
            <CircularProgress size={22} color="inherit" />
          ) : isLiked ? (
            <FavoriteIcon />
          ) : (
            <FavoriteBorderIcon />
          )}
        </IconButton>

        <Typography
          variant="body2"
          sx={{
            color: "#666666",
            fontWeight: 600,
            fontSize: "0.9rem",
          }}
        >
          {likesCount} {likesCount === 1 ? "like" : "likes"}
        </Typography>
      </Box>

      <Divider sx={{ borderColor: "#eeeeee", my: 2 }} />

      {/* Comments */}

      {/* Comments */}
      <Box
        sx={{
          backgroundColor: "#f7f7f8",
          borderRadius: "12px",
          p: 1.5,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.8,
            mb: 1,
            color: "#777777",
          }}
        >
          <ChatBubbleOutlineIcon sx={{ fontSize: 16 }} />

          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 600, fontSize: "0.78rem" }}
          >
            {comments ? `Comments (${totalComments})` : "Comments"}
          </Typography>
        </Box>

        {!comments ? (
          <Typography
            variant="body2"
            sx={{ color: "#888888", fontSize: "0.8rem", py: 0.5 }}
          >
            Loading comments...
          </Typography>
        ) : visibleComments.length > 0 ? (
          <Box sx={{ "& > *": { minWidth: 0 } }}>
            <CommentList
              comments={visibleComments}
              postId={post.id}
              postOwnerId={post.user?.id}
              onDeleteComment={handleRequestDeleteComment}
            />
          </Box>
        ) : (
          <Typography
            variant="body2"
            sx={{
              color: "#888888",
              fontSize: "0.8rem",
              py: 0.5,
            }}
          >
            No comments yet. Be the first!
          </Typography>
        )}

        {!showAllComments && comments && comments.length > 2 && (
          <Button
            size="small"
            onClick={handleShowMore}
            sx={{
              mt: 0.5,
              px: 0,
              minWidth: 0,
              textTransform: "none",
              color: "#555555",
              fontSize: "0.78rem",
              "&:hover": {
                backgroundColor: "transparent",
                color: "#008c9e",
              },
            }}
          >
            View all {totalComments} comments
          </Button>
        )}
      </Box>

      {/* Comment Input */}
      <Box
        sx={{
          mt: 1.5,
          pt: 1.5,
          borderTop: "1px solid #eeeeee",
        }}
      >
        <CommentInput postId={post.id} />
      </Box>

      {/* Delete confirmation */}
      <Dialog
        open={Boolean(confirmTarget)}
        onClose={() => !deleting && setConfirmTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          {confirmTarget?.type === "post" ? "Delete post?" : "Delete comment?"}
        </DialogTitle>

        <DialogContent>
          <DialogContentText>
            {confirmTarget?.type === "post"
              ? "This will permanently delete your post, along with all its comments and replies."
              : "This will permanently delete the comment and all of its replies."}
          </DialogContentText>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmTarget(null)} disabled={deleting}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              "Delete"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Report Dialog */}
      <Dialog
        open={reportDialogOpen}
        onClose={handleCloseReportDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Report post</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Why are you reporting this post? Your report will be reviewed by the
            moderation team.
          </Typography>

          {reportError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {reportError}
            </Alert>
          )}

          <FormControl fullWidth sx={{ mb: 2, mt: 1 }}>
            <InputLabel id={`report-reason-${post.id}`}>Reason</InputLabel>
            <Select
              labelId={`report-reason-${post.id}`}
              value={reportReason}
              label="Reason"
              onChange={(event) => setReportReason(event.target.value)}
            >
              {REPORT_REASONS.map((reason) => (
                <MenuItem key={reason} value={reason}>
                  {reason}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Additional details (optional)"
            placeholder="Tell us more about the issue..."
            value={reportDetails}
            onChange={(event) => setReportDetails(event.target.value)}
            inputProps={{ maxLength: 1000 }}
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleCloseReportDialog} disabled={reportLoading}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleSubmitReport}
            disabled={reportLoading || !reportReason}
          >
            {reportLoading ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              "Submit report"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Toast */}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((previous) => ({ ...previous, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((previous) => ({ ...previous, open: false }))}
          sx={{ width: "100%" }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default PostCard;
