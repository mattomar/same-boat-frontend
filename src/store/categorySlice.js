import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import API_URL from "../utils/serverUrl";

export const fetchCategories = createAsyncThunk(
  "categories/fetchAll",

  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/posts/categories`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch categories",
      );
    }
  },

  {
    condition: (_, { getState }) => {
      const status = getState().category.status;

      // Prevent duplicate requests.
      if (status === "loading" || status === "succeeded") {
        return false;
      }

      return true;
    },
  },
);

const categorySlice = createSlice({
  name: "categories",

  initialState: {
    items: [],
    status: "idle",
    error: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })

      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
      })

      .addCase(fetchCategories.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      });
  },
});

export default categorySlice.reducer;
