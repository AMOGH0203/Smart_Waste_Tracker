import type { Response } from "express";

export type SseEvent = {
  type: string;
  data: unknown;
};

class SseManager {
  private clients: Set<Response> = new Set();

  add(res: Response) {
    this.clients.add(res);
  }

  remove(res: Response) {
    this.clients.delete(res);
  }

  broadcast(event: SseEvent) {
    const payload = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
    for (const client of this.clients) {
      try {
        client.write(payload);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  get clientCount() {
    return this.clients.size;
  }
}

export const sseManager = new SseManager();
