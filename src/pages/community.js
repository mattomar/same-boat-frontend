import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCategories } from "../store/categorySlice";
import { Box, Button, Typography, Grid, CircularProgress } from "@mui/material";

import PostCard from "../components/postCard";
import Header from "../components/header";
import CreatePostForm from "../components/CreatePostForm";
import { fetchAllPosts, fetchPostsByCategory } from "../store/postSlice";

const CategoryTabs = () => {
  const dispatch = useDispatch();

  const { items: categories, status: categoryStatus } = useSelector(
    (state) => state.category,
  );

  const { posts, loading, error } = useSelector((state) => state.posts);

const [selectedCategory, setSelectedCategory] = useState("all");  

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);



useEffect(() => {
  if (selectedCategory === "all") {
    dispatch(fetchAllPosts());
  } else if (selectedCategory) {
    dispatch(fetchPostsByCategory(selectedCategory));
  }
}, [selectedCategory, dispatch]);

  return (
    <>
      <Header />

      {categoryStatus !== "succeeded" ? (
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
      ) : (
        <Box
          sx={{
            width: "100%",
            maxWidth: "1200px",
            mx: "auto",
            px: { xs: 2, sm: 3 },
            pt: 3,
            pb: 5,
            color: "white",
          }}
        >
          {/* Create Post */}
          <Box
            sx={{
              maxWidth: "760px",
              mx: "auto",
              mb: 3,
            }}
          >
            <CreatePostForm categories={categories} userId={null} />
          </Box>

          {/* Category Navigation */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 1,
              mb: 3,
              pb: 2,
              flexWrap: "wrap",
              borderBottom: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <Button
              onClick={() => setSelectedCategory("all")}
              variant="text"
              sx={{
                borderRadius: "20px",
                px: 2,
                py: 0.8,
                textTransform: "none",
                fontSize: "0.85rem",
                fontWeight: selectedCategory === "all" ? 700 : 500,
                color:
                  selectedCategory === "all"
                    ? "#00e5ff"
                    : "rgba(255,255,255,0.65)",
                backgroundColor:
                  selectedCategory === "all"
                    ? "rgba(0,229,255,0.09)"
                    : "transparent",
                "&:hover": {
                  backgroundColor: "rgba(0,229,255,0.08)",
                },
              }}
            >
              All
            </Button>

            {categories
              .filter((category) => category.name.toLowerCase() !== "all")
              .map((category) => {
                const selected = selectedCategory === category.id;

                return (
                  <Button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    variant="text"
                    sx={{
                      flexShrink: 0,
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
          <Box sx={{ maxWidth: "760px", mx: "auto" }}>
            {loading ? (
              <Box
                sx={{
                  minHeight: 250,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <CircularProgress sx={{ color: "#00e5ff" }} />
              </Box>
            ) : error ? (
              <Box
                sx={{
                  minHeight: 250,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Typography sx={{ color: "#ff8a80" }}>
                  Error: {error}
                </Typography>
              </Box>
            ) : posts.length > 0 ? (
              <Grid container spacing={2}>
                {posts.map((post) => (
                  <Grid item xs={12} key={post.id}>
                    <PostCard post={post} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box
                sx={{
                  minHeight: 250,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 1,
                }}
              >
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
                  sx={{
                    color: "rgba(255,255,255,0.5)",
                    fontSize: "0.9rem",
                  }}
                >
                  Be the first to start a conversation.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      )}
    </>
  );
};

export default CategoryTabs;
