import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { checkBlockStatus } from "../utils/api";

export const fetchBlockStatus = createAsyncThunk(
  "blocks/fetchBlockStatus",
  async (userId, { rejectWithValue }) => {
    try {
      const data = await checkBlockStatus(userId);

      return {
        userId: String(userId),
        blockedByMe: Boolean(data.blockedByMe),
        blockedMe: Boolean(data.blockedMe),
        isBlocked:
          Boolean(data.blockedByMe) ||
          Boolean(data.blockedMe) ||
          Boolean(data.isBlocked),
      };
    } catch (error) {
      return rejectWithValue(error.message || "Could not check block status.");
    }
  },
  {
    condition: (userId, { getState }) => {
      const key = String(userId);
      const status = getState().blocks?.status?.[key];

      // Don't fetch if already cached or currently loading.
      return status !== "succeeded" && status !== "loading";
    },
  },
);

const initialState = {
  byUserId: {},
  status: {},
  error: {},
};

const blockSlice = createSlice({
  name: "blocks",
  initialState,
  reducers: {
    setBlockStatus: (state, action) => {
      const { userId, blockedByMe, blockedMe } = action.payload;
      const key = String(userId);

      state.byUserId[key] = {
        blockedByMe: Boolean(blockedByMe),
        blockedMe: Boolean(blockedMe),
        isBlocked: Boolean(blockedByMe) || Boolean(blockedMe),
      };

      state.status[key] = "succeeded";
      delete state.error[key];
    },

    clearBlockStatuses: () => initialState,
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchBlockStatus.pending, (state, action) => {
        const key = String(action.meta.arg);
        state.status[key] = "loading";
        delete state.error[key];
      })
      .addCase(fetchBlockStatus.fulfilled, (state, action) => {
        const { userId, ...data } = action.payload;

        state.byUserId[userId] = data;
        state.status[userId] = "succeeded";
        delete state.error[userId];
      })
      .addCase(fetchBlockStatus.rejected, (state, action) => {
        const key = String(action.meta.arg);

        // A skipped request should not overwrite the existing status.
        if (action.meta.condition) return;

        state.status[key] = "failed";
        state.error[key] =
          action.payload ||
          action.error.message ||
          "Could not check block status.";
      });
  },
});

export const { setBlockStatus, clearBlockStatuses } = blockSlice.actions;

export default blockSlice.reducer;
