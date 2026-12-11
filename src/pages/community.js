import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Button,
  Typography,
  Stack,
  CircularProgress,
} from "@mui/material";

import PostCard from "../components/postCard";
import CreatePostForm from "../components/CreatePostForm";
import { fetchCategories } from "../store/categorySlice";
import { fetchAllPosts, fetchPostsByCategory } from "../store/postSlice";

const stateBoxStyle = {
  minHeight: 250,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  alignItems: "center",
  textAlign: "center",
  gap: 1,
};

const CategoryTabs = () => {
  const dispatch = useDispatch();

  const { items: categories, status: categoryStatus } = useSelector(
    (state) => state.category,
  );

  const { posts, loading, error, feedCache, feedStatus, feedError } =
    useSelector((state) => state.posts);

  const [selectedCategory, setSelectedCategory] = useState("all");

  const feedKey = selectedCategory === "all" ? "all" : String(selectedCategory);

  const cachedPosts = feedCache?.[feedKey];
  const currentFeedStatus = feedStatus?.[feedKey];

  useEffect(() => {
    if (categoryStatus === "idle" || categoryStatus === "failed") {
      dispatch(fetchCategories());
    }
  }, [dispatch, categoryStatus]);

  useEffect(() => {
    if (currentFeedStatus === "succeeded") {
      return;
    }

    if (selectedCategory === "all") {
      dispatch(fetchAllPosts());
    } else if (selectedCategory) {
      dispatch(fetchPostsByCategory(selectedCategory));
    }
  }, [dispatch, selectedCategory, currentFeedStatus]);

  if (categoryStatus !== "succeeded") {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "50vh",
        }}
      >
        <CircularProgress sx={{ color: "#00e5ff" }} />
      </Box>
    );
  }

  const tabs = [
    { id: "all", name: "All" },
    ...categories.filter((c) => c.name.toLowerCase() !== "all"),
  ];

  const displayedPosts =
    currentFeedStatus === "succeeded" && cachedPosts ? cachedPosts : posts;

  const displayedLoading =
    currentFeedStatus === "loading" ||
    (currentFeedStatus !== "succeeded" && loading);

  const displayedError =
    currentFeedStatus === "failed" ? feedError?.[feedKey] : error;

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: "1200px",
        boxSizing: "border-box",
        mx: "auto",
        px: { xs: 2, sm: 3 },
        pt: 3,
        pb: 5,
        color: "white",
      }}
    >
      {/* Create Post */}
      <Box sx={{ width: "100%", maxWidth: "760px", mx: "auto", mb: 3 }}>
        <CreatePostForm categories={categories} userId={null} />
      </Box>

      {/* Category Navigation */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1,
          mb: 3,
          pb: 2,
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        {tabs.map((category) => {
          const selected = selectedCategory === category.id;

          return (
            <Button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              variant="text"
              sx={{
                borderRadius: "20px",
                px: 2,
                py: 0.8,
                textTransform: "none",
                fontSize: "0.85rem",
                fontWeight: selected ? 700 : 500,
                color: selected ? "#00e5ff" : "rgba(255,255,255,0.65)",
                backgroundColor: selected
                  ? "rgba(0,229,255,0.09)"
                  : "transparent",
                "&:hover": {
                  backgroundColor: "rgba(0,229,255,0.08)",
                },
              }}
            >
              {category.name}
            </Button>
          );
        })}
      </Box>

      {/* Posts Feed */}
      <Box sx={{ width: "100%", maxWidth: "760px", mx: "auto" }}>
        {displayedLoading ? (
          <Box sx={stateBoxStyle}>
            <CircularProgress sx={{ color: "#00e5ff" }} />
          </Box>
        ) : displayedError ? (
          <Box sx={stateBoxStyle}>
            <Typography sx={{ color: "#ff8a80" }}>
              Error: {displayedError}
            </Typography>
          </Box>
        ) : displayedPosts?.length > 0 ? (
          <Stack spacing={2}>
            {displayedPosts.map((post) => (
              <Box key={post.id} sx={{ width: "100%", minWidth: 0 }}>
                <PostCard post={post} />
              </Box>
            ))}
          </Stack>
        ) : (
          <Box sx={stateBoxStyle}>
            <Typography
              sx={{
                color: "rgba(255,255,255,0.9)",
                fontSize: "1.1rem",
                fontWeight: 600,
              }}
            >
              No posts yet
            </Typography>
            <Typography
              sx={{ color: "rgba(255,255,255,0.5)", fontSize: "0.9rem" }}
            >
              Be the first to start a conversation.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default CategoryTabs;
