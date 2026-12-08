import { BrowserRouter as Router, useRoutes } from "react-router-dom";
import routes from "./routes/routes";
import "./styles/App.css";
import { ThemeProvider } from "@mui/material/styles";
import theme from "./theme";
import React from "react";

import { Provider } from "react-redux";
import store from "./store";

import { SocketProvider } from "./context/SocketContext";
import IncomingCallNotification from "./components/IncomingCallNotification";

import backgroundVideo from "./assets/bg1.mp4";
import Header from "./components/header";

function AppRoutes() {
  const element = useRoutes(routes);
  return element;
}

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <Router>
          <video className="background-video" autoPlay muted loop playsInline>
            <source src={backgroundVideo} type="video/mp4" />
          </video>

          <div className="app-content">
            <Header />

            <SocketProvider>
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
