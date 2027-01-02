const API_BASE = "http://localhost:8000";

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error("Backend offline");
  return res.json();
}

export async function fetchMetrics() {
  const res = await fetch(`${API_BASE}/api/metrics`);
  if (!res.ok) throw new Error("Failed to load model metrics.");
  return res.json();
}

export async function fetchScans() {
  const res = await fetch(`${API_BASE}/api/scans`);
  if (!res.ok) throw new Error("Failed to load scan history from MySQL.");
  return res.json();
}

export async function uploadScan(patientName, file) {
  const formData = new FormData();
  formData.append("patient_name", patientName.trim() || "Anonymous");
  formData.append("scan", file);

  const res = await fetch(`${API_BASE}/api/scans`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Segmentation failed.");
  return data;
}

export async function requestExplanation(scanId) {
  const res = await fetch(`${API_BASE}/api/explain/${scanId}`, {
    method: "POST",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "OpenAI explanation failed.");
  return data;
}

export async function removeScan(scanId) {
  const res = await fetch(`${API_BASE}/api/scans/${scanId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Could not delete scan record.");
  return res.json();
}
