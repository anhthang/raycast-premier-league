import { Action, Icon, launchCommand, LaunchType } from "@raycast/api";
import { useEffect, useState } from "react";
import { Fixture } from "../types";
import { getKickoffDate, isFinished, LIVE_WINDOW_HOURS } from ".";

// The value of the Favorite Club preference that follows no club.
export const ANY_CLUB = "all";

/**
 * Options for a widget's `useCachedPromise`. Widgets can't show the hook's default failure toast while they load, so
 * they report the error in their empty state instead.
 */
export const widgetPromiseOptions = { onError: () => undefined };

const HOUR_MS = 60 * 60 * 1000;
const LIVE_REFRESH_MS = 60 * 1000;
// Kick-offs closer than this get a timer of their own; Next Match counts down to them.
const KICKOFF_WAIT_MS = 24 * HOUR_MS;
// setTimeout fires at once for delays past about 24.8 days, so longer waits are split into steps of at most this.
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/**
 * While a widget's card is visible, reloads it when the next of these matches kicks off, then every minute while one
 * is in play. Raycast keeps a visible widget running, so the timers last until the card is hidden.
 */
export const useMatchRefresh = (matches: Fixture[], revalidate: () => void) => {
  // The kick-off time is part of the key, so a time set or moved later re-arms the timers.
  const key = matches
    .map((m) => `${m.matchId}:${m.period}:${m.kickoff ?? ""}`)
    .join();
  // Bumped to wake the effect, and the widget using the hook, when a far-off kick-off comes within KICKOFF_WAIT_MS.
  const [wakeUp, setWakeUp] = useState(0);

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
    if (!Number.isFinite(next)) return;

    // Too far off for a kick-off timer: check again once it's within reach, re-rendering the widget so it can switch
    // to its countdown. A card stays visible for as long as Root Search is open, and the manifest interval only runs
    // while it's hidden.
    if (next - now > KICKOFF_WAIT_MS) {
      const timeout = setTimeout(
        () => setWakeUp((n) => n + 1),
        Math.min(next - now - KICKOFF_WAIT_MS, MAX_TIMEOUT_MS),
      );
      return () => clearTimeout(timeout);
    }

    let interval: NodeJS.Timeout | undefined;
    const timeout = setTimeout(() => {
      revalidate();
      // The feed often still says PreMatch at kick-off, which leaves the key unchanged and this effect in place, so
      // start polling here instead of waiting for the response to change it.
      interval = setInterval(revalidate, LIVE_REFRESH_MS);
    }, next - now);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [key, wakeUp]);
};

export const RefreshAction = (props: { onRefresh: () => void }) => (
  <Action
    title="Refresh"
    icon={Icon.ArrowClockwise}
    onAction={props.onRefresh}
  />
);

// Widgets can't push views, so they open one of the extension's commands instead.
export const OpenCommandAction = (props: {
  title: string;
  icon: Icon;
  command: string;
}) => (
  <Action
    title={props.title}
    icon={props.icon}
    onAction={() =>
      launchCommand({ name: props.command, type: LaunchType.UserInitiated })
    }
  />
);
