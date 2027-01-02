export default function PreprocessPage({
  activeScan,
  hasScans,
  onLoadLatest,
  onGoUpload,
}) {
  return (
    <div>
      <div className="step-kicker">STEP 2 OF 7</div>
      <h1 className="page-title">Image preprocessing</h1>
      <p className="page-desc">
        Resize, normalize and clean the slice so the segmentation network
        receives consistent input.
      </p>

      {!activeScan ? (
        <div className="empty-card">
          <h3>No CT scan yet</h3>
          <p>Upload a slice first, or load a saved MySQL scan to inspect this step.</p>
          <div className="drop-buttons">
            <button
              type="button"
              className="btn-green"
              disabled={!hasScans}
              onClick={onLoadLatest}
            >
              Load latest MySQL scan
            </button>
            <button type="button" className="btn-outline" onClick={onGoUpload}>
              Go to upload
            </button>
          </div>
        </div>
      ) : (
        <div className="two-col-card">
          <div className="surface-card">
            <h2 className="card-title">Uploaded axial CT slice</h2>
            <img
              className="square-scan"
              src={activeScan.original_url}
              alt="Uploaded CT slice"
            />
          </div>
          <div className="surface-card">
            <h2 className="card-title">Applied pipeline parameters</h2>
            <ul className="spec-list">
              <li><span>Training HU window</span><strong>-100 to +400 HU</strong></li>
              <li><span>Channel mode</span><strong>Single-channel grayscale</strong></li>
              <li><span>Network input size</span><strong>256 × 256 px</strong></li>
              <li><span>Intensity scaling</span><strong>Float32 [0.0, 1.0]</strong></li>
              <li><span>Active case</span><strong>{activeScan.patient_name}</strong></li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
