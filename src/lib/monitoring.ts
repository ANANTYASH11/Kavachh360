export async function reportServerError(
  context: string,
  error: unknown,
  meta?: Record<string, unknown>
) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  console.error(`[Kavachh360:${context}]`, message, meta ?? {});

  const webhook = process.env.ERROR_MONITORING_WEBHOOK?.trim();
  if (webhook) {
    fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service: "kavachh360-web",
        context,
        message,
        stack,
        meta,
        timestamp: new Date().toISOString(),
      }),
    }).catch(() => {});
  }
}
