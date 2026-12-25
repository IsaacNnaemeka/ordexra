// The persistent API runs one serving instance. Reconnecting clients refresh their snapshots.
export function createEventStreams(sessions, maxConnections = 400) {
  const clients = new Set();

  return {
    open(req, res, scope) {
      if (clients.size >= maxConnections || [...clients].filter((client) => client.ip === req.ip).length >= 30) {
        return res.status(429).json({ error: "Too many live connections." });
      }
      res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();
      res.write("retry: 3000\ndata: {\"connected\":true}\n\n");
      const client = { ...scope, res, ip: req.ip };
      clients.add(client);
      const expiry = setTimeout(() => res.end(), 5 * 60_000);
      const heartbeat = setInterval(() => res.write(": ping\n\n"), 20_000);
      res.on("close", () => {
        clearInterval(heartbeat);
        clearTimeout(expiry);
        clients.delete(client);
      });
    },
    async publish(businessId, resource, recordId) {
      const publicChange = ["business", "catalogue"].includes(resource);
      const recipients = [...clients].filter((client) => client.businessId === businessId &&
        (client.scope === "admin" || (client.scope === "public" && publicChange) ||
        (client.scope === "tracking" && client.recordId === recordId && client.resource === resource)));
      await Promise.allSettled(recipients.map(async (client) => {
        if (client.sessionRequest) {
          try {
            if ((await sessions.get(client.sessionRequest))?.business_id !== businessId) {
              client.res.end();
              return;
            }
          } catch {
            client.res.end();
            return;
          }
        }
        if (client.res.writableEnded) return;
        if (!client.res.write(`event: update\ndata: ${JSON.stringify({ resource })}\n\n`)) client.res.end();
      }));
    },
    close() {
      for (const client of clients) client.res.end();
    },
  };
}
