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
    loading: false,
    updatingProfile: false,
    error: null,
    updateProfileError: null,
  },

  reducers: {
    clearProfile(state, action) {
      delete state.profiles[action.payload];
      state.error = null;
      state.loading = false;
    },
  },

  extraReducers: (builder) => {
    builder

      // FETCH PROFILE
      .addCase(fetchUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false;

        const user = action.payload;
        const username = action.meta.arg;

        // Cache by username for profile routes.
        state.profiles[username] = JSON.parse(JSON.stringify(user));

        // Keep the numeric ID entry for compatibility with existing code.
        state.profiles[user.id] = JSON.parse(JSON.stringify(user));
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.loading = false;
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

          // Keep both cache entries in sync.
          state.profiles[user.id] = updatedProfile;

          if (user.username) {
            state.profiles[user.username] = updatedProfile;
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
