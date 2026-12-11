import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Avatar,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate } from "react-router-dom";

import API_URL from "../utils/serverUrl";

const FriendsList = ({ username }) => {
  const navigate = useNavigate();

  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!username) return;

    let cancelled = false;

    const fetchFriends = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        const response = await fetch(`${API_URL}/api/friends/list/${username}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Could not load friends.");
        }

        const data = await response.json();

        if (!cancelled) {
          setFriends(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Error fetching friends:", err);
          setError("Could not load friends.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchFriends();

    return () => {
      cancelled = true;
    };
  }, [username]);

const handleFriendClick = (username) => {
  setDialogOpen(false);
  navigate(`/profile/${username}`);
};

  const visibleFriends = friends.slice(0, 3);

  return (
    <Box mt={3}>
      <Typography
        variant="h6"
        color="white"
        fontWeight="bold"
        textAlign="center"
        mb={2}
      >
        Friends ({friends.length})
      </Typography>

      {loading ? (
        <Box display="flex" justifyContent="center" py={2}>
          <CircularProgress size={25} />
        </Box>
      ) : error ? (
        <Typography color="error" textAlign="center" py={2}>
          {error}
        </Typography>
      ) : friends.length === 0 ? (
        <Typography variant="body2" color="gray" textAlign="center" py={2}>
          No friends yet.
        </Typography>
      ) : (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          gap={2}
          flexWrap="wrap"
        >
          {visibleFriends.map((friend) => (
            <Button
              key={friend.id}
              onClick={() => handleFriendClick(friend.username)}
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 0.7,
                minWidth: 75,
                color: "white",
                textTransform: "none",
                borderRadius: 2,
                px: 1,
                py: 1,
                "&:hover": {
                  backgroundColor: "rgba(255,255,255,0.08)",
                },
              }}
            >
              <Avatar
                src={friend.avatarUrl || undefined}
                alt={friend.username}
                sx={{ width: 44, height: 44 }}
              >
                {friend.username?.charAt(0)?.toUpperCase()}
              </Avatar>

              <Typography
                variant="caption"
                textAlign="center"
                sx={{
                  maxWidth: 85,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                @{friend.username}
              </Typography>
            </Button>
          ))}

          {friends.length > 3 && (
            <Button
              onClick={() => setDialogOpen(true)}
              sx={{
                color: "rgba(255,255,255,0.75)",
                textTransform: "none",
                borderRadius: 2,
                fontSize: 13,
              }}
            >
              View all
            </Button>
          )}
        </Box>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            backgroundColor: "#202020",
            color: "white",
            borderRadius: 3,
            border: "1px solid rgba(255,255,255,0.1)",
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          Friends ({friends.length})
          <IconButton
            onClick={() => setDialogOpen(false)}
            sx={{ color: "white" }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ borderColor: "rgba(255,255,255,0.12)" }}>
          <List disablePadding>
            {friends.map((friend, index) => (
              <React.Fragment key={friend.id}>
                <ListItem
                  component="button"
                  onClick={() => handleFriendClick(friend.username)}
                  sx={{
                    width: "100%",
                    border: 0,
                    background: "transparent",
                    color: "white",
                    textAlign: "left",
                    cursor: "pointer",
                    borderRadius: 2,
                    "&:hover": {
                      backgroundColor: "rgba(255,255,255,0.08)",
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar src={friend.avatarUrl || undefined}>
                      {friend.username?.charAt(0)?.toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>

                  <ListItemText
                    primary={`@${friend.username}`}
                    secondary={`${friend.firstName || ""} ${friend.lastName || ""}`}
                    secondaryTypographyProps={{
                      sx: { color: "rgba(255,255,255,0.55)" },
                    }}
                  />
                </ListItem>

                {index !== friends.length - 1 && (
                  <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />
                )}
              </React.Fragment>
            ))}
          </List>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default FriendsList;
