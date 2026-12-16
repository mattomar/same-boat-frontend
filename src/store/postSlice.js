import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { createPostApi } from "../utils/api";
import axios from "axios";

import API_URL from "../utils/serverUrl";
const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});


const fetchFeed = async (url, rejectWithValue) => {
  try {
    const response = await axios.get(url, authConfig());
    return response.data;
  } catch (err) {
    return rejectWithValue(
      err.response?.data?.message || "Failed to fetch posts",
    );
  }
};

// Fetch posts by category
export const fetchPostsByCategory = createAsyncThunk(
  "posts/fetchByCategory",
  async (categoryId, { rejectWithValue }) => {
    return fetchFeed(
      `${API_URL}/posts/category/${categoryId}`,
      rejectWithValue,
    );
  },
  {
    condition: (categoryId, { getState }) => {
      const state = getState().posts;
      const key = String(categoryId);

      return (
        state.feedStatus[key] !== "loading" &&
        state.feedStatus[key] !== "succeeded"
      );
    },
  },
);

// Fetch ALL posts
export const fetchAllPosts = createAsyncThunk(
  "posts/fetchAll",
  async (_, { rejectWithValue }) => {
    return fetchFeed(`${API_URL}/posts/all`, rejectWithValue);
  },
  {
    condition: (_, { getState }) => {
      const state = getState().posts;

      return (
        state.feedStatus.all !== "loading" &&
        state.feedStatus.all !== "succeeded"
      );
    },
  },
);


// Fetch posts by user
export const fetchPostsByUser = createAsyncThunk(
  "posts/fetchByUser",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/posts/user/${userId}`,
        authConfig(),
      );
      return response.data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to fetch user posts",
      );
    }
  },
);

export const fetchProfilePosts = createAsyncThunk(
  "posts/fetchProfilePosts",
  async ({ userId }, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/posts/user/${userId}`,
        authConfig(),
      );

      return {
        userId: String(userId),
        posts: response.data,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch profile posts",
      );
    }
  },
  {
    condition: ({ userId, force = false }, { getState }) => {
      if (force) return true;

      const state = getState().posts;
      const key = String(userId);

      return (
        state.userPostsStatus[key] !== "loading" &&
        state.userPostsStatus[key] !== "succeeded"
      );
    },
  },
);

// Fetch a single post by ID
export const fetchPostById = createAsyncThunk(
  "posts/fetchPostById",
  async (postId, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/posts/${postId}`,
        authConfig(),
      );
      return response.data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to fetch post",
      );
    }
  },
);


export const setPostLike = createAsyncThunk(
  "posts/setPostLike",
  async ({ postId, isLiked }, { rejectWithValue }) => {
    try {
      const response = isLiked
        ? await axios.delete(`${API_URL}/posts/${postId}/like`, authConfig())
        : await axios.post(`${API_URL}/posts/${postId}/like`, {}, authConfig());

      return response.data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to update post like",
      );
    }
  },
);


// Create a post
export const createPost = createAsyncThunk(
  "posts/createPost",
  async ({ formData }, { rejectWithValue }) => {
    try {
      const data = await createPostApi(formData);
      return data;
    } catch (err) {
      return rejectWithValue(err);
    }
  },
);

// Delete a post
export const deletePost = createAsyncThunk(
  "posts/deletePost",
  async (postId, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");

      await axios.delete(`${API_URL}/posts/${postId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return postId;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to delete post",
      );
    }
  },
);


const updatePostLikeInArray = (posts, postId, liked, likesCount) => {
  if (!Array.isArray(posts)) return;

  const post = posts.find((item) => String(item.id) === String(postId));

  if (post) {
    post.isLiked = liked;
    post.likesCount = likesCount;
  }
};

const updatePostLikeEverywhere = (state, postId, liked, likesCount) => {
  updatePostLikeInArray(state.posts, postId, liked, likesCount);

  Object.values(state.feedCache).forEach((feed) => {
    updatePostLikeInArray(feed, postId, liked, likesCount);
  });

  Object.values(state.userPostsById).forEach((posts) => {
    updatePostLikeInArray(posts, postId, liked, likesCount);
  });
};


const postSlice = createSlice({
  name: "posts",

  initialState: {
    posts: [],
    loading: false,
    error: null,
    postLoading: false,
    postError: null,

    // Community feed cache
    feedCache: {},
    feedStatus: {},
    feedError: {},

    // Separate profile cache
    userPostsById: {},
    userPostsStatus: {},
    userPostsError: {},

    likeStatus: {},
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      // Fetch category posts
      .addCase(fetchPostsByCategory.pending, (state, action) => {
        const key = String(action.meta.arg);

        state.feedStatus[key] = "loading";
        state.feedError[key] = null;
        state.loading = true;
        state.error = null;
        state.posts = [];
      })
      .addCase(fetchPostsByCategory.fulfilled, (state, action) => {
        const key = String(action.meta.arg);

        state.feedCache[key] = action.payload;
        state.feedStatus[key] = "succeeded";
        state.feedError[key] = null;

        state.loading = false;
        state.posts = action.payload;
      })
      .addCase(fetchPostsByCategory.rejected, (state, action) => {
        const key = String(action.meta.arg);

        state.feedStatus[key] = "failed";
        state.feedError[key] = action.payload || action.error.message;

        state.loading = false;
        state.error = action.payload || action.error.message;
      })

      // Fetch ALL posts
      .addCase(fetchAllPosts.pending, (state) => {
        state.feedStatus.all = "loading";
        state.feedError.all = null;
        state.loading = true;
        state.error = null;
        state.posts = [];
      })
      .addCase(fetchAllPosts.fulfilled, (state, action) => {
        state.feedCache.all = action.payload;
        state.feedStatus.all = "succeeded";
        state.feedError.all = null;

        state.loading = false;
        state.posts = action.payload;
      })
      .addCase(fetchAllPosts.rejected, (state, action) => {
        state.feedStatus.all = "failed";
        state.feedError.all = action.payload || action.error.message;

        state.loading = false;
        state.error = action.payload || action.error.message;
      })

      // Fetch user posts
      .addCase(fetchPostsByUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.posts = [];
      })
      .addCase(fetchPostsByUser.fulfilled, (state, action) => {
        state.loading = false;
        state.posts = action.payload;
      })
      .addCase(fetchPostsByUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })

      // Fetch profile posts
      .addCase(fetchProfilePosts.pending, (state, action) => {
        const userId = String(action.meta.arg.userId);

        state.userPostsStatus[userId] = "loading";
        state.userPostsError[userId] = null;
      })
      .addCase(fetchProfilePosts.fulfilled, (state, action) => {
        const { userId, posts } = action.payload;

        state.userPostsById[userId] = posts;
        state.userPostsStatus[userId] = "succeeded";
        state.userPostsError[userId] = null;
      })
      .addCase(fetchProfilePosts.rejected, (state, action) => {
        const userId = String(action.meta.arg.userId);

        state.userPostsStatus[userId] = "failed";
        state.userPostsError[userId] = action.payload || action.error.message;
      })

      // Fetch single post
      .addCase(fetchPostById.pending, (state) => {
        state.postLoading = true;
        state.postError = null;
      })
      .addCase(fetchPostById.fulfilled, (state, action) => {
        state.postLoading = false;

        const postId = String(action.payload.id);

        const existingIndex = state.posts.findIndex(
          (post) => String(post.id) === postId,
        );

        if (existingIndex !== -1) {
          state.posts[existingIndex] = action.payload;
        } else {
          state.posts.push(action.payload);
        }

        // Update the post in cached feeds
        Object.keys(state.feedCache).forEach((key) => {
          const feed = state.feedCache[key] || [];
          const index = feed.findIndex((post) => String(post.id) === postId);

          if (index !== -1) {
            feed[index] = action.payload;
          }
        });

        // Update cached profile posts
        Object.keys(state.userPostsById).forEach((userId) => {
          const profilePosts = state.userPostsById[userId] || [];
          const profileIndex = profilePosts.findIndex(
            (post) => String(post.id) === postId,
          );

          if (profileIndex !== -1) {
            profilePosts[profileIndex] = action.payload;
          }
        });
      })
      .addCase(fetchPostById.rejected, (state, action) => {
        state.postLoading = false;
        state.postError = action.payload || action.error.message;
      })
      // Create post
      .addCase(createPost.fulfilled, (state, action) => {
        const { userId, categoryId } = action.meta.arg;
        const newPost = action.payload;

        if (!newPost?.id) return;

        const postId = String(newPost.id);
        const categoryKey = String(categoryId);

        // All posts feed
        if (Array.isArray(state.feedCache.all)) {
          state.feedCache.all = [
            newPost,
            ...state.feedCache.all.filter((post) => String(post.id) !== postId),
          ];
        }

        // Matching category feed
        if (Array.isArray(state.feedCache[categoryKey])) {
          state.feedCache[categoryKey] = [
            newPost,
            ...state.feedCache[categoryKey].filter(
              (post) => String(post.id) !== postId,
            ),
          ];
        }

        // User profile posts
        if (userId) {
          const userKey = String(userId);
          const existingPosts = state.userPostsById[userKey] || [];

          state.userPostsById[userKey] = [
            newPost,
            ...existingPosts.filter((post) => String(post.id) !== postId),
          ];

          state.userPostsStatus[userKey] = "succeeded";
          state.userPostsError[userKey] = null;
        }
      })

      // Delete post
      .addCase(deletePost.fulfilled, (state, action) => {
        const deletedPostId = String(action.payload);

        state.posts = state.posts.filter(
          (post) => String(post.id) !== deletedPostId,
        );

        // Remove from every cached feed
        Object.keys(state.feedCache).forEach((key) => {
          state.feedCache[key] = (state.feedCache[key] || []).filter(
            (post) => String(post.id) !== deletedPostId,
          );
        });

        // Remove from cached profile posts
        Object.keys(state.userPostsById).forEach((userId) => {
          state.userPostsById[userId] = (
            state.userPostsById[userId] || []
          ).filter((post) => String(post.id) !== deletedPostId);
        });
      })
      .addCase(deletePost.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
      })
      
      
      // Like / Unlike post
      .addCase(setPostLike.pending, (state, action) => {
        const postId = String(action.meta.arg.postId);
        state.likeStatus[postId] = "loading";
      })
      .addCase(setPostLike.fulfilled, (state, action) => {
        const { postId, liked, likesCount } = action.payload;
        const key = String(postId);

        state.likeStatus[key] = "succeeded";

        updatePostLikeEverywhere(
          state,
          postId,
          liked,
          likesCount,
        );
      })
      .addCase(setPostLike.rejected, (state, action) => {
        const postId = String(action.meta.arg.postId);

        state.likeStatus[String(postId)] = "failed";
      });

  },
  
});


export default postSlice.reducer;
