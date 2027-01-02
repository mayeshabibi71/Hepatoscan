import {
  Upload,
  SlidersHorizontal,
  Scan,
  BarChart3,
  Eye,
  TrendingUp,
  FileText,
  Check,
} from "lucide-react";

const WORKFLOW_ITEMS = [
  { id: "upload", label: "CT scan upload", Icon: Upload },
  { id: "preprocess", label: "Preprocessing", Icon: SlidersHorizontal },
  { id: "segment", label: "Segmentation", Icon: Scan },
  { id: "comparison", label: "Model comparison", Icon: BarChart3 },
  { id: "xai", label: "Explainable AI", Icon: Eye },
  { id: "growth", label: "Growth monitoring", Icon: TrendingUp },
  { id: "report", label: "PDF report", Icon: FileText },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  hasActiveScan,
  hasExplanation,
}) {
  function isDone(id) {
    if (id === "upload" || id === "preprocess" || id === "segment") {
      return hasActiveScan;
    }
    if (id === "xai") return hasExplanation;
    return false;
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-heading">WORKFLOW</div>
      <nav className="workflow-nav">
        {WORKFLOW_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={activeTab === id ? "wf-item active" : "wf-item"}
            onClick={() => onSelectTab(id)}
          >
            <Icon className="wf-icon" size={16} strokeWidth={2} aria-hidden="true" />
            <span className="wf-label">{label}</span>
            {isDone(id) && (
              <Check className="wf-check" size={15} strokeWidth={2.5} aria-hidden="true" />
            )}
          </button>
        ))}
      </nav>

      <div className="prototype-box">
        <strong>Research prototype</strong>
        <p>
          Not a medical device. Outputs are for research visualization and must
          not be used for clinical diagnosis.
        </p>
      </div>
    </aside>
  );
}
