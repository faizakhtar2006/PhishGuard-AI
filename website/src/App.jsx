import React, { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import About from "./pages/About";
import Dashboard from "./pages/Dashboard";
import Extension from "./pages/Extension";
import History from "./pages/History";
import Home from "./pages/Home";
import ModelInfo from "./pages/ModelInfo";
import Scanner from "./pages/Scanner";
import Settings from "./pages/Settings";
import { checkBackendHealth } from "./services/api";
import {
  applyThemeToDocument,
  clearScanHistory,
  getScanHistory,
  getSettings,
  saveSettings
} from "./services/storage";

export default function App() {
  const [settings, setSettings] = useState(() => getSettings());
  const [history, setHistory] = useState(() => getScanHistory());
  const [backendStatus, setBackendStatus] = useState("checking");

  const refreshHistory = useCallback(() => {
    setHistory(getScanHistory());
  }, []);

  const refreshHealth = useCallback(async () => {
    setBackendStatus("checking");
    try {
      const res = await checkBackendHealth();
      setBackendStatus(res?.model_loaded ? "online" : "offline");
    } catch {
      setBackendStatus("offline");
    }
  }, []);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  function handleSaveSettings(next) {
    const saved = saveSettings(next);
    setSettings(saved);
  }

  function handleToggleTheme() {
    handleSaveSettings({ ...settings, theme: settings.theme === "light" ? "dark" : "light" });
  }

  function handleClearHistory() {
    clearScanHistory();
    setHistory([]);
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Navbar
          theme={settings.theme}
          onToggleTheme={handleToggleTheme}
          backendStatus={backendStatus}
        />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home onHistoryUpdate={refreshHistory} />} />
            <Route path="/scanner" element={<Scanner onHistoryUpdate={refreshHistory} />} />
            <Route path="/dashboard" element={<Dashboard history={history} />} />
            <Route
              path="/history"
              element={<History history={history} onClearHistory={handleClearHistory} />}
            />
            <Route path="/ml-engine" element={<ModelInfo />} />
            <Route path="/extension" element={<Extension />} />
            <Route path="/about" element={<About />} />
            <Route
              path="/settings"
              element={
                <Settings
                  settings={settings}
                  onSaveSettings={handleSaveSettings}
                  onClearHistory={handleClearHistory}
                  backendStatus={backendStatus}
                  onRefreshHealth={refreshHealth}
                />
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
