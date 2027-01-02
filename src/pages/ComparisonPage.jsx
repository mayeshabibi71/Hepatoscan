const ROWS = [
  { key: "dice", label: "Dice" },
  { key: "iou", label: "IoU" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "small_dice", label: "Dice · small tumors" },
  { key: "large_dice", label: "Dice · large tumors" },
];

export default function ComparisonPage({ metrics }) {
  if (!metrics) {
    return (
      <div>
        <div className="step-kicker">STEP 6 OF 7</div>
        <h1 className="page-title">Model performance comparison</h1>
        <div className="empty-card">Loading test-split scores from FastAPI...</div>
      </div>
    );
  }

  const u = metrics["U-Net"];
  const m = metrics["MSA-Net"];
  const smallGain = (m.small_dice - u.small_dice).toFixed(2);
  const precGain = (m.precision - u.precision).toFixed(2);

  return (
    <div>
      <div className="step-kicker">STEP 6 OF 7</div>
      <h1 className="page-title">Model performance comparison</h1>
      <p className="page-desc">
        U-Net baseline against MSA-Net on the held-out 3Dircadb1 test split
        (274 slices), scored with Dice, IoU, Precision and Recall.
      </p>

      <div className="kpi-three">
        <div className="kpi-card featured">
          <span>Small-tumor Dice gain</span>
          <strong>
            {Number(smallGain) >= 0 ? `+${smallGain}` : smallGain} pts
          </strong>
        </div>
        <div className="kpi-card">
          <span>Precision gain</span>
          <strong>
            {Number(precGain) >= 0 ? `+${precGain}` : precGain} pts
          </strong>
        </div>
        <div className="kpi-card">
          <span>Largest gain</span>
          <strong>Precision &amp; Small</strong>
        </div>
      </div>

      <div className="surface-card">
        <div className="metrics-head">
          <h2 className="card-title">Overall and size-stratified metrics</h2>
          <div className="legend">
            <span><i className="dot unet" /> U-Net</span>
            <span><i className="dot msa" /> MSA-Net</span>
          </div>
        </div>

        <div className="metric-rows">
          {ROWS.map(({ key, label }) => {
            const uVal = Number(u[key] ?? 0);
            const mVal = Number(m[key] ?? 0);
            const delta = (mVal - uVal).toFixed(2);
            const maxScale = 50;
            return (
              <div className="metric-row" key={key}>
                <div className="metric-name">{label}</div>
                <div className="metric-bars">
                  <div className="bar-line">
                    <div className="bar-track">
                      <div
                        className="bar-fill unet"
                        style={{ width: `${Math.min((uVal / maxScale) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="bar-num">{uVal.toFixed(2)}%</span>
                  </div>
                  <div className="bar-line">
                    <div className="bar-track">
                      <div
                        className="bar-fill msa"
                        style={{ width: `${Math.min((mVal / maxScale) * 100, 100)}%` }}
                      />
                    </div>
                    <strong className="bar-num">{mVal.toFixed(2)}%</strong>
                  </div>
                </div>
                <span className={Number(delta) >= 0 ? "delta-pill pos" : "delta-pill neg"}>
                  {Number(delta) >= 0 ? `+${delta}` : delta} pts
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
