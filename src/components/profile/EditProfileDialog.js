import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Avatar,
  Box,
  Typography,
  Alert,
  CircularProgress,
} from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import { updateUserProfile } from "../../store/userSlice";

const EditProfileDialog = ({ open, onClose, userProfile }) => {
  const dispatch = useDispatch();

  const updating = useSelector((state) => state.user.updatingProfile);

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  useEffect(() => {
    if (open && userProfile) {
      setUsername(userProfile.username || "");
      setBio(userProfile.profile?.bio || "");
      setAvatarFile(null);
      setPreview(userProfile.profile?.avatarUrl || "");
      setError("");
      setFirstName(userProfile.firstName || "");
      setLastName(userProfile.lastName || "");
    }
  }, [open, userProfile]);

  useEffect(() => {
    if (!avatarFile) return;

    const objectUrl = URL.createObjectURL(avatarFile);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5MB.");
      return;
    }

    setError("");
    setAvatarFile(file);
  };

  const handleSave = async () => {
    const trimmedUsername = username.trim();

    if (!firstName.trim() || !lastName.trim()) {
      setError("First and last name are required.");
      return;
    }

    if (trimmedUsername.length < 3 || trimmedUsername.length > 25) {
      setError("Username must be between 3 and 25 characters.");
      return;
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUsername)) {
      setError(
        "Username can only contain letters, numbers, dots, underscores, and hyphens.",
      );
      return;
    }

    try {
      setError("");

      await dispatch(
        updateUserProfile({
          userId: userProfile.id,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          username: trimmedUsername,
          bio: bio.trim(),
          avatarFile,
        }),
      ).unwrap();

      onClose();
    } catch (err) {
      setError(
        typeof err === "string"
          ? err
          : err?.message || "Could not update your profile.",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={updating ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Edit Profile</DialogTitle>

      <DialogContent>
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          gap={2}
          py={2}
        >
          <Avatar
            src={preview}
            sx={{
              width: 110,
              height: 110,
              fontSize: 36,
            }}
          >
            {username?.charAt(0)?.toUpperCase()}
          </Avatar>

          <Button
            component="label"
            variant="outlined"
            startIcon={<PhotoCameraOutlinedIcon />}
            disabled={updating}
          >
            Change picture
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
            />
          </Button>

          <Typography variant="caption" color="text.secondary">
            JPG, PNG or other image formats. Maximum 5MB.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          fullWidth
          label="First name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          margin="normal"
          disabled={updating}
        />

        <TextField
          fullWidth
          label="Last name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          margin="normal"
          disabled={updating}
        />

        <TextField
          fullWidth
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          margin="normal"
          inputProps={{ maxLength: 25 }}
          disabled={updating}
        />

        <TextField
          fullWidth
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          margin="normal"
          multiline
          minRows={3}
          maxRows={6}
          inputProps={{ maxLength: 300 }}
          helperText={`${bio.length}/300`}
          disabled={updating}
        />
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={updating}>
          Cancel
        </Button>

        <Button
          variant="contained"
          onClick={handleSave}
          disabled={updating || !username.trim()}
        >
          {updating ? (
            <CircularProgress size={22} color="inherit" />
          ) : (
            "Save Changes"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditProfileDialog;
