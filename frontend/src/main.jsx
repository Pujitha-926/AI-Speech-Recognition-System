
import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import { ThemeProvider } from "./context/ThemeContext"; 

import "./styles/globals.css";
import "./styles/common.css";
import "./styles/speechrecognition.css";
import "./styles/analytics.css";
import "./styles/theme.css"; 

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
