import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

import API_URL from "../utils/serverUrl";

// FETCH USER PROFILE
export const fetchUserProfile = createAsyncThunk(
  "user/fetchUserProfile",

  async (username, thunkAPI) => {
    try {
      const response = await axios.get(
        `${API_URL}/profile/${encodeURIComponent(username)}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      console.error("Error fetching user profile:", error.response || error);

      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Error fetching profile",
      );
    }
  },

  {
    condition: (username, { getState }) => {
      const state = getState().user;
      const key = String(username);

      // Already cached?
      if (state.profiles[key]) {
        return false;
      }

      // Already being requested?
      if (state.statusByUsername[key] === "loading") {
        return false;
      }

      return true;
    },
  },
);

// UPDATE OWN PROFILE
export const updateUserProfile = createAsyncThunk(
  "user/updateUserProfile",

  async ({ firstName, lastName, username, bio, avatarFile }, thunkAPI) => {
    try {
      const formData = new FormData();

      formData.append("firstName", firstName);
      formData.append("lastName", lastName);
      formData.append("username", username);
      formData.append("bio", bio);

      if (avatarFile) {
        formData.append("avatar", avatarFile);
      }

      const response = await axios.put(`${API_URL}/profile/edit`, formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      return response.data;
    } catch (error) {
      console.error("Error updating profile:", error.response || error);

      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to update profile",
      );
    }
  },
);

const userSlice = createSlice({
  name: "user",

  initialState: {
    profiles: {},
    statusByUsername: {},
    loading: false,
    updatingProfile: false,
    error: null,
    updateProfileError: null,
  },

  reducers: {
    clearProfile(state, action) {
      const key = String(action.payload);

      delete state.profiles[key];
      delete state.statusByUsername[key];

      state.error = null;
      state.loading = false;
    },
  },

  extraReducers: (builder) => {
    builder

      // FETCH PROFILE
      .addCase(fetchUserProfile.pending, (state, action) => {
        const key = String(action.meta.arg);

        state.statusByUsername[key] = "loading";
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false;

        const user = action.payload;
        const username = String(action.meta.arg);

        // Cache by username for profile routes.
        state.profiles[username] = user;

        // Keep numeric ID entry for compatibility.
        state.profiles[user.id] = user;

        state.statusByUsername[username] = "succeeded";
      })

      .addCase(fetchUserProfile.rejected, (state, action) => {
        const key = String(action.meta.arg);

        if (action.meta.condition) return;

        state.loading = false;
        state.statusByUsername[key] = "failed";
        state.error = action.payload;
      })

      // UPDATE PROFILE
      .addCase(updateUserProfile.pending, (state) => {
        state.updatingProfile = true;
        state.updateProfileError = null;
      })

      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.updatingProfile = false;
        state.updateProfileError = null;

        const { user, profile } = action.payload;

        if (user?.id) {
          const updatedProfile = {
            ...state.profiles[user.id],
            ...user,
            profile: {
              ...state.profiles[user.id]?.profile,
              ...profile,
            },
          };

          state.profiles[user.id] = updatedProfile;

          if (user.username) {
            state.profiles[user.username] = updatedProfile;
            state.statusByUsername[user.username] = "succeeded";
          }
        }
      })

      .addCase(updateUserProfile.rejected, (state, action) => {
        state.updatingProfile = false;
        state.updateProfileError = action.payload;
      });
  },
});

export const { clearProfile } = userSlice.actions;

export default userSlice.reducer;
