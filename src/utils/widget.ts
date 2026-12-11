import { useEffect } from "react";
import { Fixture } from "../types";
import { getKickoffDate, isFinished } from ".";

// The value of the Favourite Club preference that follows no club.
export const ANY_CLUB = "all";

// A match that kicked off this long ago may still be in progress.
export const LIVE_WINDOW_HOURS = 3;

const HOUR_MS = 60 * 60 * 1000;
const LIVE_REFRESH_MS = 60 * 1000;
// setTimeout fires at once for delays past about 24.8 days, so only wait for kick-offs this close.
const KICKOFF_WAIT_MS = 24 * HOUR_MS;

/**
 * While a widget's card is visible, reloads it when the next of these matches kicks off, then every minute while one
 * is in play. Raycast keeps a visible widget running, so the timers last until the card is hidden.
 */
export const useMatchRefresh = (matches: Fixture[], revalidate: () => void) => {
  const key = matches.map((m) => `${m.matchId}:${m.period}`).join();

  useEffect(() => {
    const now = Date.now();
    const kickoffs = matches
      .filter((m) => !isFinished(m))
      .map((m) => getKickoffDate(m.kickoff, m.kickoffTimezone).getTime());

    const inPlay = kickoffs.some(
      (k) => k <= now && now - k < LIVE_WINDOW_HOURS * HOUR_MS,
    );
    if (inPlay) {
      const interval = setInterval(revalidate, LIVE_REFRESH_MS);
      return () => clearInterval(interval);
    }

    const next = Math.min(...kickoffs.filter((k) => k > now));
    if (!Number.isFinite(next) || next - now > KICKOFF_WAIT_MS) return;

    const timeout = setTimeout(revalidate, next - now);
    return () => clearTimeout(timeout);
  }, [key]);
};
