export type Color = 'w' | 'b';
export type ColorPreference = 'w' | 'b' | 'random';
export type Role = Color | 'spectator';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type TerminationReason =
  | 'checkmate'
  | 'timeout'
  | 'resign'
  | 'stalemate'
  | 'repetition'
  | 'insufficient'
  | 'fifty_move'
  | 'draw_agreement'
  | 'abandonment'
  | 'aborted';

export interface TimeControl {
  initialMs: number;
  incrementMs: number;
  /** Yazışmalı satrançta hamle başına gün (1-3) */
  daysPerMove?: number;
}

export function normalizeTimeControl(raw?: Partial<TimeControl>): {
  timeControl: TimeControl;
  timeKey: string;
} {
  const rawDays = Number(raw?.daysPerMove);
  if (Number.isFinite(rawDays) && rawDays > 0) {
    const days = Math.max(1, Math.min(3, Math.round(rawDays)));
    const timeControl: TimeControl = {
      initialMs: days * 86_400_000,
      incrementMs: 0,
      daysPerMove: days,
    };
    return { timeControl, timeKey: `${days}g` };
  }

  const rawInit = Number(raw?.initialMs ?? 300_000);
  const rawInc = Number(raw?.incrementMs ?? 3_000);
  const initSec = Math.max(
    30,
    Math.min(7_200, Math.round((Number.isFinite(rawInit) ? rawInit : 300_000) / 1000))
  );
  const incSec = Math.max(
    0,
    Math.min(120, Math.round((Number.isFinite(rawInc) ? rawInc : 3_000) / 1000))
  );
  const timeControl: TimeControl = { initialMs: initSec * 1000, incrementMs: incSec * 1000 };
  const timeKey = initSec % 60 === 0 ? `${initSec / 60}+${incSec}` : `${initSec}s+${incSec}`;
  return { timeControl, timeKey };
}

export const PLAYER_TITLES = ['GM', 'IM', 'FM', 'NM', 'CM', 'WGM', 'WIM', 'WFM', 'WCM'] as const;
export type PlayerTitle = typeof PLAYER_TITLES[number];
export type UserRole = 'user' | 'mod' | 'admin';

export interface UserRating {
  rating: number;
  rd: number;
  volatility: number;
  ratedGames: number;
}

export type ReportCategory = 'cheating' | 'abuse' | 'stalling' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ChatMessage {
  id: string;
  sender: string;
  role: Role;
  userId?: string;
  isGuest?: boolean;
  title?: PlayerTitle;
  channel?: 'players' | 'spectators';
  text: string;
  ts: number;
}

export interface RoomPlayerInfo {
  name: string;
  handle?: string;
  userId?: string;
  isGuest?: boolean;
  title?: PlayerTitle;
  rating?: number;
  rd?: number;
  role?: UserRole;
  connected: boolean;
}

export interface RoomStatePayload {
  roomCode: string;
  gameId: string;
  fen: string;
  pgn: string;
  initialFen?: string;
  chess960Index?: number;
  isPublic?: boolean;
  rated?: boolean;
  ratingDeltas?: { w?: number; b?: number };
  turn: Color;
  ply: number;
  status: 'waiting' | 'playing' | 'finished';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: TerminationReason;
  timeControl: TimeControl;
  clocks: { w: number; b: number };
  clockRunning: boolean;
  serverNow: number;
  turnStartedAt: number;
  disconnectedAt: { w?: number; b?: number };
  lastMove?: { from: string; to: string };
  players: {
    w?: RoomPlayerInfo;
    b?: RoomPlayerInfo;
  };
  spectatorCount: number;
  drawOfferedBy?: Color;
  takebackOfferedBy?: Color;
  rematchOfferedBy?: Color;
  clockOdds?: { w: number; b: number };
  allowBerserk?: boolean;
  berserk?: { w?: boolean; b?: boolean };
  tournamentId?: string;
  simulId?: string;
  chat: ChatMessage[];
}

export type ClientMessage =
  | { type: 'auth'; token?: string; ticket?: string; name?: string; spectate?: boolean }
  | { type: 'move'; from: string; to: string; promotion?: PromotionPiece }
  | { type: 'turn_ack'; ply: number }
  | { type: 'berserk' }
  | { type: 'resign' }
  | { type: 'offer_draw' }
  | { type: 'accept_draw' }
  | { type: 'decline_draw' }
  | { type: 'offer_takeback' }
  | { type: 'accept_takeback' }
  | { type: 'decline_takeback' }
  | { type: 'give_time'; seconds?: number }
  | { type: 'rematch' }
  | { type: 'chat'; text: string }
  | { type: 'ping'; clientTs: number }
  | { type: 'admin_delete_chat'; messageId: string }
  | { type: 'admin_clear_chat' }
  | { type: 'admin_system_message'; text: string }
  | { type: 'admin_adjust_clock'; side: Color; deltaSeconds: number }
  | { type: 'admin_kick_player'; side: Color; reason?: string }
  | { type: 'admin_abort_room'; reason?: string }
  | { type: 'admin_force_result'; result: '1-0' | '0-1' | '1/2-1/2' | '*'; reason?: string };

export type ServerMessage =
  | { type: 'welcome'; role: Role; token: string; state: RoomStatePayload }
  | { type: 'state'; state: RoomStatePayload }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'error'; message: string }
  | { type: 'pong'; clientTs: number; serverTime: number };

// --- Hesap, Arkadaşlık, Reyting, Moderasyon, Eşleştirme & Bulut Geçmiş Tipleri ---

export interface UserStats {
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
}

export interface UserProfile {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  title?: PlayerTitle;
  role: UserRole;
  rating: UserRating;
  mutedUntil?: number;
  banned?: boolean;
  bannedUntil?: number;
  banReason?: string;
  createdAt: number;
  stats: UserStats;
  lichessId?: string;
  lichessUsername?: string;
  lichessLinkedAt?: number;
}

export type PublicUserProfile = Omit<UserProfile, 'userId'> & { userId?: string };

export interface FriendSummary {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  title?: PlayerTitle;
  rating: number;
  rd: number;
  online: boolean;
  activeRoomCode?: string;
  stats: UserStats;
}

export interface FriendRequestItem {
  fromUserId: string;
  fromUsername: string;
  fromHandle: string;
  createdAt: number;
}

export interface GameInvite {
  id: string;
  fromUserId: string;
  fromHandle: string;
  toUserId: string;
  roomCode: string;
  timeControl: TimeControl;
  createdAt: number;
}

export interface OpenRoomListing {
  roomCode: string;
  hostName: string;
  hostHandle?: string;
  hostTitle?: PlayerTitle;
  hostRating?: number;
  timeControl: TimeControl;
  colorPref: ColorPreference;
  status: 'waiting' | 'playing';
  customFen: boolean;
  chess960Index?: number;
  clockOdds?: { w: number; b: number };
  playerCount: number;
  spectatorCount: number;
  createdAt: number;
  whiteName?: string;
  blackName?: string;
}

export interface CloudGamePlayer {
  userId?: string;
  name: string;
  handle?: string;
  title?: PlayerTitle;
  ratingBefore?: number;
  ratingDelta?: number;
}

export interface CloudGameRecord {
  id: string;
  roomCode: string;
  date: string;
  white: CloudGamePlayer;
  black: CloudGamePlayer;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination: TerminationReason;
  timeControl: TimeControl;
  opening: string;
  pgn: string;
  initialFen?: string;
  chess960Index?: number;
  whiteAccuracy?: number;
  blackAccuracy?: number;
  tournamentId?: string;
  simulId?: string;
  berserk?: { w?: boolean; b?: boolean };
  source?: 'cloudchess' | 'lichess';
  externalGameId?: string;
  externalUrl?: string;
}

export interface ModerationReport {
  id: string;
  reporterUserId: string;
  reporterHandle: string;
  targetUserId?: string;
  targetHandle: string;
  category: ReportCategory;
  reason: string;
  roomCode?: string;
  gameId?: string;
  pgn?: string;
  chatSnippet?: ChatMessage[];
  status: ReportStatus;
  createdAt: number;
  resolvedAt?: number;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface BlockedUserSummary {
  userId: string;
  handle: string;
}

export type HubClientMessage =
  | { type: 'auth'; ticket?: string; authToken?: string; paint?: { mobile: boolean; ms: number } }
  | { type: 'presence_room'; roomCode?: string }
  | { type: 'send_invite'; toUserId: string; timeControl: TimeControl; colorPref?: ColorPreference }
  | { type: 'decline_invite'; inviteId: string }
  | { type: 'queue_join'; timeControl: TimeControl; timeKey?: string }
  | { type: 'queue_leave' }
  | { type: 'ping' };

export type HubServerMessage =
  | {
      type: 'hub_snapshot';
      siteConfig?: SiteConfig;
      profile: UserProfile;
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      blockedUsers?: BlockedUserSummary[];
      activeSessions?: number;
      openRooms: OpenRoomListing[];
      queueCounts: Record<string, number>;
    }
  | { type: 'profile_updated'; profile: UserProfile }
  | {
      type: 'friends_updated';
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      blockedUsers?: BlockedUserSummary[];
    }
  | { type: 'open_rooms'; rooms: OpenRoomListing[] }
  | { type: 'queue_counts'; counts: Record<string, number>; activeKey?: string | null }
  | { type: 'queue_status'; activeKey: string | null; searchRange?: number | null }
  | { type: 'match_found'; roomCode: string; timeControl: TimeControl }
  | { type: 'game_invite'; invite: GameInvite }
  | { type: 'invite_created'; invite: GameInvite }
  | { type: 'invite_declined'; inviteId: string; byHandle: string }
  | { type: 'kicked'; reason: string; revoked?: boolean }
  | { type: 'site_config'; config: SiteConfig }
  | {
      type: 'admin_notice';
      id: string;
      text: string;
      tone: SiteBannerTone;
      from: string;
      ts: number;
    }
  | {
      type: 'tournament_match';
      tournamentId: string;
      tournamentName: string;
      roomCode: string;
      timeControl: TimeControl;
    }
  | {
      type: 'tournaments_updated';
      tournaments: TournamentSummary[];
    }
  | {
      type: 'simul_started';
      simulId: string;
      simulName: string;
      roomCode: string;
      timeControl: TimeControl;
    }
  | {
      type: 'simuls_updated';
      simuls: SimulSummary[];
    }
  | { type: 'error'; message: string }
  | { type: 'pong' };

// --- Reyting Geçmişi, Lider Tablosu & Arena Turnuvaları ---

export interface RatingHistoryPoint {
  ts: number;
  rating: number;
  delta: number;
  gameId?: string;
  source?: 'cloudchess' | 'lichess';
}

export type LichessClaimSkipReason =
  | 'casual'
  | 'non_standard'
  | 'custom_fen'
  | 'ineligible_speed'
  | 'ai_game'
  | 'not_participant'
  | 'too_short'
  | 'not_finished'
  | 'missing_opponent_rating'
  | 'opponent_daily_cap'
  | 'daily_cap';

export interface LichessClaimResult {
  retryable?: boolean;
  ok: boolean;
  applied: boolean;
  alreadyClaimed?: boolean;
  skippedReason?: LichessClaimSkipReason;
  ratingBefore?: number;
  ratingAfter?: number;
  ratingDelta?: number;
  profile?: UserProfile;
  game?: CloudGameRecord;
  error?: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  handle: string;
  title?: PlayerTitle;
  rating: number;
  rd: number;
  ratedGames: number;
  wins: number;
  draws: number;
  losses: number;
  gamesPlayed: number;
  online: boolean;
  activeRoomCode?: string;
}

export type TournamentStatus = 'upcoming' | 'running' | 'finished' | 'cancelled';
export type TournamentFormat = 'arena' | 'swiss' | 'team_battle';

export interface TournamentPlayer {
  userId: string;
  username: string;
  handle: string;
  title?: PlayerTitle;
  rating: number;
  score: number;
  streak: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  joinedAt: number;
  withdrawn?: boolean;
  activeRoomCode?: string;
  lastOpponentId?: string;
  lastGameFinishedAt?: number;
  buchholz?: number;
  byes?: number;
  berserks?: number;
  clubId?: string;
  clubTag?: string;
  clubName?: string;
}

export interface TournamentTeamStanding {
  clubId: string;
  clubName: string;
  clubTag: string;
  score: number;
  playerCount: number;
  leaders: Array<{ handle: string; score: number }>;
}

export interface TournamentPairing {
  id: string;
  roomCode: string;
  whiteUserId: string;
  whiteHandle: string;
  blackUserId: string;
  blackHandle: string;
  status: 'playing' | 'finished';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  startedAt: number;
  finishedAt?: number;
  round?: number;
}

export interface TournamentSummary {
  id: string;
  name: string;
  description?: string;
  createdByUserId: string;
  createdByHandle: string;
  timeControl: TimeControl;
  timeKey: string;
  rated: boolean;
  status: TournamentStatus;
  format?: TournamentFormat;
  totalRounds?: number;
  currentRound?: number;
  roundStartedAt?: number;
  clubId?: string;
  allowBerserk?: boolean;
  teamClubIds?: string[];
  teamLeadersCount?: number;
  startsAt: number;
  endsAt: number;
  durationMinutes: number;
  maxPlayers: number;
  playerCount: number;
  isPrivate: boolean;
  winnerHandle?: string;
  createdAt: number;
}

export interface TournamentDetail extends TournamentSummary {
  players: TournamentPlayer[];
  activeGames: TournamentPairing[];
  recentGames: TournamentPairing[];
  teamStandings?: TournamentTeamStanding[];
  isJoined?: boolean;
  myActiveRoomCode?: string;
}

// --- Süper Yönetici & Site Yapılandırma Tipleri ---

export type SiteBannerTone = 'info' | 'warning' | 'success' | 'danger';

export interface SiteConfig {
  googleClientId?: string;
  siteName: string;
  heroTitle: string;
  heroSubtitle: string;
  banner: {
    enabled: boolean;
    text: string;
    tone: SiteBannerTone;
  };
  maintenance: {
    enabled: boolean;
    message: string;
    disableRegistration: boolean;
    disableRoomCreation: boolean;
    disableMatchmaking: boolean;
    disableGuestPlay: boolean;
    disableChat: boolean;
  };
  defaultTimeControl: TimeControl;
  maxOpenRoomsPerUser: number;
  updatedAt: number;
  updatedBy?: string;
}

export interface AdminAuditEntry {
  id: string;
  ts: number;
  adminHandle: string;
  action: string;
  target?: string;
  detail?: string;
}

export interface AdminDashboardStats {
  totalUsers: number;
  onlineUsers: number;
  activeRoomsCount: number;
  openRoomsCount: number;
  queueCount: number;
  openReportsCount: number;
  totalReportsCount: number;
  bannedUsersCount: number;
  mutedUsersCount: number;
  modUsersCount: number;
  totalGamesRecorded: number;
  activeSessionsEstimate: number;
  maintenanceActive: boolean;
}

export interface AdminUserDetail {
  loginMethod: string;
  profile: UserProfile;
  online: boolean;
  activeRoomCode?: string;
  friendsCount: number;
  blockedCount: number;
  activeSessions: number;
  recentGames: CloudGameRecord[];
  reportsAgainst: ModerationReport[];
}

export interface AdminLiveRoomItem {
  roomCode: string;
  status: 'waiting' | 'playing' | 'finished';
  isPublic: boolean;
  rated?: boolean;
  whiteName?: string;
  blackName?: string;
  whiteUserId?: string;
  blackUserId?: string;
  spectatorCount: number;
  ply: number;
  timeControl?: TimeControl;
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
}

// --- Web Push, Yazışmalı Satranç, Kulüpler & Fair Play ---

export interface PushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  createdAt: number;
}

export interface CorrespondenceGameSummary {
  roomCode: string;
  whiteHandle: string;
  blackHandle: string;
  turn: Color;
  myColor: Color;
  isMyTurn: boolean;
  deadlineAt: number;
  daysPerMove: number;
  ply: number;
  lastMoveAt: number;
}

export interface ClubMember {
  userId: string;
  username: string;
  handle: string;
  title?: PlayerTitle;
  rating: number;
  online: boolean;
  activeRoomCode?: string;
  role: 'owner' | 'member';
  joinedAt: number;
}

export interface ClubWallPost {
  id: string;
  userId: string;
  handle: string;
  title?: PlayerTitle;
  text: string;
  createdAt: number;
}

export interface ClubSummary {
  id: string;
  name: string;
  tag: string;
  description?: string;
  pinnedNotice?: string;
  ownerUserId: string;
  ownerHandle: string;
  isPrivate: boolean;
  memberCount: number;
  avgRating: number;
  createdAt: number;
  isMember?: boolean;
}

export interface ClubDetail extends ClubSummary {
  inviteCode?: string;
  members: ClubMember[];
  tournaments: TournamentSummary[];
  simuls?: SimulSummary[];
  wallPosts?: ClubWallPost[];
}

export type FairPlayStatus = 'pending' | 'reviewed' | 'cleared';

export interface FairPlayFlag {
  id: string;
  targetUserId: string;
  targetHandle: string;
  gameId: string;
  roomCode: string;
  pgn: string;
  score: number;
  accuracy?: number;
  timingCv?: number;
  reasons: string[];
  status: FairPlayStatus;
  createdAt: number;
  reviewedBy?: string;
  reviewedAt?: number;
}

export type SimulStatus = 'upcoming' | 'running' | 'finished' | 'cancelled';

export interface SimulBoardLive {
  status: 'waiting' | 'playing' | 'finished';
  turn: Color;
  clocks: Record<Color, number>;
  clockRunning: boolean;
}

export interface SimulBoard {
  live?: SimulBoardLive;
  id: string;
  roomCode?: string;
  challengerUserId: string;
  challengerHandle: string;
  challengerTitle?: PlayerTitle;
  challengerRating: number;
  hostColor: Color;
  status: 'waiting' | 'playing' | 'finished';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  startedAt?: number;
  finishedAt?: number;
}

export interface SimulSummary {
  id: string;
  name: string;
  description?: string;
  hostUserId: string;
  hostHandle: string;
  hostTitle?: PlayerTitle;
  hostRating: number;
  hostColor: Color;
  hostExtraMinutes: number;
  timeControl: TimeControl;
  timeKey: string;
  clubId?: string;
  status: SimulStatus;
  maxBoards: number;
  boardCount: number;
  activeBoardsCount: number;
  hostScore: number;
  challengerScore: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
}

export interface SimulDetail extends SimulSummary {
  boards: SimulBoard[];
  isJoined?: boolean;
  isHost?: boolean;
  myRoomCode?: string;
}



