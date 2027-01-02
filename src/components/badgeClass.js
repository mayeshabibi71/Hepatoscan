export function badgeClass(category) {
  if (category === "Large Tumor") return "badge badge-large";
  if (category === "Small Tumor") return "badge badge-small";
  return "badge badge-clear";
}
