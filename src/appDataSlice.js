import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

import API_URL from "./utils/serverUrl";
import {
  getNotifications,
  getConversations,
  getIncomingMessageRequests,
  getOutgoingMessageRequests,
} from "./utils/api";

// ======================================
// INITIAL APP DATA FETCH
// ======================================
export const fetchInitialAppData = createAsyncThunk(
  "appData/fetchInitial",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");
      const username = localStorage.getItem("username");

      if (!token || !username) {
        throw new Error("Authentication information is missing.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [
        notifications,
        conversations,
        incomingRequests,
        outgoingRequests,
        friendsResponse,
      ] = await Promise.all([
        getNotifications(),
        getConversations(),
        getIncomingMessageRequests(),
        getOutgoingMessageRequests(),
        axios.get(
          `${API_URL}/api/friends/list/${encodeURIComponent(username)}`,
          { headers },
        ),
      ]);

      return {
        notifications: Array.isArray(notifications) ? notifications : [],
        conversations: Array.isArray(conversations) ? conversations : [],
        incomingRequests: Array.isArray(incomingRequests)
          ? incomingRequests
          : [],
        outgoingRequests: Array.isArray(outgoingRequests)
          ? outgoingRequests
          : [],
        friends: Array.isArray(friendsResponse.data)
          ? friendsResponse.data
          : [],
      };
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to initialize app data.",
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { status, initializedForUser } = getState().appData;
      const currentUserId = localStorage.getItem("userId");

      if (status === "loading") return false;

      if (status === "succeeded" && initializedForUser === currentUserId) {
        return false;
      }

      return true;
    },
  },
);

// ======================================
// INITIAL STATE
// ======================================
const initialState = {
  notifications: [],
  conversations: [],
  incomingRequests: [],
  outgoingRequests: [],
  friends: [],

  // DM cache, keyed by public conversation UUID
  messagesByConversation: {},
  conversationDetails: {},

  status: "idle",
  error: null,
  initializedForUser: null,
  activeRequestId: null,
};

// ======================================
// SLICE
// ======================================
const appDataSlice = createSlice({
  name: "appData",
  initialState,

  reducers: {
    // Notifications
    setNotifications: (state, action) => {
      state.notifications = action.payload;
    },

    updateNotification: (state, action) => {
      const updated = action.payload;

      state.notifications = state.notifications.map((notification) =>
        String(notification.id) === String(updated.id)
          ? { ...notification, ...updated }
          : notification,
      );
    },

    addNotification: (state, action) => {
      const incoming = action.payload;

      if (!incoming?.id) return;

      const exists = state.notifications.some(
        (notification) => String(notification.id) === String(incoming.id),
      );

      if (!exists) {
        state.notifications.unshift(incoming);
      }
    },

    // Conversations
    setConversations: (state, action) => {
      state.conversations = action.payload;
    },
    setConversationRead: (state, action) => {
      const conversationId = String(action.payload);

      const conversation = state.conversations.find(
        (c) => String(c.id) === conversationId,
      );

      if (conversation) {
        conversation.unreadCount = 0;
      }
    },
    updateConversationFromMessage: (state, action) => {
      const { conversationId, lastMessage, currentUserId } = action.payload;

      if (!conversationId || !lastMessage) return;

      const conversation = state.conversations.find(
        (c) => String(c.id) === String(conversationId),
      );

      if (!conversation) return;

      conversation.lastMessage = lastMessage;

      conversation.lastMessage = lastMessage;

      if (lastMessage.createdAt) {
        conversation.updatedAt = lastMessage.createdAt;
      }

      // Only increment unread count for messages sent by someone else.
      if (String(lastMessage.senderId) !== String(currentUserId)) {
        conversation.unreadCount = (conversation.unreadCount || 0) + 1;
      }

      // Move the conversation with the newest message to the top.
      state.conversations.sort(
        (a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0),
      );
    },

    // DM message cache
    setConversationMessages: (state, action) => {
      const { conversationId, messages } = action.payload;

      state.messagesByConversation[String(conversationId)] = messages;
    },

    addConversationMessage: (state, action) => {
      const { conversationId, message } = action.payload;

      if (!conversationId || !message?.id) return;

      const key = String(conversationId);
      const existing = state.messagesByConversation[key] || [];

      const alreadyExists = existing.some(
        (m) => String(m.id) === String(message.id),
      );

      if (!alreadyExists) {
        state.messagesByConversation[key] = [...existing, message];
      }
    },

    // DM conversation details cache
    setConversationDetails: (state, action) => {
      const { conversationId, otherUser, internalId } = action.payload;

      state.conversationDetails[String(conversationId)] = {
        otherUser,
        internalId,
      };
    },

    // Clear a deleted conversation from cache
    clearConversationCache: (state, action) => {
      const key = String(action.payload);

      delete state.messagesByConversation[key];
      delete state.conversationDetails[key];
    },

    // Message requests
    setIncomingRequests: (state, action) => {
      state.incomingRequests = action.payload;
    },

    setOutgoingRequests: (state, action) => {
      state.outgoingRequests = action.payload;
    },

    // Friends
    setFriends: (state, action) => {
      state.friends = action.payload;
    },

    // Clear authenticated data on logout
    resetAppData: () => initialState,
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchInitialAppData.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })

      .addCase(fetchInitialAppData.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.status = "succeeded";
        state.error = null;

        const notificationMap = new Map();

        [...action.payload.notifications, ...state.notifications].forEach(
          (n) => {
            notificationMap.set(String(n.id), n);
          },
        );

        state.notifications = [...notificationMap.values()].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );

        state.conversations = action.payload.conversations;
        state.incomingRequests = action.payload.incomingRequests;
        state.outgoingRequests = action.payload.outgoingRequests;
        state.friends = action.payload.friends;

        state.initializedForUser = localStorage.getItem("userId");
        state.activeRequestId = null;
      })

      .addCase(fetchInitialAppData.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.status = "failed";
        state.error = action.payload || action.error.message;
        state.activeRequestId = null;
      });
  },
});

export const {
  setNotifications,
  updateNotification,
  addNotification,
  setConversations,
  setConversationMessages,
  addConversationMessage,
  setConversationDetails,
  clearConversationCache,
  setIncomingRequests,
  setOutgoingRequests,
  setFriends,
  resetAppData,
  setConversationRead,
  updateConversationFromMessage,
} = appDataSlice.actions;

export default appDataSlice.reducer;
