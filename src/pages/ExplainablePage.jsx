import { useState } from "react";
import { requestExplanation } from "../api/client";

export default function ExplainablePage({
  activeScan,
  explanation,
  onExplanationReady,
  hasScans,
  onLoadLatest,
  onGoSegment,
  onError,
}) {
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    if (!activeScan) return;
    setLoading(true);
    onError("");
    try {
      const data = await requestExplanation(activeScan.id);
      onExplanationReady(data);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="step-kicker">ADVANCED FEATURE · OPENAI API</div>
      <h1 className="page-title">Explainable AI</h1>
      <p className="page-desc">
        Generate a plain-language OpenAI explanation of the active MSA-Net
        prediction and test-set behavior.
      </p>

      {!activeScan ? (
        <div className="empty-card">
          <h3>Run a segmentation first</h3>
          <p>Explanations are generated from a completed MSA-Net prediction.</p>
          <div className="drop-buttons">
            <button
              type="button"
              className="btn-green"
              disabled={!hasScans}
              onClick={onLoadLatest}
            >
              Load latest MySQL scan
            </button>
            <button type="button" className="btn-outline" onClick={onGoSegment}>
              Go to segmentation
            </button>
          </div>
        </div>
      ) : (
        <div className="surface-card">
          <div className="metrics-head">
            <div>
              <h2 className="card-title">
                Case #{activeScan.id} · {activeScan.patient_name}
              </h2>
              <p className="drop-meta">
                {activeScan.tumor_category} · {activeScan.tumor_pixels} px
              </p>
            </div>
            <button
              type="button"
              className="btn-green"
              disabled={loading}
              onClick={handleGenerate}
            >
              {loading ? "Calling OpenAI..." : "Generate OpenAI explanation"}
            </button>
          </div>

          {explanation ? (
            <div className="xai-output">
              <div className="xai-model">Model: {explanation.model_used}</div>
              <pre className="xai-text">{explanation.explanation}</pre>
            </div>
          ) : (
            <p className="note-line">
              Click “Generate OpenAI explanation” to send this scan’s pixel area,
              category, and MSA-Net metrics to OpenAI.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
