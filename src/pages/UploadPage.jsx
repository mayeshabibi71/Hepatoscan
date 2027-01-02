import { useState } from "react";
import { uploadScan } from "../api/client";

const PIPELINE_STEPS = [
  { n: 1, title: "Upload", desc: "JPG or PNG axial CT slice (up to 5 MB)" },
  { n: 2, title: "Preprocess", desc: "Grayscale decode, 256×256 resize, [0, 1] scale" },
  { n: 3, title: "Segment", desc: "MSA-Net multi-scale attention tumor mask" },
  { n: 4, title: "Categorize", desc: "Small (<400 px) or Large (≥400 px) region" },
  { n: 5, title: "Compare and explain", desc: "U-Net vs MSA-Net metrics + OpenAI explanation" },
  { n: 6, title: "Report and monitor", desc: "ReportLab PDF export and MySQL history" },
];

export default function UploadPage({
  hasScans,
  onLoadLatest,
  onScanCreated,
  onError,
}) {
  const [patientName, setPatientName] = useState("");
  const [loading, setLoading] = useState(false);

  async function processFile(file) {
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      onError("Unsupported format. Please upload a JPG or PNG CT slice.");
      return;
    }
    setLoading(true);
    onError("");
    try {
      const created = await uploadScan(patientName, file);
      await onScanCreated(created);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="step-kicker">STEP 1 OF 7</div>
      <h1 className="page-title">CT scan upload</h1>
      <p className="page-desc">
        Add an axial liver CT slice. The scan is checked for a supported format
        before real-time MSA-Net inference starts.
      </p>

      <div className="upload-layout">
        <div className="surface-card">
          <div className="case-input-row">
            <label htmlFor="patient-input">Patient / Case identifier</label>
            <input
              id="patient-input"
              type="text"
              placeholder="e.g. 3Dircadb1.17 Slice 111"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
            />
          </div>

          <div
            className="dashed-drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              processFile(e.dataTransfer.files?.[0]);
            }}
          >
            <div className="drop-icon">↑</div>
            <h3>{loading ? "Running MSA-Net..." : "Upload a liver CT slice"}</h3>
            <p className="drop-meta">JPG or PNG · up to 5 MB · axial view</p>
            <div className="drop-buttons">
              <label className="btn-green">
                {loading ? "Processing..." : "Browse files"}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  hidden
                  disabled={loading}
                  onChange={(e) => processFile(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                className="btn-outline"
                disabled={!hasScans || loading}
                onClick={onLoadLatest}
              >
                Load latest MySQL scan
              </button>
            </div>
          </div>

          <p className="note-line">
            Live mode: uploaded slices are processed by your local FastAPI
            MSA-Net server and saved to MySQL.
          </p>
        </div>

        <div className="surface-card">
          <h2 className="card-title">Pipeline overview</h2>
          <ol className="pipeline-list">
            {PIPELINE_STEPS.map((step) => (
              <li key={step.n}>
                <span className="step-circle">{step.n}</span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
