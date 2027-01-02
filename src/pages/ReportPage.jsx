export default function ReportPage({
  activeScan,
  hasScans,
  onLoadLatest,
  onGoSegment,
}) {
  return (
    <div>
      <div className="step-kicker">STEP 7 OF 7</div>
      <h1 className="page-title">PDF report</h1>
      <p className="page-desc">
        Check the generated ReportLab report preview, then open or download the
        PDF file.
      </p>

      {!activeScan ? (
        <div className="empty-card">
          <h3>No results to report yet</h3>
          <p>Run a segmentation, or load a saved MySQL scan to preview a report.</p>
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
                Report for Case #{activeScan.id} ({activeScan.patient_name})
              </h2>
              <p className="drop-meta">
                {activeScan.tumor_category} · {activeScan.tumor_pixels} px
              </p>
            </div>
            <a
              className="btn-green"
              href={activeScan.pdf_url}
              target="_blank"
              rel="noreferrer"
            >
              Open / Download PDF
            </a>
          </div>
          <img
            className="full-overlay"
            src={activeScan.overlay_url}
            alt="Report preview overlay"
          />
        </div>
      )}
    </div>
  );
}
