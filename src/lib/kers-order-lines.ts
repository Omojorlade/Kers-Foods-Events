/** Read both original food-only snapshots and new mixed-service snapshots safely. */
export type KersOrderLine = {
  key: string;
  kind: string;
  serviceSlug: string;
  serviceName: string;
  name: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
  sourceId: string | null;
};
const LABELS: Record<string, string> = {
  "food-pastries": "Food & Pastries", "rentals-hire": "Rentals & Hire",
  catering: "Catering", "event-decoration": "Event Decoration",
};
function string(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}
function number(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v !== "number" && typeof v !== "string") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
export function readKersOrderLines(value: unknown): KersOrderLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index): KersOrderLine[] => {
    if (!entry || typeof entry !== "object") return [];
    const x = entry as Record<string, unknown>;
    const kind = string(x.kind) ?? "food"; // legacy food lines had no kind
    const serviceSlug = string(x.service_slug) ?? (kind === "rental" ? "rentals-hire" : kind === "service" ? "other-service" : "food-pastries");
    const sourceId = string(x.product_id) ?? string(x.rental_item_id) ?? string(x.service_id);
    const name = string(x.product_name) ?? string(x.name) ?? `Item ${index + 1}`;
    const quantity = Math.max(1, Math.trunc(number(x.quantity) ?? 1));
    const unitPrice = number(x.unit_price);
    const lineTotal = number(x.line_total);
    return [{
      key: `${kind}:${sourceId ?? index}`,
      kind, serviceSlug,
      serviceName: string(x.service_name) ?? LABELS[serviceSlug] ?? (kind === "service" ? name : serviceSlug.replace(/-/g, " ")),
      name, quantity, unitPrice, lineTotal, sourceId,
    }];
  });
}
export function groupKersOrderLines(lines: KersOrderLine[]) {
  const map = new Map<string, {name: string; slug: string; lines: KersOrderLine[]; knownSubtotal: number; hasUnpriced: boolean}>();
  for (const line of lines) {
    let group = map.get(line.serviceSlug);
    if (!group) {
      group = { name: line.serviceName, slug: line.serviceSlug, lines: [], knownSubtotal: 0, hasUnpriced: false };
      map.set(line.serviceSlug, group);
    }
    group.lines.push(line);
    group.knownSubtotal += line.lineTotal ?? 0;
    if (line.lineTotal === null) group.hasUnpriced = true;
  }
  return [...map.values()];
}
