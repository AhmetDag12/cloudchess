import type {
  ClubDetail,
  ClubSummary,
  ClubWallPost,
  Color,
  CorrespondenceGameSummary,
  SimulDetail,
  SimulSummary,
  TimeControl,
  TournamentDetail,
  TournamentFormat,
  TournamentSummary,
} from '../../../shared/protocol';
import { uiText } from '../i18n/language.ts';
import { localizeResult } from '../i18n/serverMessages.ts';

export interface CreateTournamentPayload {
  name: string;
  description?: string;
  timeControl: TimeControl;
  durationMinutes: number;
  startDelayMinutes: number;
  maxPlayers: number;
  rated: boolean;
  password?: string;
  format?: TournamentFormat;
  totalRounds?: number;
  clubId?: string;
  allowBerserk?: boolean;
  teamClubIds?: string[];
  teamLeadersCount?: number;
}

export interface CreateSimulPayload {
  name: string;
  description?: string;
  timeControl: TimeControl;
  hostExtraMinutes: number;
  hostColor: Color;
  maxBoards: number;
  clubId?: string;
}

async function readJsonLocalized<T>(res: Response): Promise<T> {
  return (await res.json().then(localizeResult).catch(() => ({}))) as T;
}

export async function apiFetchTournaments(
  apiUrl: string
): Promise<{ ok: boolean; tournaments?: TournamentSummary[]; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/tournaments`);
    const data = await readJsonLocalized<{ ok?: boolean; tournaments?: TournamentSummary[]; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Turnuvalar yüklenemedi.', 'Could not load tournaments.') };
    }
    return { ok: true, tournaments: data.tournaments ?? [] };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchTournamentDetail(
  apiUrl: string,
  authToken: string,
  id: string
): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/tournaments/${encodeURIComponent(id)}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
    const data = await readJsonLocalized<{ ok?: boolean; tournament?: TournamentDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.tournament) {
      return { ok: false, error: data.error || uiText('Turnuva bulunamadı.', 'Tournament not found.') };
    }
    return { ok: true, tournament: data.tournament };
  } catch {
    return { ok: false, error: uiText('Turnuva detayı yüklenemedi.', 'Could not load tournament details.') };
  }
}

export async function apiCreateTournament(
  apiUrl: string,
  authToken: string,
  opts: CreateTournamentPayload
): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/tournaments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(opts),
    });
    const data = await readJsonLocalized<{ ok?: boolean; tournament?: TournamentDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.tournament) {
      return { ok: false, error: data.error || uiText('Turnuva oluşturulamadı.', 'Could not create tournament.') };
    }
    return { ok: true, tournament: data.tournament };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiTournamentAction(
  apiUrl: string,
  authToken: string,
  id: string,
  action: 'join' | 'leave' | 'start' | 'cancel',
  body?: Record<string, unknown>
): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/tournaments/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: body ? JSON.stringify(body) : '{}',
    });
    const data = await readJsonLocalized<{ ok?: boolean; tournament?: TournamentDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.tournament) {
      return { ok: false, error: data.error || uiText('Turnuva işlemi başarısız.', 'Tournament action failed.') };
    }
    return { ok: true, tournament: data.tournament };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiDeleteTournament(
  apiUrl: string,
  authToken: string,
  id: string
): Promise<{ ok: boolean; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/tournaments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Turnuva silinemedi.', 'Could not delete tournament.') };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchCorrespondenceGames(
  apiUrl: string,
  authToken: string
): Promise<{ ok: boolean; games?: CorrespondenceGameSummary[]; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/correspondence`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; games?: CorrespondenceGameSummary[]; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Yazışmalı maçlar yüklenemedi.', 'Could not load correspondence games.') };
    }
    return { ok: true, games: data.games ?? [] };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchClubs(
  apiUrl: string,
  authToken: string
): Promise<{ ok: boolean; clubs?: ClubSummary[]; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/clubs`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
    const data = await readJsonLocalized<{ ok?: boolean; clubs?: ClubSummary[]; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Kulüpler yüklenemedi.', 'Could not load clubs.') };
    }
    return { ok: true, clubs: data.clubs ?? [] };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchClubDetail(
  apiUrl: string,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Kulüp bulunamadı.', 'Club not found.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiCreateClub(
  apiUrl: string,
  authToken: string,
  opts: { name: string; tag: string; description?: string; isPrivate?: boolean }
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(opts),
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Kulüp oluşturulamadı.', 'Could not create club.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiJoinClub(
  apiUrl: string,
  authToken: string,
  opts: { clubId?: string; inviteCode?: string }
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(opts),
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Kulübe katılınamadı.', 'Could not join club.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiLeaveClub(
  apiUrl: string,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Kulüpten ayrılınamadı.', 'Could not leave club.') };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiDeleteClub(
  apiUrl: string,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Kulüp silinemedi.', 'Could not delete club.') };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiUpdateClub(
  apiUrl: string,
  authToken: string,
  clubId: string,
  opts: { description?: string; isPrivate?: boolean; pinnedNotice?: string }
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(opts),
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Kulüp güncellenemedi.', 'Could not update club.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiRotateClubInvite(
  apiUrl: string,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/rotate-invite`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Davet kodu yenilenemedi.', 'Could not rotate invite code.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiKickClubMember(
  apiUrl: string,
  authToken: string,
  clubId: string,
  targetUserId: string
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/kick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ targetUserId }),
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Üye çıkarılamadı.', 'Could not remove member.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiTransferClubOwner(
  apiUrl: string,
  authToken: string,
  clubId: string,
  targetUserId: string
): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ targetUserId }),
    });
    const data = await readJsonLocalized<{ ok?: boolean; club?: ClubDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.club) {
      return { ok: false, error: data.error || uiText('Kuruculuk devredilemedi.', 'Could not transfer ownership.') };
    }
    return { ok: true, club: data.club };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiPostClubWall(
  apiUrl: string,
  authToken: string,
  clubId: string,
  text: string
): Promise<{ ok: boolean; post?: ClubWallPost; wallPosts?: ClubWallPost[]; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/wall`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ text }),
    });
    const data = await readJsonLocalized<{
      ok?: boolean;
      post?: ClubWallPost;
      wallPosts?: ClubWallPost[];
      error?: string;
    }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Mesaj gönderilemedi.', 'Could not post message.') };
    }
    return { ok: true, post: data.post, wallPosts: data.wallPosts };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiDeleteClubWall(
  apiUrl: string,
  authToken: string,
  clubId: string,
  postId: string
): Promise<{ ok: boolean; wallPosts?: ClubWallPost[]; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(
      `${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/wall/${encodeURIComponent(postId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }
    );
    const data = await readJsonLocalized<{ ok?: boolean; wallPosts?: ClubWallPost[]; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Mesaj silinemedi.', 'Could not delete message.') };
    }
    return { ok: true, wallPosts: data.wallPosts };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchSimuls(
  apiUrl: string
): Promise<{ ok: boolean; simuls?: SimulSummary[]; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/simuls`);
    const data = await readJsonLocalized<{ ok?: boolean; simuls?: SimulSummary[]; error?: string }>(res);
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Simultaneler yüklenemedi.', 'Could not load simuls.') };
    }
    return { ok: true, simuls: data.simuls ?? [] };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiFetchSimulDetail(
  apiUrl: string,
  authToken: string,
  id: string
): Promise<{ ok: boolean; simul?: SimulDetail; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/simuls/${encodeURIComponent(id)}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
    const data = await readJsonLocalized<{ ok?: boolean; simul?: SimulDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.simul) {
      return { ok: false, error: data.error || uiText('Simultane bulunamadı.', 'Simul not found.') };
    }
    return { ok: true, simul: data.simul };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiCreateSimul(
  apiUrl: string,
  authToken: string,
  opts: CreateSimulPayload
): Promise<{ ok: boolean; simul?: SimulDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/simuls`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(opts),
    });
    const data = await readJsonLocalized<{ ok?: boolean; simul?: SimulDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.simul) {
      return { ok: false, error: data.error || uiText('Simultane oluşturulamadı.', 'Could not create simul.') };
    }
    return { ok: true, simul: data.simul };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiSimulAction(
  apiUrl: string,
  authToken: string,
  id: string,
  action: 'join' | 'leave' | 'start' | 'cancel'
): Promise<{ ok: boolean; simul?: SimulDetail; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/simuls/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await readJsonLocalized<{ ok?: boolean; simul?: SimulDetail; error?: string }>(res);
    if (!res.ok || !data.ok || !data.simul) {
      return { ok: false, error: data.error || uiText('Simultane işlemi başarısız.', 'Simul action failed.') };
    }
    return { ok: true, simul: data.simul };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}
