import {
  BrowserRouter as Router,
  useLocation,
  useRoutes,
} from "react-router-dom";
import { Provider } from "react-redux";
import { ThemeProvider } from "@mui/material/styles";

import routes from "./routes/routes";
import theme from "./theme";
import store from "./store";
import "./styles/App.css";
import React, { useEffect, useRef, useState } from "react";

import { SocketProvider } from "./context/SocketContext";
import IncomingCallNotification from "./components/IncomingCallNotification";
import Header from "./components/header";
import AppDataInitializer from "./components/AppDataInitializer";

import backgroundVideo from "./assets/bg1.mp4";

function AppRoutes() {
  const location = useLocation();
  const element = useRoutes(routes);

  const isMatchingRoom = location.pathname === "/match";
  const isVideoCallRoom = location.pathname.startsWith("/video-call");

  return (
    <>
      {!isMatchingRoom && !isVideoCallRoom && <Header />}
      {element}
    </>
  );
}

function App() {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;

    const tryPlay = () => {
      if (document.hidden || !video.paused) return;
      video.play().catch((error) => {
        console.warn("Background video:", error.name, error.message);
        if (error.name === "NotAllowedError") setBlocked(true);
      });
    };

    // A tap or key press lets iOS start the video in Low Power Mode
    const events = ["touchend", "click", "keydown", "visibilitychange"];
    events.forEach((name) => document.addEventListener(name, tryPlay, true));
    tryPlay();

    return () => {
      events.forEach((name) =>
        document.removeEventListener(name, tryPlay, true),
      );
    };
  }, []);

  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <Router>
          {/* Animated fallback, only while autoplay is blocked */}
          {blocked && !playing && !imageFailed && (
            <img
              className="background-video"
              src={backgroundVideo}
              alt=""
              onError={() => setImageFailed(true)}
            />
          )}

          <video
            ref={videoRef}
            className="background-video"
            style={{ opacity: playing ? 1 : 0 }}
            src={backgroundVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />

          <div className="app-content">
            <SocketProvider>
              <AppDataInitializer />
              <IncomingCallNotification />
              <AppRoutes />
            </SocketProvider>
          </div>
        </Router>
      </ThemeProvider>
    </Provider>
  );
}

export default App;
