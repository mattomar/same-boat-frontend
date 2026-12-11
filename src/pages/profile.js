import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserProfile } from "../store/userSlice";
import { fetchPostsByUser } from "../store/postSlice";
import { useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { setFriendStatus as setReduxFriendStatus } from "../store/friendSlice";

import {
  CircularProgress,
  Box,
  Typography,
  Divider,
  Container,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Alert,
  IconButton,
  Menu,
  ListItemIcon,
  ListItemText,
} from "@mui/material";

import MoreVertIcon from "@mui/icons-material/MoreVert";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";

import Grid from "@mui/material/Grid";

import AvatarDisplay from "../components/profile/avatarDisplay";
import UserInfo from "../components/profile/userInfo";
import BioSection from "../components/profile/bioSection";
import Header from "../components/header";
import CreatePostForm from "../components/CreatePostForm";
import PostCard from "../components/postCard";
import FriendButton from "../components/friendButton";
import MessageButton from "../components/messageButton";
import BlockButton from "../components/blockButton";

import { fetchCategories, checkBlockStatus } from "../utils/api";
import EditProfileDialog from "../components/profile/EditProfileDialog";
import FriendsList from "../components/FriendsList";

import API_URL from "../utils/serverUrl";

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

const profilePanelSx = {
  mt: 4,
  px: 3,
  py: 4,
  backgroundColor: "#0e0e2c",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: 4,
  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
  color: "white",
};

const profileActionSx = {
  height: 42,
  minWidth: 120,
  px: 2,
  borderRadius: 2,
  border: "1px solid rgba(255,255,255,0.25)",
  backgroundColor: "rgba(255,255,255,0.06)",
  color: "#fff",
  boxShadow: "none",
  textTransform: "none",
  fontSize: "0.875rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  "&:hover": {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderColor: "rgba(255,255,255,0.5)",
    boxShadow: "none",
  },
};

const profileActionsGroupSx = {
  "& .MuiButton-root": {
    ...profileActionSx,
  },
  "& .MuiIconButton-root": {
    width: 42,
    height: 42,
    minWidth: 42,
    p: 1,
    borderRadius: 2,
    border: "1px solid rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.06)",
    color: "#fff",
    "&:hover": {
      backgroundColor: "rgba(255,255,255,0.14)",
      borderColor: "rgba(255,255,255,0.5)",
    },
  },
};

const Profile = () => {
  const { username } = useParams();
  const dispatch = useDispatch();
  const { socket } = useSocket();

  const currentUserId = localStorage.getItem("userId");

  const [friendStatus, setFriendStatus] = useState("none");
  const [requestId, setRequestId] = useState(null);
  const [categoryList, setCategoryList] = useState([]);

const [blockStatusLoading, setBlockStatusLoading] = useState(true);
  const [blockStatusError, setBlockStatusError] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  const [profileMenuAnchor, setProfileMenuAnchor] = useState(null);
  const profileMenuOpen = Boolean(profileMenuAnchor);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const userProfile = useSelector((state) => state.user.profiles[username]);

  const isOwnProfile =
    Boolean(userProfile?.id) &&
    Number(currentUserId) === Number(userProfile.id);

  const { loading: profileLoading, error: profileError } = useSelector(
    (state) => state.user,
  );

  const posts = useSelector((state) => state.posts.posts);
  const postsLoading = useSelector((state) => state.posts.loading);
  const postsError = useSelector((state) => state.posts.error);

  // --------------------------------
  // BLOCK STATUS
  // --------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadBlockStatus = async () => {
      if (!userProfile?.id) return;

      if (isOwnProfile) {
        setIsBlocked(false);
        setBlockStatusError(false);
        setBlockStatusLoading(false);
        return;
      }

      try {
        setBlockStatusLoading(true);
        setBlockStatusError(false);
        setIsBlocked(false);

        const data = await checkBlockStatus(userProfile.id);

        if (cancelled) return;

        const blocked =
          Boolean(data.blockedByMe) ||
          Boolean(data.blockedMe) ||
          Boolean(data.isBlocked);

        setIsBlocked(blocked);
      } catch (err) {
        if (!cancelled) {
          console.error("Error checking block status:", err);
          setBlockStatusError(true);
        }
      } finally {
        if (!cancelled) {
          setBlockStatusLoading(false);
        }
      }
    };

    loadBlockStatus();

    return () => {
      cancelled = true;
    };
  }, [userProfile?.id, isOwnProfile]);

  // --------------------------------
  // FETCH PROFILE
  // --------------------------------

  useEffect(() => {
    if (username && !userProfile) {
      dispatch(fetchUserProfile(username));
    }
  }, [dispatch, username, userProfile]);

  // --------------------------------
  // FETCH POSTS
  // --------------------------------

useEffect(() => {
  if (
    userProfile?.id &&
    !blockStatusLoading &&
    !blockStatusError &&
    !isBlocked
  ) {
    dispatch(fetchPostsByUser(userProfile.id));
  }
}, [
  dispatch,
  userProfile?.id,
  blockStatusLoading,
  blockStatusError,
  isBlocked,
]);

  // --------------------------------
  // FETCH CATEGORIES
  // --------------------------------

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchCategories();
        setCategoryList(data);
      } catch (err) {
        console.error("Error loading categories:", err);
      }
    };

    loadCategories();
  }, []);

  // --------------------------------
  // FRIEND STATUS
  // --------------------------------

  const refreshFriendStatus = useCallback(async () => {
    if (!userProfile?.id || isOwnProfile || isBlocked || blockStatusLoading) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/friends/status/${userProfile.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Could not fetch friend status");
      }

      const data = await res.json();

      const status = data.status || "none";
      const newRequestId = data.requestId || null;

      setFriendStatus(status);
      setRequestId(newRequestId);

      dispatch(
        setReduxFriendStatus({
          userId: userProfile.id,
          status,
        }),
      );
    } catch (err) {
      console.error("Error loading friend status:", err);
    }
  }, [userProfile?.id, isOwnProfile, isBlocked, blockStatusLoading, dispatch]);

  useEffect(() => {
    refreshFriendStatus();
  }, [refreshFriendStatus]);

  // --------------------------------
  // SOCKET FRIEND EVENTS
  // --------------------------------

  useEffect(() => {
    if (!socket || !userProfile?.id || isOwnProfile) return;

    const onFriendRequestReceived = ({ senderUsername, friendRequestId }) => {
      if (senderUsername !== userProfile.username) return;

      setFriendStatus("pending_received");
      setRequestId(friendRequestId || null);

      dispatch(
        setReduxFriendStatus({
          userId: userProfile.id,
          status: "pending_received",
        }),
      );
    };

    const onFriendRequestResponded = ({ status, userId: otherUserId }) => {
      if (Number(otherUserId) !== Number(userProfile.id)) return;

      const newStatus = status === "accepted" ? "friends" : "none";

      setFriendStatus(newStatus);
      setRequestId(null);

      dispatch(
        setReduxFriendStatus({
          userId: userProfile.id,
          status: newStatus,
        }),
      );
    };

    socket.on("friend-request-received", onFriendRequestReceived);
    socket.on("friend-request-responded", onFriendRequestResponded);

    return () => {
      socket.off("friend-request-received", onFriendRequestReceived);
      socket.off("friend-request-responded", onFriendRequestResponded);
    };
  }, [socket, userProfile?.id, userProfile?.username, isOwnProfile, dispatch]);

  // --------------------------------
  // SUBMIT REPORT
  // --------------------------------

  const handleReportAccount = async () => {
    if (!reportReason) {
      setReportError("Please select a reason for reporting this account.");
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
          targetType: "user",
          targetId: userProfile.id,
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
      setReportSuccess(
        "Account reported successfully. Thank you for helping keep the community safe.",
      );
    } catch (err) {
      setReportError(err.message || "Something went wrong.");
    } finally {
      setReportLoading(false);
    }
  };

  // --------------------------------
  // LOADING / ACCESS STATES
  // --------------------------------

  if (blockStatusLoading) {
    return (
      <>
        <Box display="flex" justifyContent="center" mt={8}>
          <CircularProgress />
        </Box>
      </>
    );
  }

  if (blockStatusError) {
    return (
      <>
        <Typography color="error" align="center" mt={5}>
          Could not load this profile.
        </Typography>
      </>
    );
  }

  if (isBlocked) {
    return (
      <>
        <Box textAlign="center" mt={10}>
          <Typography variant="h5" color="white" fontWeight="bold">
            User not found
          </Typography>
          <Typography color="gray" mt={1}>
            This profile is unavailable.
          </Typography>
        </Box>
      </>
    );
  }

  if (profileLoading || !userProfile) {
    return (
      <>
        <Box display="flex" justifyContent="center" mt={8}>
          <CircularProgress />
        </Box>
      </>
    );
  }

  if (profileError) {
    return (
      <>
        <Typography color="error" variant="h6" align="center" mt={4}>
          {profileError}
        </Typography>
      </>
    );
  }

  // --------------------------------
  // PROFILE UI
  // --------------------------------

  return (
    <>
      <Container maxWidth="md" sx={profilePanelSx}>
        {/* Profile Header */}
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          gap={3}
          mb={4}
        >
          <AvatarDisplay
            avatarUrl={userProfile.profile?.avatarUrl || undefined}
            alt={`${userProfile.firstName} ${userProfile.lastName}`}
          />

          <Box textAlign="center" sx={{ color: "white" }}>
            <UserInfo
              firstName={userProfile.firstName}
              lastName={userProfile.lastName}
              username={userProfile.username}
            />

            <BioSection
              sx={{ color: "white" }}
              bio={userProfile.profile?.bio || ""}
            />

            {isOwnProfile && (
              <Button
                variant="outlined"
                onClick={() => setEditProfileOpen(true)}
                sx={{
                  ...profileActionSx,
                  mt: 2,
                }}
              >
                Edit Profile
              </Button>
            )}

            {!isOwnProfile && (
              <Box
                mt={2}
                display="flex"
                justifyContent="center"
                alignItems="center"
                gap={1}
                flexWrap="wrap"
                sx={profileActionsGroupSx}
              >
                <FriendButton
                  userId={userProfile.id}
                  requestId={requestId}
                  initialStatus={friendStatus}
                />

                <MessageButton userId={userProfile.id} />

                <IconButton
                  onClick={(event) => setProfileMenuAnchor(event.currentTarget)}
                  sx={{
                    color: "white",
                    border: "1px solid rgba(255,255,255,0.25)",
                    borderRadius: 2,
                  }}
                  aria-label="Profile options"
                >
                  <MoreVertIcon />
                </IconButton>

                <Menu
                  anchorEl={profileMenuAnchor}
                  open={profileMenuOpen}
                  onClose={() => setProfileMenuAnchor(null)}
                  anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                  }}
                  transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                  }}
                  PaperProps={{
                    sx: {
                      minWidth: 190,
                      backgroundColor: "#242424",
                      color: "white",
                      border: "1px solid rgba(255,255,255,0.12)",
                    },
                  }}
                >
                  <Box
                    onClick={() => {
                      setProfileMenuAnchor(null);
                      setReportError("");
                      setReportOpen(true);
                    }}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      px: 2,
                      py: 1,
                      cursor: "pointer",
                      "&:hover": {
                        backgroundColor: "rgba(255,255,255,0.08)",
                      },
                    }}
                  >
                    <ListItemIcon sx={{ color: "inherit", minWidth: 36 }}>
                      <FlagOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Report Account" />
                  </Box>

                  <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      "&:hover": {
                        backgroundColor: "rgba(255,255,255,0.08)",
                      },
                    }}
                  >
                    <BlockButton
                      userId={userProfile.id}
                      onBlockStatusChange={(blocked) => {
                        setProfileMenuAnchor(null);
                        setIsBlocked(blocked);
                      }}
                    />
                  </Box>
                </Menu>
              </Box>
            )}
          </Box>
        </Box>

        {reportSuccess && (
          <Alert
            severity="success"
            onClose={() => setReportSuccess("")}
            sx={{ mb: 2 }}
          >
            {reportSuccess}
          </Alert>
        )}

        {/* Friends Section */}
        <FriendsList username={userProfile.username} />
        <Divider sx={{ borderColor: "#555", mb: 3, mt: 3 }} />

        {/* Posts Section */}
        {userProfile.isBanned ? (
          <Box mt={4}>
            <Typography
              variant="h6"
              color="error"
              textAlign="center"
              sx={{ py: 4 }}
            >
              This account has been suspended.
            </Typography>
          </Box>
        ) : (
          <Box mt={4}>
            {isOwnProfile && (
              <CreatePostForm
                categories={categoryList}
                userId={userProfile.id}
              />
            )}

            <Typography
              variant="h6"
              color="white"
              mb={3}
              mt={3}
              textAlign="center"
            >
              Posts
            </Typography>

            {postsLoading ? (
              <Box display="flex" justifyContent="center" mt={3}>
                <CircularProgress />
              </Box>
            ) : postsError ? (
              <Typography color="error" textAlign="center">
                {postsError}
              </Typography>
            ) : posts.length > 0 ? (
              <Grid container spacing={2}>
                {posts.map((post) => (
                  <Grid item xs={12} sm={6} md={4} key={post.id}>
                    <PostCard post={post} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" color="gray" textAlign="center">
                No posts yet.
              </Typography>
            )}
          </Box>
        )}
      </Container>

      {/* Report Account Dialog */}
      <Dialog
        open={reportOpen}
        onClose={() => {
          if (!reportLoading) setReportOpen(false);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Report Account</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Why are you reporting @{userProfile.username}?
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
            onChange={(e) => setReportReason(e.target.value)}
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
            onChange={(e) => setReportDetails(e.target.value)}
            margin="normal"
            placeholder="Tell us a little more about the issue..."
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setReportOpen(false)} disabled={reportLoading}>
            Cancel
          </Button>

          <Button
            onClick={handleReportAccount}
            color="error"
            variant="contained"
            disabled={reportLoading || !reportReason}
          >
            {reportLoading ? "Submitting..." : "Submit Report"}
          </Button>
        </DialogActions>
      </Dialog>

      <EditProfileDialog
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        userProfile={userProfile}
      />
    </>
  );
};;

export default Profile;
