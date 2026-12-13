export type TeamCode =
  | 'LSG'
  | 'KKR'
  | 'SRH'
  | 'DC'
  | 'MI'
  | 'CSK'
  | 'RR'
  | 'PBKS'
  | 'RCB'
  | 'GT';

export type PlayerRole = 'Batter' | 'All-Rounder' | 'Wicketkeeper' | 'Bowler';
export type PlayerStatus = 'upcoming' | 'on-block' | 'sold' | 'unsold';
export type AuctionRound = 'capped1' | 'uncapped1' | 'round2' | 'accel';
export type AuctionMode = 'ai' | 'multiplayer';
export type AppScreen = 'lobby' | 'auction' | 'summary';
export type VoiceLanguage = 'en' | 'hi' | 'bilingual';
export type VoiceTone = 'opening' | 'bid' | 'warning' | 'sold' | 'unsold' | 'general';

export interface RetainedPlayer {
  name: string;
  role: PlayerRole;
  country: string;
  price: number;
  img?: string | null;
}

export interface Franchise {
  code: TeamCode;
  name: string;
  initialPurse: number;
  purse: number;
  retainedCount: number;
  players: number;
  retainedOS: number;
  overseas: number;
  maxSquad: number;
  maxOS: number;
  rtm: number;
  titles: number;
  venue: string;
  captain: string;
  retained: RetainedPlayer[];
}

export interface AuctionSet {
  id: number;
  code: string;
  round: AuctionRound;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface BidStepRecord {
  num: number;
  team: TeamCode;
  amount: number;
  step: string;
  clock: string;
  call: string;
}

export interface Player {
  id: number;
  setId: number;
  setCode: string;
  name: string;
  country: string;
  overseas: boolean;
  role: PlayerRole;
  cappedStatus: 'Capped' | 'Uncapped' | 'Associate';
  style: string;
  set: string;
  basePrice: number;
  matches: number;
  stat3Label: string;
  stat3Val: string;
  stat4Label: string;
  stat4Val: string;
  img: string | null;
  maxVal: number;
  status: PlayerStatus;
  soldTo: TeamCode | null;
  soldPrice: number;
  bids: BidStepRecord[];
}

export interface FeaturedLotHistory {
  id: string;
  playerId: number;
  name: string;
  photo: string | null;
  setTag: string;
  origin: 'OVERSEAS' | 'INDIAN';
  meta: string;
  winner: TeamCode | null;
  hammerPrice: string;
  basePrice: string;
  uplift: string;
  iplCaps: string;
  matches: string;
  primaryLabel: string;
  primaryValue: string;
  rateLabel: string;
  rateValue: string;
  prevTeam: string;
  scoutingNote: string;
  tags: string[];
  contested: {
    team: TeamCode;
    role: string;
    maxBid: string;
    impact: string;
  }[];
  winningMargin: string;
  duration: string;
  lotFooter: string;
  bids: {
    num: number;
    team: TeamCode;
    amount: string;
    step: string;
    clock: string;
    call: string;
  }[];
}
