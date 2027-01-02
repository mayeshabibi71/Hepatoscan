import { useEffect, useState } from "react";
import { uploadScan } from "../api/client";
import { badgeClass } from "../components/badgeClass";

export default function WorkspacePage({
  activeScan,
  onScanComplete,
  onError,
}) {
  const [patientName, setPatientName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFilePick(file) {
    onError("");
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      onError("Only PNG and JPG CT slices are supported.");
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleDrop(e) {
    e.preventDefault();
    handleFilePick(e.dataTransfer.files?.[0]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedFile) {
      onError("Select or drop a liver CT slice (PNG/JPG) first.");
      return;
    }

    setLoading(true);
    onError("");
    try {
      const data = await uploadScan(patientName, selectedFile);
      await onScanComplete(data);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="workspace-grid">
      <section className="panel">
        <h2>New Liver CT Analysis</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <label className="field">
            <span>Patient Name / Case ID</span>
            <input
              type="text"
              placeholder="e.g. Case 3Dircadb1.17"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
            />
          </label>

          <label
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept="image/png,image/jpeg"
              hidden
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected CT slice"
                className="drop-preview"
              />
            ) : (
              <>
                <strong>Drop PNG/JPG CT slice here</strong>
                <span>or click to browse (max 5 MB)</span>
              </>
            )}
          </label>

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Segmenting with MSA-Net..." : "Run Real-Time Segmentation"}
          </button>
        </form>
      </section>

      <section className="panel">
        {!activeScan ? (
          <div className="empty-state">
            <h2>Segmentation Viewer</h2>
            <p>
              Upload a CT slice on the left or click <strong>View</strong> on
              any row in Patient Records to inspect the original slice,
              predicted binary mask, and tumor overlay.
            </p>
          </div>
        ) : (
          <>
            <div className="panel-head">
              <div>
                <h2>
                  Case #{activeScan.id} &mdash; {activeScan.patient_name}
                </h2>
                <p className="muted">
                  Segmented tumor area:{" "}
                  <strong>{activeScan.tumor_pixels} px</strong> (256&times;256)
                </p>
              </div>
              <div className="head-actions">
                <span className={badgeClass(activeScan.tumor_category)}>
                  {activeScan.tumor_category}
                </span>
                <a
                  className="btn-secondary"
                  href={activeScan.pdf_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Download PDF
                </a>
              </div>
            </div>
            <img
              src={activeScan.overlay_url}
              alt="Original CT, predicted mask, and overlay"
              className="overlay-frame"
            />
          </>
        )}
      </section>
    </div>
  );
}
