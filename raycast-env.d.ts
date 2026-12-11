/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Search Bar Filter - Select your preferred filtering method in the search bar for Matches. */
  "filter": "competition" | "club",
  /** Favourite Club - The club the League Table and My Club widgets follow. */
  "club": "all" | "3" | "7" | "91" | "94" | "36" | "8" | "9" | "31" | "11" | "54" | "88" | "40" | "2" | "14" | "43" | "1" | "4" | "17" | "56" | "6"
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `table` command */
  export type Table = ExtensionPreferences & {}
  /** Preferences accessible in the `match` command */
  export type Match = ExtensionPreferences & {}
  /** Preferences accessible in the `fixture` command */
  export type Fixture = ExtensionPreferences & {}
  /** Preferences accessible in the `club` command */
  export type Club = ExtensionPreferences & {}
  /** Preferences accessible in the `player` command */
  export type Player = ExtensionPreferences & {}
  /** Preferences accessible in the `award` command */
  export type Award = ExtensionPreferences & {}
}

declare namespace Preferences {
  namespace Widgets {
    export type NextMatch = ExtensionPreferences & {
  /** Club - The club whose next match the widget shows, or All Clubs for the next match of the league. */
  "club": "all" | "3" | "7" | "91" | "94" | "36" | "8" | "9" | "31" | "11" | "54" | "88" | "40" | "2" | "14" | "43" | "1" | "4" | "17" | "56" | "6"
}
    export type LeagueTable = ExtensionPreferences & {}
    export type Matchweek = ExtensionPreferences & {}
    export type MyClub = ExtensionPreferences & {}
  }
}

declare namespace Arguments {
  /** Arguments passed to the `table` command */
  export type Table = {}
  /** Arguments passed to the `match` command */
  export type Match = {}
  /** Arguments passed to the `fixture` command */
  export type Fixture = {}
  /** Arguments passed to the `club` command */
  export type Club = {}
  /** Arguments passed to the `player` command */
  export type Player = {}
  /** Arguments passed to the `award` command */
  export type Award = {}
}

