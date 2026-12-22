import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import React from "react";
import ReactDOM from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "./index.css";
import App from "./App";
import { AppDownload } from "./components/AppDownload";
import { applyThemeToDocument } from "./theme/theme";

if (Capacitor.isNativePlatform()) {
  NativeApp.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack || window.history.state?.adminPanel) {
      window.history.back();
    } else {
      NativeApp.minimizeApp();
    }
  });
}

const isDownloadPage = !Capacitor.isNativePlatform() && window.location.pathname.replace(/\/+$/, "") === "/app";
if (isDownloadPage) applyThemeToDocument();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>{isDownloadPage ? <AppDownload /> : <App />}</React.StrictMode>
);
