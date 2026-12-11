import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./userSlice";
import postReducer from "./postSlice";
import categoryReducer from "./categorySlice";
import commentsReducer from "./commentSlice";
import friendReducer from "./friendSlice";
import blockReducer from "./blockSlice";
import appDataReducer from "../appDataSlice";
import messageStatusReducer from "./messageStatusSlice";

const store = configureStore({
  reducer: {
    user: userReducer,
    posts: postReducer,
    category: categoryReducer,
    comments: commentsReducer,
    friends: friendReducer,
    blocks: blockReducer,
    appData: appDataReducer,
    messageStatus: messageStatusReducer,
  },
});

export default store;
