import { BrowserRouter as Router, useLocation, useRoutes } from "react-router-dom";
import routes from "./routes/routes";
import "./styles/App.css";
import { ThemeProvider } from "@mui/material/styles";
import theme from "./theme";
import React, { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import store from "./store";

import { SocketProvider } from "./context/SocketContext";
import IncomingCallNotification from "./components/IncomingCallNotification";

import backgroundVideo from "./assets/bg1.mp4";
import Header from "./components/header";
import AppDataInitializer from "./components/AppDataInitializer";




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

useEffect(() => {
  const video = videoRef.current;
  if (!video) return;

  video.muted = true;
  video.defaultMuted = true;

  const attemptPlayback = async () => {
    try {
      await video.play();
    } catch (error) {
      console.warn("Background autoplay blocked:", error);
    }
  };

  attemptPlayback();

  video.addEventListener("loadedmetadata", attemptPlayback);

  return () => {
    video.removeEventListener("loadedmetadata", attemptPlayback);
  };
}, []);

  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <Router>
          <video
            ref={videoRef}
            className="background-video"
            autoPlay
            muted
            playsInline
            loop
            preload="auto"
            controls={false}
            disablePictureInPicture
          >
            <source src={backgroundVideo} type="video/mp4" />
          </video>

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
