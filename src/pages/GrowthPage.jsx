export default function GrowthPage({ history, onSelectScan, onDeleteScan }) {
  const ordered = [...history].reverse();
  const baseline = ordered[0]?.tumor_pixels ?? 0;
  const latest = ordered[ordered.length - 1]?.tumor_pixels ?? 0;
  const deltaPct =
    baseline > 0 ? (((latest - baseline) / baseline) * 100).toFixed(1) : "0.0";
  const maxPx = Math.max(...ordered.map((r) => r.tumor_pixels), 100);

  return (
    <div>
      <div className="step-kicker">ADVANCED FEATURE</div>
      <h1 className="page-title">Tumor growth monitoring</h1>
      <p className="page-desc">
        Segmented tumor area (pixels on 256×256 slices) across saved MySQL scans.
      </p>

      <div className="kpi-four">
        <div className="kpi-card">
          <span>Baseline area</span>
          <strong>{baseline} px</strong>
        </div>
        <div className="kpi-card">
          <span>Latest area</span>
          <strong>{latest} px</strong>
        </div>
        <div className="kpi-card featured">
          <span>Change since baseline</span>
          <strong>{Number(deltaPct) > 0 ? `+${deltaPct}%` : `${deltaPct}%`}</strong>
        </div>
        <div className="kpi-card">
          <span>Saved scans</span>
          <strong>{ordered.length}</strong>
        </div>
      </div>

      {ordered.length > 0 && (
        <div className="surface-card" style={{ marginBottom: "18px" }}>
          <h2 className="card-title">Segmented area across scans</h2>
          <svg viewBox="0 0 640 180" className="growth-svg">
            <polyline
              fill="none"
              stroke="#0f764a"
              strokeWidth="3"
              points={ordered
                .map((row, idx) => {
                  const x =
                    ordered.length === 1
                      ? 320
                      : 48 + (idx * 544) / (ordered.length - 1);
                  const y = 148 - (row.tumor_pixels / maxPx) * 116;
                  return `${x},${y}`;
                })
                .join(" ")}
            />
            {ordered.map((row, idx) => {
              const x =
                ordered.length === 1
                  ? 320
                  : 48 + (idx * 544) / (ordered.length - 1);
              const y = 148 - (row.tumor_pixels / maxPx) * 116;
              return (
                <g
                  key={row.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelectScan(row)}
                >
                  <circle cx={x} cy={y} r="6" fill="#ffffff" stroke="#0f764a" strokeWidth="3" />
                  <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fill="#0f291e">
                    {row.tumor_pixels} px
                  </text>
                  <text x={x} y={170} textAnchor="middle" fontSize="11" fill="#52665c">
                    #{row.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="surface-card">
        <h2 className="card-title">Scan history (MySQL)</h2>
        {ordered.length === 0 ? (
          <p className="drop-meta">No saved scans yet.</p>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Case</th>
                <th>Category</th>
                <th>Area</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.id}>
                  <td>#{row.id} · {row.patient_name}</td>
                  <td>{row.tumor_category}</td>
                  <td>{row.tumor_pixels} px</td>
                  <td className="table-actions">
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => onSelectScan(row)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="text-action danger"
                      onClick={() => onDeleteScan(row.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
