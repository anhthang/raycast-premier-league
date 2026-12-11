import {
  Action,
  ActionPanel,
  Color,
  getPreferenceValues,
  Icon,
  launchCommand,
  LaunchType,
  Widget,
} from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { fetchStandings, getActiveSeason } from "../api";
import { Entry } from "../types";
import { getClubLogo } from "../utils";

// A card holds at most twelve items.
const MAX_ROWS = 12;

const getStandings = async (): Promise<Entry[]> => {
  const season = await getActiveSeason();
  if (!season) {
    throw new Error("Couldn't find the current season");
  }

  const [table] = await fetchStandings(season);

  return table?.entries ?? [];
};

export default function LeagueTable() {
  const { club } = getPreferenceValues<Preferences.Widgets.LeagueTable>();

  const {
    data: entries = [],
    error,
    isLoading,
    revalidate,
  } = useCachedPromise(getStandings, [], {
    // Widgets can't show the default failure toast while they load: the empty state reports it.
    onError: () => undefined,
  });

  // Keep the favourite club on the card when it's below the rows that fit.
  let rows = entries.slice(0, MAX_ROWS);
  const favourite = entries.find((e) => e.team.id === club);
  if (favourite && !rows.includes(favourite)) {
    rows = [...rows.slice(0, MAX_ROWS - 1), favourite];
  }

  return (
    <Widget.List
      layout="rows"
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action
            title="Open Tables"
            icon={Icon.List}
            onAction={() =>
              launchCommand({ name: "table", type: LaunchType.UserInitiated })
            }
          />
          <Action.OpenInBrowser
            title="Open on Premier League"
            url="https://www.premierleague.com/en/tables"
          />
          <Action
            title="Refresh"
            icon={Icon.ArrowClockwise}
            onAction={revalidate}
          />
        </ActionPanel>
      }
    >
      {rows.map(({ team, overall }) => {
        const isFavourite = team.id === club;

        return (
          <Widget.List.Item
            key={team.id}
            title={`${overall.position}. ${team.shortName}`}
            icon={{ source: getClubLogo(team.id), fallback: "default.png" }}
            accessories={[
              ...(isFavourite
                ? [{ icon: { source: Icon.Star, tintColor: Color.Yellow } }]
                : []),
              {
                text: {
                  value: String(overall.points),
                  color: Color.PrimaryText,
                },
                tooltip: `Played ${overall.played} · GD ${overall.goalsFor - overall.goalsAgainst}`,
              },
            ]}
          />
        );
      })}
      {error ? (
        <Widget.EmptyState
          title="Couldn't Load the Table"
          subtitle={error.message}
        />
      ) : (
        <Widget.EmptyState
          title="No Table Yet"
          subtitle="The season hasn't started."
        />
      )}
    </Widget.List>
  );
}
