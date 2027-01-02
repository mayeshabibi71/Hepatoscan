export default function KpiRow({ history, metrics }) {
  const totalScans = history.length;
  const detectedCount = history.filter((item) => item.tumor_detected).length;
  const smallCount = history.filter(
    (item) => item.tumor_category === "Small Tumor"
  ).length;

  return (
    <header className="kpi-row">
      <div className="kpi">
        <span>Total Scans (MySQL)</span>
        <strong>{totalScans}</strong>
      </div>
      <div className="kpi">
        <span>Tumors Detected</span>
        <strong>{detectedCount}</strong>
      </div>
      <div className="kpi">
        <span>Small Tumors (&lt;400 px)</span>
        <strong>{smallCount}</strong>
      </div>
      <div className="kpi">
        <span>MSA-Net Small Dice</span>
        <strong>{metrics?.["MSA-Net"]?.small_dice ?? "--"}%</strong>
      </div>
    </header>
  );
}
