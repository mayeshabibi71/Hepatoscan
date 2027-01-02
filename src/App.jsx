import { useEffect, useState } from "react";
import {
  fetchHealth,
  fetchMetrics,
  fetchScans,
  removeScan,
} from "./api/client";
import Topbar from "./components/Topbar";
import Sidebar from "./components/Sidebar";
import UploadPage from "./pages/UploadPage";
import PreprocessPage from "./pages/PreprocessPage";
import SegmentationPage from "./pages/SegmentationPage";
import ComparisonPage from "./pages/ComparisonPage";
import ExplainablePage from "./pages/ExplainablePage";
import GrowthPage from "./pages/GrowthPage";
import ReportPage from "./pages/ReportPage";
import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("upload");
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeScan, setActiveScan] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    refreshAll();
  }, []);

  async function refreshAll() {
    try {
      setHealth(await fetchHealth());
    } catch {
      setHealth({ status: "offline" });
    }
    try {
      const [m, scans] = await Promise.all([fetchMetrics(), fetchScans()]);
      setMetrics(m);
      setHistory(scans);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLoadLatest() {
    if (history.length === 0) return;
    setActiveScan(history[0]);
    setExplanation(null);
    setActiveTab("segment");
  }

  function handleReset() {
    setActiveScan(null);
    setExplanation(null);
    setError("");
    setActiveTab("upload");
  }

  async function handleScanCreated(created) {
    setActiveScan(created);
    setExplanation(null);
    await refreshAll();
    setActiveTab("segment");
  }

  async function handleDeleteScan(scanId) {
    setError("");
    try {
      await removeScan(scanId);
      if (activeScan?.id === scanId) {
        setActiveScan(null);
        setExplanation(null);
      }
      await refreshAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-frame">
      <Topbar
        health={health}
        hasScans={history.length > 0}
        onLoadLatest={handleLoadLatest}
        onReset={handleReset}
      />

      <div className="body-layout">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          hasActiveScan={Boolean(activeScan)}
          hasExplanation={Boolean(explanation)}
        />

        <main className="workspace-area">
          {error && <div className="error-banner">{error}</div>}

          {activeTab === "upload" && (
            <UploadPage
              hasScans={history.length > 0}
              onLoadLatest={handleLoadLatest}
              onScanCreated={handleScanCreated}
              onError={setError}
            />
          )}

          {activeTab === "preprocess" && (
            <PreprocessPage
              activeScan={activeScan}
              hasScans={history.length > 0}
              onLoadLatest={handleLoadLatest}
              onGoUpload={() => setActiveTab("upload")}
            />
          )}

          {activeTab === "segment" && (
            <SegmentationPage
              activeScan={activeScan}
              hasScans={history.length > 0}
              onLoadLatest={handleLoadLatest}
              onGoUpload={() => setActiveTab("upload")}
            />
          )}

          {activeTab === "comparison" && <ComparisonPage metrics={metrics} />}

          {activeTab === "xai" && (
            <ExplainablePage
              activeScan={activeScan}
              explanation={explanation}
              onExplanationReady={setExplanation}
              hasScans={history.length > 0}
              onLoadLatest={handleLoadLatest}
              onGoSegment={() => setActiveTab("segment")}
              onError={setError}
            />
          )}

          {activeTab === "growth" && (
            <GrowthPage
              history={history}
              onSelectScan={(row) => {
                setActiveScan(row);
                setExplanation(null);
                setActiveTab("segment");
              }}
              onDeleteScan={handleDeleteScan}
            />
          )}

          {activeTab === "report" && (
            <ReportPage
              activeScan={activeScan}
              hasScans={history.length > 0}
              onLoadLatest={handleLoadLatest}
              onGoSegment={() => setActiveTab("segment")}
            />
          )}
        </main>
      </div>
    </div>
  );
}
