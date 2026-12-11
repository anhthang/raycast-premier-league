import {
  Action,
  ActionPanel,
  getPreferenceValues,
  Icon,
  launchCommand,
  LaunchType,
  Widget,
} from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { differenceInHours, format, subHours } from "date-fns";
import { fetchMatches, getActiveSeason } from "../api";
import { competitions } from "../components/searchbar_competition";
import { Fixture } from "../types";
import {
  getCompetitionTimestamp,
  getKickoffDate,
  isFinished,
  isLive,
} from "../utils";
import { ANY_CLUB, LIVE_WINDOW_HOURS, useMatchRefresh } from "../utils/widget";

// Closer than this, the card counts down to kick-off; further away, it shows the date.
const COUNTDOWN_HOURS = 24;

const getNextMatch = async (club: string): Promise<Fixture | null> => {
  const season = await getActiveSeason();
  if (!season) {
    throw new Error("Couldn't find the current season");
  }

  const from = getCompetitionTimestamp(subHours(new Date(), LIVE_WINDOW_HOURS));
  const { data } = await fetchMatches({
    competition: competitions[0].value,
    season,
    ...(club !== ANY_CLUB && { team: club }),
    _limit: 20,
    [`kickoff>${from}`]: "",
  });

  return data.find(isLive) ?? data.find((m) => !isFinished(m)) ?? null;
};

export default function NextMatch() {
  const { club } = getPreferenceValues<Preferences.Widgets.NextMatch>();

  const {
    data: match,
    error,
    isLoading,
    revalidate,
  } = useCachedPromise(getNextMatch, [club], {
    // Widgets can't show the default failure toast while they load: the empty state reports it.
    onError: () => undefined,
  });

  const kickoff = match
    ? getKickoffDate(match.kickoff, match.kickoffTimezone)
    : undefined;

  useMatchRefresh(match ? [match] : [], revalidate);

  const actions = (
    <ActionPanel>
      <Action
        title="Open Fixtures"
        icon={Icon.Calendar}
        onAction={() =>
          launchCommand({ name: "fixture", type: LaunchType.UserInitiated })
        }
      />
      {match && (
        <Action.OpenInBrowser
          title="Open Match Centre"
          url={`https://www.premierleague.com/en/match/${match.matchId}`}
        />
      )}
      <Action
        title="Refresh"
        icon={Icon.ArrowClockwise}
        onAction={revalidate}
      />
    </ActionPanel>
  );

  if (match && kickoff && (isLive(match) || kickoff <= new Date())) {
    const { homeTeam, awayTeam } = match;
    const status =
      match.period === "HalfTime" ? "Half-time" : match.clock || "Kick-off";

    return (
      <Widget.Status
        isLoading={isLoading}
        title={`${homeTeam.abbr} ${homeTeam.score ?? 0} – ${awayTeam.score ?? 0} ${awayTeam.abbr}`}
        subtitle={`${status} · ${match.ground}`}
        actions={actions}
      />
    );
  }

  if (
    match &&
    kickoff &&
    differenceInHours(kickoff, new Date()) >= COUNTDOWN_HOURS
  ) {
    return (
      <Widget.Status
        isLoading={isLoading}
        title={`${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`}
        subtitle={`${format(kickoff, "EEE d MMM, HH:mm")} · ${match.ground}`}
        actions={actions}
      />
    );
  }

  return (
    <Widget.Timer
      isLoading={isLoading}
      title={
        match
          ? `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`
          : ""
      }
      subtitle={
        match && kickoff
          ? `${format(kickoff, "HH:mm")} · ${match.ground}`
          : undefined
      }
      endsAt={kickoff}
      actions={actions}
    >
      {error ? (
        <Widget.EmptyState
          title="Couldn't Load Fixtures"
          subtitle={error.message}
        />
      ) : (
        <Widget.EmptyState
          title="No Upcoming Matches"
          subtitle="The fixtures for next season aren't out yet."
        />
      )}
    </Widget.Timer>
  );
}
