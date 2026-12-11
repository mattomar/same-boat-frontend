import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import API_URL from "../utils/serverUrl";

// Fetch the friends displayed on a user's profile
export const fetchProfileFriends = createAsyncThunk(
  "friends/fetchProfileFriends",
  async (username, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/friends/list/${encodeURIComponent(username)}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      return {
        username,
        friends: Array.isArray(response.data) ? response.data : [],
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Could not load friends.",
      );
    }
  },
  {
    condition: (username, { getState }) => {
      const state = getState().friends;
      const key = String(username);

      return (
        state.profileFriendsStatus[key] !== "loading" &&
        state.profileFriendsStatus[key] !== "succeeded"
      );
    },
  },
);

export const fetchProfileFriendStatus = createAsyncThunk(
  "friends/fetchProfileFriendStatus",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/friends/status/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      return {
        userId: String(userId),
        status: response.data.status || "none",
        requestId: response.data.requestId || null,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Could not fetch friend status.",
      );
    }
  },
  {
    condition: (userId, { getState }) => {
      const state = getState().friends;
      const key = String(userId);

      return (
        state.relations[key] === undefined &&
        state.friendStatusLoading[key] !== true
      );
    },
  },
);

const initialState = {
  relations: {},

  // Friends lists belonging to individual profiles
  profileFriendsByUsername: {},
  profileFriendsStatus: {},
  profileFriendsError: {},
  friendRequestIds: {},
  friendStatusLoading: {},
  friendStatusError: {},
};

const friendSlice = createSlice({
  name: "friends",
  initialState,

  reducers: {
    setFriendStatus: (state, action) => {
      const { userId, status, requestId } = action.payload;
      const key = String(userId);

      state.relations[key] = status;

      if ("requestId" in action.payload) {
        state.friendRequestIds[key] = requestId;
      }
    },

    setBulkStatuses: (state, action) => {
      state.relations = {
        ...state.relations,
        ...action.payload,
      };
    },

    setProfileFriends: (state, action) => {
      const { username, friends } = action.payload;

      state.profileFriendsByUsername[username] = friends;
      state.profileFriendsStatus[username] = "succeeded";
      state.profileFriendsError[username] = null;
    },

    invalidateProfileFriends: (state, action) => {
      const username = String(action.payload);

      delete state.profileFriendsByUsername[username];
      delete state.profileFriendsStatus[username];
      delete state.profileFriendsError[username];
    },
  },

  extraReducers: (builder) => {
    builder
      // ==============================
      // PROFILE FRIENDS LIST
      // ==============================
      .addCase(fetchProfileFriends.pending, (state, action) => {
        const username = String(action.meta.arg);

        state.profileFriendsStatus[username] = "loading";
        state.profileFriendsError[username] = null;
      })

      .addCase(fetchProfileFriends.fulfilled, (state, action) => {
        const { username, friends } = action.payload;

        state.profileFriendsByUsername[username] = friends;
        state.profileFriendsStatus[username] = "succeeded";
        state.profileFriendsError[username] = null;
      })

      .addCase(fetchProfileFriends.rejected, (state, action) => {
        const username = String(action.meta.arg);

        state.profileFriendsStatus[username] = "failed";
        state.profileFriendsError[username] =
          action.payload || action.error.message;
      })

      // ==============================
      // PROFILE FRIEND STATUS
      // ==============================
      .addCase(fetchProfileFriendStatus.pending, (state, action) => {
        const userId = String(action.meta.arg);

        state.friendStatusLoading[userId] = true;
        state.friendStatusError[userId] = null;
      })

      .addCase(fetchProfileFriendStatus.fulfilled, (state, action) => {
        const { userId, status, requestId } = action.payload;

        state.relations[userId] = status;
        state.friendRequestIds[userId] = requestId;
        state.friendStatusLoading[userId] = false;
        state.friendStatusError[userId] = null;
      })

      .addCase(fetchProfileFriendStatus.rejected, (state, action) => {
        const userId = String(action.meta.arg);

        state.friendStatusLoading[userId] = false;
        state.friendStatusError[userId] =
          action.payload || action.error.message;
      });
  },
});

export const {
  setFriendStatus,
  setBulkStatuses,
  setProfileFriends,
  invalidateProfileFriends,
} = friendSlice.actions;

export default friendSlice.reducer;
