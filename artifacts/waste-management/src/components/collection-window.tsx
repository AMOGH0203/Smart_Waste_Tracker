import { useState, useEffect } from "react";
import { Clock, CheckCircle2, MoonStar } from "lucide-react";

const WINDOW_START = 7;
const WINDOW_END = 17;

function getWindowState() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const totalMinutes = h * 60 + m;
  const startMinutes = WINDOW_START * 60;
  const endMinutes = WINDOW_END * 60;

  const isOpen = totalMinutes >= startMinutes && totalMinutes < endMinutes;

  let minutesUntilChange: number;
  if (isOpen) {
    minutesUntilChange = endMinutes - totalMinutes;
  } else if (totalMinutes < startMinutes) {
    minutesUntilChange = startMinutes - totalMinutes;
  } else {
    minutesUntilChange = 24 * 60 - totalMinutes + startMinutes;
  }

  const hh = Math.floor(minutesUntilChange / 60);
  const mm = minutesUntilChange % 60;
  const countdown = hh > 0 ? `${hh}h ${mm}m` : `${mm}m`;

  return { isOpen, countdown, now };
}

export function CollectionWindow({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState(getWindowState);

  useEffect(() => {
    const id = setInterval(() => setState(getWindowState()), 15_000);
    return () => clearInterval(id);
  }, []);

  const { isOpen, countdown, now } = state;
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (compact) {
    return (
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono ${
        isOpen
          ? "bg-primary/10 border-primary/30 text-primary"
          : "bg-muted border-border text-muted-foreground"
      }`}>
        {isOpen ? <CheckCircle2 className="w-3 h-3" /> : <MoonStar className="w-3 h-3" />}
        {isOpen ? "Collection open" : "Collection closed"}
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-4 flex items-center gap-4 ${
      isOpen
        ? "bg-primary/5 border-primary/20"
        : "bg-muted/40 border-border"
    }`}>
      <div className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${
        isOpen ? "bg-primary/15" : "bg-secondary"
      }`}>
        {isOpen
          ? <CheckCircle2 className="w-5 h-5 text-primary" />
          : <MoonStar className="w-5 h-5 text-muted-foreground" />
        }
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`font-mono font-bold text-sm ${isOpen ? "text-primary" : "text-foreground"}`}>
            {isOpen ? "Collection Window Open" : "Collection Window Closed"}
          </span>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
            isOpen
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-secondary border-border text-muted-foreground"
          }`}>
            {isOpen ? "ACTIVE" : "INACTIVE"}
          </span>
        </div>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
            <Clock className="w-3 h-3" />
            7:00 AM – 5:00 PM
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            {isOpen ? `Closes in ${countdown}` : `Opens in ${countdown}`}
          </span>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="font-mono font-bold text-lg">{timeStr}</div>
        <div className="text-[10px] text-muted-foreground font-mono">current time</div>
      </div>
    </div>
  );
}
