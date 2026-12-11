import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";


import API_URL from "../utils/serverUrl";
export const fetchCategories = createAsyncThunk(
    "categories/fetchAll",
    async () => {
      const response = await axios.get(`${API_URL}/posts/categories`);
      return response.data;
    }
  );

const categorySlice = createSlice({
  name: "categories",
  initialState: {
    items: [],
    status: "idle",
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
      });
  },
});

export default categorySlice.reducer;