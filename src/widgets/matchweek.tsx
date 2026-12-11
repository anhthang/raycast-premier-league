import {
  Action,
  ActionPanel,
  Color,
  Icon,
  launchCommand,
  LaunchType,
  Widget,
} from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { format } from "date-fns";
import { fetchMatches, getActiveSeason, getUpcomingMatchweek } from "../api";
import { competitions } from "../components/searchbar_competition";
import { Fixture } from "../types";
import {
  getKickoffDate,
  getMatchStatusIcon,
  isFinished,
  isLive,
} from "../utils";
import { useMatchRefresh } from "../utils/widget";

// Narrow cards leave the last items out, so matches in play come first, then those still to come.
const rank = (match: Fixture) =>
  isLive(match) ? 0 : isFinished(match) ? 2 : 1;

const getMatchweekMatches = async (): Promise<Fixture[]> => {
  const season = await getActiveSeason();
  if (!season) {
    throw new Error("Couldn't find the current season");
  }

  const matchweek = await getUpcomingMatchweek(season);
  if (!matchweek) return [];

  const { data } = await fetchMatches({
    competition: competitions[0].value,
    season,
    matchweek,
    _limit: 20,
  });

  // The sort is stable, so each group keeps the kick-off order.
  return data.sort((a, b) => rank(a) - rank(b));
};

const describe = (match: Fixture) => {
  const { homeTeam, awayTeam } = match;

  if (match.period === "PreMatch") {
    return {
      title: `${homeTeam.abbr} v ${awayTeam.abbr}`,
      status: {
        value: format(
          getKickoffDate(match.kickoff, match.kickoffTimezone),
          "EEE HH:mm",
        ),
      },
    };
  }

  const title = `${homeTeam.abbr} ${homeTeam.score ?? 0}–${awayTeam.score ?? 0} ${awayTeam.abbr}`;

  if (isFinished(match)) {
    return { title, status: { value: "FT" } };
  }

  return {
    title,
    status: {
      value: match.period === "HalfTime" ? "HT" : match.clock || "Live",
      color: Color.Red,
    },
  };
};

export default function Matchweek() {
  const {
    data: matches = [],
    error,
    isLoading,
    revalidate,
  } = useCachedPromise(getMatchweekMatches, [], {
    // Widgets can't show the default failure toast while they load: the empty state reports it.
    onError: () => undefined,
  });

  useMatchRefresh(matches, revalidate);

  return (
    <Widget.List
      layout="rows"
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action
            title="Open Fixtures"
            icon={Icon.Calendar}
            onAction={() =>
              launchCommand({ name: "fixture", type: LaunchType.UserInitiated })
            }
          />
          <Action
            title="Refresh"
            icon={Icon.ArrowClockwise}
            onAction={revalidate}
          />
        </ActionPanel>
      }
    >
      {matches.map((match) => {
        const { title, status } = describe(match);

        return (
          <Widget.List.Item
            key={match.matchId}
            id={match.matchId}
            title={title}
            icon={getMatchStatusIcon(match)}
            accessories={[{ text: status, tooltip: match.ground }]}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser
                  title="Open Match Centre"
                  url={`https://www.premierleague.com/en/match/${match.matchId}`}
                />
              </ActionPanel>
            }
          />
        );
      })}
      {error ? (
        <Widget.EmptyState
          title="Couldn't Load the Matchweek"
          subtitle={error.message}
        />
      ) : (
        <Widget.EmptyState
          title="No Matches to Come"
          subtitle="The fixtures for next season aren't out yet."
        />
      )}
    </Widget.List>
  );
}
