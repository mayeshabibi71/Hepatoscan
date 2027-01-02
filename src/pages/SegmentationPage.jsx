export default function SegmentationPage({
  activeScan,
  hasScans,
  onLoadLatest,
  onGoUpload,
}) {
  return (
    <div>
      <div className="step-kicker">STEPS 3 TO 5 OF 7</div>
      <h1 className="page-title">Tumor segmentation</h1>
      <p className="page-desc">
        MSA-Net segments tumor regions, then categorizes the region as small or
        large from its segmented pixel area.
      </p>

      {!activeScan ? (
        <div className="empty-card">
          <h3>Upload a scan to segment</h3>
          <p>Segmentation needs a CT slice. Upload one or load a saved scan.</p>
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
        <>
          <div className="kpi-three">
            <div className="kpi-card featured">
              <span>Size category</span>
              <strong>{activeScan.tumor_category}</strong>
            </div>
            <div className="kpi-card">
              <span>Segmented area</span>
              <strong>{activeScan.tumor_pixels} px</strong>
            </div>
            <div className="kpi-card">
              <span>Status</span>
              <strong>
                {activeScan.tumor_detected ? "Tumor detected" : "Clear slice"}
              </strong>
            </div>
          </div>

          <div className="surface-card">
            <h2 className="card-title">
              Case #{activeScan.id} · {activeScan.patient_name}
            </h2>
            <img
              className="full-overlay"
              src={activeScan.overlay_url}
              alt="Original CT, predicted mask, and overlay"
            />
          </div>
        </>
      )}
    </div>
  );
}
