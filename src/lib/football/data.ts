// one row per team-season: [season, club, played, won, drawn, lost, gf, ga, points, position, teams, relegated, points deducted, promoted,
// the club's name at the time, if it was another one]
export type RawRow = [string, string, number, number, number, number, number, number, number, number, number, number, number, number, string?];
/** Clubs with more than one name, or tied to another club (trailingzero-dataprep's football/clubs.json). */
export type ClubInfo = {
  names?: string[]; // earlier names, in this league
  note?: string; // mergers, successors, re-foundings
  related?: string[]; // the clubs in the note that also played in this league
  was?: string[]; // names older versions of the data used, so old addresses still work
};
/** Clubs that left for reasons other than results, by "season|team": [kind, story] (data/history/departures.md). */
export type Left = [string, string];
export type LeagueData = { id: string; tier: number; rows: RawRow[]; left?: Record<string, Left>; clubs?: Record<string, ClubInfo>; current: { season: string; asOf: string; rows: RawRow[] } };

export type Row = {
  season: string;
  team: string; // the club, by its latest name
  name: string; // what it was called that season
  info?: ClubInfo;
  p: number; w: number; d: number; l: number; gf: number; ga: number;
  pts: number; pos: number; n: number; rel: boolean; ded: number; cur: boolean;
  up: boolean; // promoted (second divisions)
  champ: boolean; // won a top flight (second divisions mark promotion instead)
  left: Left | null; // left the league for reasons other than results
};

const toRow = (r: RawRow, cur: boolean, { tier = 1, left, clubs }: LeagueData): Row => ({
  season: r[0], team: r[1], name: r[14] ?? r[1], info: clubs?.[r[1]], p: r[2], w: r[3], d: r[4], l: r[5], gf: r[6], ga: r[7],
  pts: r[8], pos: r[9], n: r[10], rel: !!r[11], ded: r[12], cur,
  up: !!r[13], champ: tier === 1 && !cur && r[9] === 1, left: (!cur && left?.[`${r[0]}|${r[1]}`]) || null
});

/** Finished seasons first, then the current season's table so far. */
export const toRows = (data: LeagueData): Row[] => [
  ...data.rows.map((r) => toRow(r, false, data)),
  ...data.current.rows.map((r) => toRow(r, true, data))
];
