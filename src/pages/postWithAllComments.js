import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Typography, CircularProgress, Box } from "@mui/material";
import { useParams } from "react-router-dom";

import { fetchComments } from "../store/commentSlice";
import { fetchPostById } from "../store/postSlice";
import PostCard from "../components/postCard";

const PostWithAllComments = () => {
  const { postId } = useParams();
  const dispatch = useDispatch();

  const post = useSelector((state) =>
    state.posts.posts.find((p) => String(p.id) === String(postId)),
  );
  const postLoading = useSelector((state) => state.posts.postLoading);
  const postError = useSelector((state) => state.posts.postError);

  useEffect(() => {
    dispatch(fetchPostById(postId));
    dispatch(fetchComments(postId));
  }, [dispatch, postId]);

  if (postLoading && !post) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  if (!post) {
    return (
      <Typography textAlign="center" p={4}>
        {postError || "Post not found"}
      </Typography>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 750,
        boxSizing: "border-box", // keeps the padding inside the screen
        mx: "auto",
        px: { xs: 1.5, sm: 2 },
        py: 3,
        // stop the card from being wider than the screen or sitting left
        "& > *": {
          width: "100% !important",
          maxWidth: "100% !important",
          marginLeft: "auto !important",
          marginRight: "auto !important",
          boxSizing: "border-box",
          overflowWrap: "anywhere",
        },
        "& img, & video": { maxWidth: "100%" },
      }}
    >
      <PostCard post={post} showAllComments={true} />
    </Box>
  );
};

export default PostWithAllComments;
