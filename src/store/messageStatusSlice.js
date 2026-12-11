import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getMessageStatus } from "../utils/api";



export const fetchMessageStatus = createAsyncThunk(
  "messageStatus/fetch",
  async ({ userId }, { rejectWithValue }) => {
    try {
      const data = await getMessageStatus(userId);

      return {
        userId: String(userId),
        data,
      };
    } catch (error) {
      return rejectWithValue(
        error?.message || "Could not check messaging status.",
      );
    }
  },
  {
    condition: ({ userId, force = false }, { getState }) => {
      const key = String(userId);
      const state = getState().messageStatus;
      const status = state.status[key];

      if (status === "loading") return false;
      if (status === "succeeded" && !force) return false;

      return true;
    },
  },
);



const initialState = {
  byUserId: {},
  status: {},
  error: {},
};

const messageStatusSlice = createSlice({
  name: "messageStatus",
  initialState,
  reducers: {
    clearMessageStatuses: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMessageStatus.pending, (state, action) => {
        const key = String(action.meta.arg.userId);
        state.status[key] = "loading";
        delete state.error[key];
      })
      .addCase(fetchMessageStatus.fulfilled, (state, action) => {
        const { userId, data } = action.payload;
        state.byUserId[userId] = data;
        state.status[userId] = "succeeded";
        delete state.error[userId];
      })
      .addCase(fetchMessageStatus.rejected, (state, action) => {
        const key = String(action.meta.arg.userId);

        if (action.meta.condition) return;

        state.status[key] = "failed";
        state.error[key] =
          action.payload ||
          action.error.message ||
          "Could not check messaging status.";
      });
  },
});

export const { clearMessageStatuses } = messageStatusSlice.actions;

export default messageStatusSlice.reducer;
