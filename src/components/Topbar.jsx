export default function Topbar({ health, hasScans, onLoadLatest, onReset }) {
  const isOnline = health?.status === "online";

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-badge">+</div>
        <div>
          <div className="brand-title">HepatoScan AI</div>
          <div className="brand-sub">Liver tumor segmentation with MSA-Net</div>
        </div>
      </div>

      <div className="topbar-actions">
        <span className={isOnline ? "status-pill live" : "status-pill off"}>
          {isOnline ? "FastAPI · MySQL live" : "Backend offline"}
        </span>
        <button
          className="btn-outline"
          type="button"
          disabled={!hasScans}
          onClick={onLoadLatest}
        >
          Load latest case
        </button>
        <button className="btn-ghost" type="button" onClick={onReset}>
          Reset
        </button>
      </div>
    </header>
  );
}
