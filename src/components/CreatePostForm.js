import React, { useState } from "react";
import {
  TextField,
  Button,
  Box,
  Typography,
  IconButton,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { useDispatch } from "react-redux";
import {
  createPost,
  fetchPostsByCategory,
  fetchProfilePosts,
} from "../store/postSlice";
import { PhotoCamera, Gif, YouTube, Add, Close } from "@mui/icons-material";
import GiphyPicker from "../components/giphyPicker";

const CreatePostForm = ({ categories, userId }) => {
  const dispatch = useDispatch();

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [form, setForm] = useState({
    content: "",
    categoryId: "",
    photo: null,
    gifUrl: "",
    youtubeUrl: "",
  });

  const [gifModalOpen, setGifModalOpen] = useState(false);
  const [youtubeModalOpen, setYoutubeModalOpen] = useState(false);
  const [youtubeUrlInput, setYoutubeUrlInput] = useState("");
  const [youtubeError, setYoutubeError] = useState("");

  const [errors, setErrors] = useState({
    content: false,
    categoryId: false,
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      content: !form.content.trim(),
      categoryId: !form.categoryId,
    };

    setErrors(newErrors);

    if (Object.values(newErrors).includes(true)) return;

    const formData = new FormData();

    const finalForm = {
      ...form,
      categoryId: form.categoryId ? Number(form.categoryId) : "",
    };

    for (let key in finalForm) {
      if (finalForm[key] !== null && finalForm[key] !== undefined) {
        formData.append(key, finalForm[key]);
      }
    }

    try {
      const result = await dispatch(createPost(formData)).unwrap();

if (userId) {
  await dispatch(
    fetchProfilePosts({
      userId,
      force: true,
    }),
  ).unwrap();
} else {
  await dispatch(fetchPostsByCategory(finalForm.categoryId)).unwrap();
}

      console.log("✅ Post created:", result);

      setForm({
        content: "",
        categoryId: "",
        photo: null,
        gifUrl: "",
        youtubeUrl: "",
      });

      setYoutubeUrlInput("");
      setErrors({ content: false, categoryId: false });
      setIsFormOpen(false);
    } catch (error) {
      console.error("❌ Failed to create post:", error);
    }
  };

const handleYoutubeUrlSubmit = () => {
  const trimmedUrl = youtubeUrlInput.trim();

  if (!trimmedUrl) {
    setYoutubeError("Please enter a YouTube URL.");
    return;
  }

  if (!isValidYouTubeUrl(trimmedUrl)) {
    setYoutubeError("Please enter a valid YouTube video link.");
    return;
  }

  setForm((prev) => ({
    ...prev,
    youtubeUrl: trimmedUrl,
  }));

  setYoutubeUrlInput("");
  setYoutubeError("");
  setYoutubeModalOpen(false);
};

  const handleRemoveYoutube = () => {
    setForm((prev) => ({
      ...prev,
      youtubeUrl: "",
    }));
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setYoutubeModalOpen(false);
    setYoutubeUrlInput("");
  };
  const isValidYouTubeUrl = (url) => {
    try {
      const parsedUrl = new URL(url);

      const validDomains = [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtu.be",
        "youtube-nocookie.com",
        "www.youtube-nocookie.com",
      ];

      if (!validDomains.includes(parsedUrl.hostname.toLowerCase())) {
        return false;
      }

      let videoId = "";

      if (parsedUrl.hostname.includes("youtu.be")) {
        videoId = parsedUrl.pathname.split("/")[1];
      } else if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      } else if (
        parsedUrl.pathname.startsWith("/shorts/") ||
        parsedUrl.pathname.startsWith("/embed/")
      ) {
        videoId = parsedUrl.pathname.split("/")[2];
      }

      return /^[a-zA-Z0-9_-]{11}$/.test(videoId || "");
    } catch {
      return false;
    }
  };

  return (
    <Box maxWidth="500px" width="100%" m="0 auto">
      {/* Collapsed Create Post Button */}
      {!isFormOpen && (
        <Box display="flex" justifyContent="center" width="100%">
          <Button
            onClick={() => setIsFormOpen(true)}
            startIcon={<Add />}
            variant="contained"
            sx={{
              width: "fit-content",
              minWidth: 0,
              borderRadius: "24px",
              backgroundColor: "#333",
              color: "white",
              px: 2.5,
              py: 1,
              textTransform: "none",
              fontSize: "1rem",
              boxShadow: "none",
              "&:hover": {
                backgroundColor: "#444",
                boxShadow: "none",
              },
            }}
          >
            Create a post...
          </Button>
        </Box>
      )}

      {/* Expanded Create Post Form */}
      {isFormOpen && (
        <Box
          component="form"
          onSubmit={handleSubmit}
          p={2}
          borderRadius={3}
          display="flex"
          flexDirection="column"
          gap={2}
          sx={{
            backgroundColor: "#242424",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
          }}
        >
          {/* Form Header */}
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="h6" fontWeight={700} color="white">
              Create post
            </Typography>

            <IconButton
              onClick={handleCloseForm}
              type="button"
              sx={{ color: "white" }}
            >
              <Close />
            </IconButton>
          </Box>

          {/* Content */}
          <TextField
            fullWidth
            placeholder="What's on your mind?"
            name="content"
            multiline
            rows={3}
            value={form.content}
            onChange={handleChange}
            variant="filled"
            size="small"
            required
            error={errors.content}
            helperText={errors.content ? "Content is required" : ""}
            InputProps={{
              style: {
                color: "white",
                backgroundColor: "#333",
                borderRadius: 8,
              },
            }}
            InputLabelProps={{ style: { color: "white" } }}
          />

          {/* Category */}
          <TextField
            select
            fullWidth
            name="categoryId"
            label="Category"
            value={form.categoryId}
            onChange={handleChange}
            variant="filled"
            size="small"
            required
            error={errors.categoryId}
            helperText={errors.categoryId ? "Category is required" : ""}
            InputProps={{
              style: {
                color: "white",
                backgroundColor: "#333",
                borderRadius: 8,
              },
            }}
            InputLabelProps={{ style: { color: "white" } }}
            SelectProps={{
              MenuProps: {
                PaperProps: {
                  sx: {
                    backgroundColor: "#333",
                    color: "white",
                  },
                },
              },
            }}
          >
            {categories.map((cat) => (
              <MenuItem key={cat.id} value={cat.id}>
                {cat.name}
              </MenuItem>
            ))}
          </TextField>

          {/* Media Buttons */}
          <Box
            display="flex"
            gap={1}
            alignItems="center"
            justifyContent="space-between"
          >
            <Box display="flex" gap={1} alignItems="center">
              <input
                accept="image/*"
                style={{ display: "none" }}
                id="upload-photo"
                type="file"
                name="photo"
                onChange={handleFileChange}
              />

              <label htmlFor="upload-photo">
                <IconButton component="span" size="small">
                  <PhotoCamera sx={{ color: "white" }} />
                </IconButton>
              </label>

              <IconButton
                onClick={() => setGifModalOpen(true)}
                size="small"
                type="button"
              >
                <Gif sx={{ color: "white" }} />
              </IconButton>

              <IconButton
                onClick={() => setYoutubeModalOpen(true)}
                size="small"
                type="button"
              >
                <YouTube sx={{ color: "white" }} />
              </IconButton>
            </Box>

            <Button
              type="submit"
              variant="contained"
              sx={{
                borderRadius: "20px",
                minWidth: "100px",
                padding: "6px 20px",
                backgroundColor: "#1976D2",
                color: "white",
                "&:hover": {
                  backgroundColor: "#1565C0",
                },
              }}
            >
              Post
            </Button>
          </Box>

          {/* Photo Preview */}
          {form.photo && (
            <Box mt={1}>
              <img
                src={URL.createObjectURL(form.photo)}
                alt="Selected upload"
                width="100%"
                style={{
                  borderRadius: 8,
                  maxHeight: 300,
                  objectFit: "contain",
                }}
              />

              <Button
                type="button"
                color="error"
                size="small"
                onClick={() => setForm((prev) => ({ ...prev, photo: null }))}
              >
                Remove photo
              </Button>
            </Box>
          )}

          {/* GIF Preview */}
          {form.gifUrl && (
            <Box mt={1}>
              <img
                src={form.gifUrl}
                alt="Selected GIF"
                width="100%"
                style={{
                  borderRadius: 8,
                  maxHeight: 300,
                  objectFit: "contain",
                }}
              />

              <Button
                type="button"
                color="error"
                size="small"
                onClick={() => setForm((prev) => ({ ...prev, gifUrl: "" }))}
              >
                Remove GIF
              </Button>
            </Box>
          )}

          {/* Selected YouTube Link */}
          {form.youtubeUrl && (
            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              gap={1}
              sx={{
                backgroundColor: "#333",
                padding: 1,
                borderRadius: 2,
              }}
            >
              <Box display="flex" alignItems="center" gap={1} minWidth={0}>
                <YouTube sx={{ color: "#ff0000" }} />
                <Typography
                  color="white"
                  sx={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  YouTube link added
                </Typography>
              </Box>

              <Button
                type="button"
                size="small"
                color="error"
                onClick={handleRemoveYoutube}
              >
                Remove
              </Button>
            </Box>
          )}
        </Box>
      )}

      {/* YouTube Link Modal */}
      <Dialog
        open={youtubeModalOpen}
        onClose={() => setYoutubeModalOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            backgroundColor: "#242424",
            color: "white",
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle
          display="flex"
          alignItems="center"
          justifyContent="space-between"
        >
          <Box display="flex" alignItems="center" gap={1}>
            <YouTube sx={{ color: "#ff0000" }} />
            Add YouTube video
          </Box>

          <IconButton
            onClick={() => setYoutubeModalOpen(false)}
            sx={{ color: "white" }}
          >
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            placeholder="Paste YouTube video URL"
            value={youtubeUrlInput}
            onChange={(e) => {
              setYoutubeUrlInput(e.target.value);
              setYoutubeError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleYoutubeUrlSubmit();
              }
            }}
            error={Boolean(youtubeError)}
            helperText={youtubeError}
            variant="filled"
            sx={{
              input: { color: "white" },
              backgroundColor: "#333",
              borderRadius: 1,
            }}
          />

          <Typography variant="caption" color="gray">
            Supports YouTube video, Shorts, and youtu.be links.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => {
              setYoutubeModalOpen(false);
              setYoutubeUrlInput("");
            }}
            sx={{ color: "white" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleYoutubeUrlSubmit}
            disabled={!youtubeUrlInput.trim()}
            sx={{
              backgroundColor: "#1976D2",
              "&:hover": { backgroundColor: "#1565C0" },
            }}
          >
            Add video
          </Button>
        </DialogActions>
      </Dialog>

      {/* Giphy Picker */}
      <GiphyPicker
        open={gifModalOpen}
        onClose={() => setGifModalOpen(false)}
        onSelect={(url) => {
          setForm((prev) => ({
            ...prev,
            gifUrl: url,
          }));
          setGifModalOpen(false);
        }}
      />
    </Box>
  );
};

export default CreatePostForm;
