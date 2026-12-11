import axios from "axios";
import { logoutUser } from "./auth";

import API_URL from "../utils/serverUrl";

// Sign up API
export const signUp = async (formData) => {
  const config = {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  };

  const response = await axios.post(
    `${API_URL}/api/auth/signup`,
    formData,
    config,
  );

  return response.data;
};

// Log in API
export const logIn = async (credentials) => {
  try {
    const response = await axios.post(`${API_URL}/api/auth/login`, credentials);

    return response.data;
  } catch (error) {
    console.error("Login error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Get user data
export const getUserData = async (token) => {
  try {
    const response = await axios.get(`${API_URL}/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Get user data error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Start session
export const startSession = async () => {
  try {
    const response = await fetch(`${API_URL}/user/start-session`, {
      method: "GET",
      credentials: "include",
    });

    const data = await response.json();

    return data;
  } catch (error) {
    console.error("Session start failed:", error);
    return null;
  }
};

// Fetch categories
export const fetchCategories = async () => {
  try {
    const response = await axios.get(`${API_URL}/posts/categories`);

    return response.data;
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Create post
export const createPostApi = async (formData) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(`${API_URL}/posts/createPost`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Create post error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Search gifs
export const searchGifs = async (query) => {
  const response = await axios.get(`${API_URL}/gifs/search?q=${query}`);

  return response.data;
};

// Send friend request
export const sendFriendRequest = async (receiverId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API_URL}/api/friends/send/${receiverId}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Send request error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Get pending friend requests
export const getFriendRequests = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.get(`${API_URL}/api/friends/requests`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Get requests error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Accept friend request
export const acceptFriendRequest = async (requestId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API_URL}/api/friends/accept/${requestId}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Accept request error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Decline friend request
export const declineFriendRequest = async (requestId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API_URL}/api/friends/decline/${requestId}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Decline request error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

// Get accepted friends
export const getFriends = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.get(`${API_URL}/api/friends/friends`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Get friends error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

export const searchUsers = async (username) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.get(`${API_URL}/api/friends/search`, {
      params: { username },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Search users error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

export const getFriendStatus = async (userId) => {
  const token = localStorage.getItem("token");

  const res = await axios.get(`${API_URL}/api/friends/status/${userId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export const getNotifications = async () => {
  const token = localStorage.getItem("token");

  const response = await axios.get(`${API_URL}/api/notifications`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

export const getUnreadNotificationCount = async () => {
  const token = localStorage.getItem("token");

  const response = await axios.get(
    `${API_URL}/api/notifications/unread-count`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data.count;
};

export const markAllNotificationsRead = async () => {
  const token = localStorage.getItem("token");

  const response = await axios.put(
    `${API_URL}/api/notifications/read-all`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};

const dmAuth = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

// Always throw an object with a .message (and any extra fields like .code)
const dmError = (error) => {
  const data = error.response && error.response.data;
  if (data && typeof data === "object") throw data;
  throw {
    message: error.response
      ? "Request failed. Please try again."
      : "Network error. Check your connection.",
  };
};

export const getMessageStatus = async (userId) => {
  try {
    return (
      await axios.get(`${API_URL}/api/messages/status/${userId}`, dmAuth())
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getConversations = async () => {
  try {
    return (await axios.get(`${API_URL}/api/messages/conversations`, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};

export const openConversationWith = async (userId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/messages/conversations/with/${userId}`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getConversationMessages = async (conversationId, params = {}) => {
  try {
    return (
      await axios.get(
        `${API_URL}/api/messages/conversations/${conversationId}/messages`,
        {
          ...dmAuth(),
          params,
        },
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const sendDirectMessage = async (conversationId, text) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/messages/conversations/${conversationId}/messages`,
        { text },
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getIncomingMessageRequests = async () => {
  try {
    return (
      await axios.get(`${API_URL}/api/messages/requests/incoming`, dmAuth())
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getOutgoingMessageRequests = async () => {
  try {
    return (
      await axios.get(`${API_URL}/api/messages/requests/outgoing`, dmAuth())
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const sendMessageRequest = async (receiverId, text) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/messages/requests/send/${receiverId}`,
        { text },
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const acceptMessageRequest = async (requestId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/messages/requests/accept/${requestId}`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const declineMessageRequest = async (requestId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/messages/requests/decline/${requestId}`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const markConversationRead = async (conversationId) => {
  try {
    const response = await axios.post(
      `${API_URL}/api/messages/conversations/${conversationId}/read`,
      {},
      dmAuth(),
    );

    // Tell the Navbar to refresh its unread message badge
    window.dispatchEvent(new Event("dm:unread-updated"));

    return response.data;
  } catch (e) {
    return dmError(e);
  }
};

export const removeFriend = async (userId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.delete(
      `${API_URL}/api/friends/remove/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Remove friend error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

export const deleteDirectMessage = async (messageId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.delete(
      `${API_URL}/api/messages/message/${messageId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Delete message error:", error);
    throw error.response ? error.response.data : error.message;
  }
};

export const deleteConversation = async (conversationId) => {
  try {
    return (
      await axios.delete(
        `${API_URL}/api/messages/conversations/${conversationId}`,
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const blockUser = async (userId) => {
  try {
    return (await axios.post(`${API_URL}/api/blocks/${userId}`, {}, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};

export const unblockUser = async (userId) => {
  try {
    return (await axios.delete(`${API_URL}/api/blocks/${userId}`, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};

export const getBlockedUsers = async () => {
  try {
    return (await axios.get(`${API_URL}/api/blocks`, dmAuth())).data;
  } catch (e) {
    return dmError(e);
  }
};

export const checkBlockStatus = async (userId) => {
  try {
    return (await axios.get(`${API_URL}/api/blocks/check/${userId}`, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};

export const getBanStatus = async () => {
  try {
    return (
      await axios.get(`${API_URL}/api/moderation-appeals/ban-status`, dmAuth())
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const submitModerationAppeal = async (moderationLogId, explanation) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/moderation-appeals`,
        { moderationLogId, explanation },
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

// If a user gets banned mid-session, send them to the appeal page
axios.interceptors.response.use(
  (res) => res,
  (error) => {
    const data = error.response && error.response.data;
    const status = error.response?.status;

    // Automatically log out when an authenticated request
    // receives an expired or invalid JWT response.
    if (
      status === 401 &&
      localStorage.getItem("token") &&
      error.config?.headers?.Authorization
    ) {
      logoutUser();
    }

    // Preserve existing banned-account handling.
    if (
      status === 403 &&
      data &&
      data.banned &&
      window.location.pathname !== "/banned"
    ) {
      window.history.pushState({}, "", "/banned");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }

    return Promise.reject(error);
  },
);

// --------------------------------------------------
// VIDEO CALL APIs
// --------------------------------------------------

export const startVideoCall = async (conversationId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/video-calls/start`,
        { conversationId },
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const acceptVideoCall = async (callId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/video-calls/${callId}/accept`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const declineVideoCall = async (callId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/video-calls/${callId}/decline`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const cancelVideoCall = async (callId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/video-calls/${callId}/cancel`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const endVideoCall = async (callId) => {
  try {
    return (
      await axios.post(`${API_URL}/api/video-calls/${callId}/end`, {}, dmAuth())
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getVideoCallToken = async (callId) => {
  try {
    return (
      await axios.post(
        `${API_URL}/api/video-calls/${callId}/token`,
        {},
        dmAuth(),
      )
    ).data;
  } catch (e) {
    return dmError(e);
  }
};

export const getVideoCall = async (callId) => {
  try {
    return (await axios.get(`${API_URL}/api/video-calls/${callId}`, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};

export const getIncomingCalls = async () => {
  try {
    return (await axios.get(`${API_URL}/api/video-calls/incoming`, dmAuth()))
      .data;
  } catch (e) {
    return dmError(e);
  }
};