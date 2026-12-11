import {
  Action,
  ActionPanel,
  getPreferenceValues,
  Icon,
  launchCommand,
  LaunchType,
  openExtensionPreferences,
  Widget,
} from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { format } from "date-fns";
import { ReactElement } from "react";
import { fetchStandings, fetchTeamForm, getActiveSeason } from "../api";
import { getKickoffDate, getMatchResult } from "../utils";
import { ANY_CLUB } from "../utils/widget";

const ordinal = (n: number) => {
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? "th"
      : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th");

  return `${n}${suffix}`;
};

const getClubSeason = async (club: string) => {
  const season = await getActiveSeason();
  if (!season) {
    throw new Error("Couldn't find the current season");
  }

  const [tables, teamForms] = await Promise.all([
    fetchStandings(season),
    fetchTeamForm(season),
  ]);

  const entry = tables[0]?.entries.find((e) => e.team.id === club);
  const teamForm = teamForms.find((f) => f.id === club);

  return entry ? { entry, teamForm } : null;
};

export default function MyClub() {
  const { club } = getPreferenceValues<Preferences.Widgets.MyClub>();
  const hasClub = club !== ANY_CLUB;

  const { data, error, isLoading, revalidate } = useCachedPromise(
    getClubSeason,
    [club],
    {
      execute: hasClub,
      // Widgets can't show the default failure toast while they load: the empty state reports it.
      onError: () => undefined,
    },
  );

  const team = data?.entry.team;

  const actions = hasClub ? (
    <ActionPanel>
      <Action
        title="Open Tables"
        icon={Icon.List}
        onAction={() =>
          launchCommand({ name: "table", type: LaunchType.UserInitiated })
        }
      />
      {team && (
        <Action.OpenInBrowser
          title="Open Club Page"
          url={`https://www.premierleague.com/en/clubs/${team.id}/${team.name.replace(/ /g, "-")}/overview`}
        />
      )}
      <Action
        title="Refresh"
        icon={Icon.ArrowClockwise}
        onAction={revalidate}
      />
    </ActionPanel>
  ) : (
    <ActionPanel>
      <Action
        title="Choose Club"
        icon={Icon.Gear}
        onAction={openExtensionPreferences}
      />
    </ActionPanel>
  );

  let items: ReactElement[] = [];
  if (data && team) {
    const { overall } = data.entry;
    const form = [...(data.teamForm?.form ?? [])].reverse();
    const next = data.teamForm?.next;
    const goalDifference = overall.goalsFor - overall.goalsAgainst;
    const possible = overall.played * 3;

    items = [
      <Widget.Stats.Item
        key="position"
        // Stats cards have no title of their own, so the club's name labels its position.
        title={team.shortName}
        value={ordinal(overall.position)}
        tooltip={`${team.name}: ${ordinal(overall.position)} in the Premier League`}
      />,
      <Widget.Stats.Item
        key="points"
        title="Points"
        value={String(overall.points)}
        fraction={possible ? overall.points / possible : undefined}
        tooltip={`${overall.points} of ${possible} possible, from ${overall.played} played`}
      />,
    ];

    if (next) {
      const isHome = next.homeTeam.id === team.id;
      const opponent = isHome ? next.awayTeam : next.homeTeam;
      const kickoff = getKickoffDate(next.kickoff, next.kickoffTimezone);

      items.push(
        <Widget.Stats.Item
          key="next"
          title={`Next · ${isHome ? "H" : "A"} · ${format(kickoff, "EEE d MMM, HH:mm")}`}
          value={opponent.shortName}
          tooltip={next.ground}
        />,
      );
    }

    if (form.length) {
      items.push(
        <Widget.Stats.Item
          key="form"
          title="Form"
          value={form.map((m) => getMatchResult(m, team.id)).join("")}
          tooltip={form
            .map(
              (m) =>
                `${m.homeTeam.abbr} ${m.homeTeam.score}–${m.awayTeam.score} ${m.awayTeam.abbr}`,
            )
            .join(", ")}
        />,
      );
    }

    items.push(
      <Widget.Stats.Item
        key="goal-difference"
        title="Goal Difference"
        value={
          goalDifference > 0 ? `+${goalDifference}` : String(goalDifference)
        }
        tooltip={`${overall.goalsFor} scored, ${overall.goalsAgainst} conceded`}
      />,
    );
  }

  let emptyState = (
    <Widget.EmptyState
      title="Club Not in the Table"
      subtitle="Your favourite club isn't in this season's Premier League."
    />
  );
  if (!hasClub) {
    emptyState = (
      <Widget.EmptyState
        title="Choose Your Club"
        subtitle="Set Favourite Club in the extension's settings."
      />
    );
  } else if (error) {
    emptyState = (
      <Widget.EmptyState
        title="Couldn't Load Your Club"
        subtitle={error.message}
      />
    );
  }

  return (
    <Widget.Stats isLoading={isLoading} actions={actions}>
      {items}
      {emptyState}
    </Widget.Stats>
  );
}
