import { useState } from "react";
import { badgeClass } from "../components/badgeClass";

export default function HistoryPage({ history, onRefresh, onView, onDelete }) {
  const [filterCategory, setFilterCategory] = useState("ALL");

  const filtered =
    filterCategory === "ALL"
      ? history
      : history.filter((item) => item.tumor_category === filterCategory);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Saved MySQL Scan Records</h2>
        <div className="head-actions">
          <select
            className="select"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            <option value="Small Tumor">Small Tumor</option>
            <option value="Large Tumor">Large Tumor</option>
            <option value="No Tumor">No Tumor</option>
          </select>
          <button className="btn-secondary" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="muted">No matching scan records in MySQL.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Category</th>
              <th>Area</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td>#{row.id}</td>
                <td>{row.patient_name}</td>
                <td>
                  <span className={badgeClass(row.tumor_category)}>
                    {row.tumor_category}
                  </span>
                </td>
                <td>{row.tumor_pixels} px</td>
                <td className="row-actions">
                  <button className="link-btn" onClick={() => onView(row)}>
                    View
                  </button>
                  <a
                    className="link-btn"
                    href={row.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    PDF
                  </a>
                  <button
                    className="link-btn danger"
                    onClick={() => onDelete(row.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
