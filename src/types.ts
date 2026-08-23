export interface NewsItem {
  id: string;
  title: string;
  link: string;
  description: string;
  image?: string;
  source: string;
  category: "mercato" | "societario" | "generale";
  pubDate: string;
}

export interface LiveMatch {
  id: string;
  league: string;
  status: "live" | "scheduled" | "finished";
  statusDetail: string;
  minute?: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  homeScore: number | null;
  awayScore: number | null;
  kickoff: string;
}