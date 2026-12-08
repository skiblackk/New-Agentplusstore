const managementUrl = (process.env.MANAGEMENT_API_URL || "").replace(/\/+$/, "");
const bridgeToken = process.env.MANAGEMENT_INGEST_TOKEN || "";

export function mirrorWebsiteEvent(input: {
  eventType: "visitor" | "order" | "subscriber" | "analytics" | "whatsapp";
  externalId: string;
  visitorId?: string;
  name?: string;
  email?: string;
  phone?: string;
  service?: string;
  status?: string;
  source?: string;
  page?: string;
  summary?: string;
  occurredAt?: string;
  payload?: Record<string, unknown>;
}) {
  if (!managementUrl || !bridgeToken) return;
  void fetch(`${managementUrl}/api/website/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-agentplus-website-token": bridgeToken },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(8_000),
  }).catch(error => console.warn("[management bridge] event mirror failed", String(error)));
}
