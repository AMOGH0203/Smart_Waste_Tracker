export interface ZoneCriticalPayload {
  zone: string;
  stuckCount: number;
  bins: { id: number; name: string; address: string }[];
  triggeredAt: string;
}

class ZoneEventBus extends EventTarget {
  emit(payload: ZoneCriticalPayload) {
    this.dispatchEvent(
      new CustomEvent<ZoneCriticalPayload>("zone-critical", { detail: payload })
    );
  }
  on(handler: (payload: ZoneCriticalPayload) => void) {
    const wrapped = (e: Event) =>
      handler((e as CustomEvent<ZoneCriticalPayload>).detail);
    this.addEventListener("zone-critical", wrapped);
    return () => this.removeEventListener("zone-critical", wrapped);
  }
}

export const zoneEventBus = new ZoneEventBus();
