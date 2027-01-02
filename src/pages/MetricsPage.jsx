const METRIC_LABELS = [
  { key: "dice", label: "Overall Dice" },
  { key: "iou", label: "IoU (Jaccard)" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "small_dice", label: "Small Tumor Dice" },
  { key: "large_dice", label: "Large Tumor Dice" },
];

export default function MetricsPage({ metrics }) {
  return (
    <section className="panel">
      <h2>Model Evaluation: Baseline U-Net vs. Proposed MSA-Net</h2>
      {!metrics ? (
        <p className="muted">Loading metrics from models/model_comparison.json...</p>
      ) : (
        <>
          <div className="legend">
            <span>
              <i className="swatch unet" /> Baseline U-Net
            </span>
            <span>
              <i className="swatch msa" /> MSA-Net (Multi-Scale + Attention)
            </span>
          </div>

          <div className="bars">
            {METRIC_LABELS.map(({ key, label }) => {
              const uVal = metrics["U-Net"]?.[key] ?? 0;
              const mVal = metrics["MSA-Net"]?.[key] ?? 0;
              return (
                <div className="bar-item" key={key}>
                  <div className="bar-title">{label}</div>
                  <div className="bar-track-row">
                    <div className="track">
                      <div
                        className="fill unet"
                        style={{ width: `${Math.min(uVal * 2, 100)}%` }}
                      />
                    </div>
                    <span>{uVal}%</span>
                  </div>
                  <div className="bar-track-row">
                    <div className="track">
                      <div
                        className="fill msa"
                        style={{ width: `${Math.min(mVal * 2, 100)}%` }}
                      />
                    </div>
                    <span>{mVal}%</span>
                  </div>
                </div>
              );
            })}
          </div>

          <table className="data-table" style={{ marginTop: "18px" }}>
            <thead>
              <tr>
                <th>Metric</th>
                <th>U-Net (%)</th>
                <th>MSA-Net (%)</th>
              </tr>
            </thead>
            <tbody>
              {METRIC_LABELS.map(({ key, label }) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>{metrics["U-Net"]?.[key]}%</td>
                  <td>
                    <strong>{metrics["MSA-Net"]?.[key]}%</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
