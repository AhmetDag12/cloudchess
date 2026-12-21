import type {
  ClubDetail,
  ClubMember,
  ClubSummary,
  TournamentSummary,
} from '../../../shared/protocol';
import { generateCode, sanitizeText } from '../env';
import type {
  OnlineEntry,
  RequireUserOptions,
  RequireUserResult,
  StoredClub,
  StoredTournament,
  StoredUser,
} from './types';

export interface ClubsHost {
  storage: DurableObjectStorage;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  getOnlineMap(): Map<string, OnlineEntry>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  getTournamentsList(): Promise<StoredTournament[]>;
  toTournamentSummary(t: StoredTournament): TournamentSummary;
}

export async function getClubsList(host: ClubsHost): Promise<StoredClub[]> {
  return (await host.storage.get<StoredClub[]>('clubs')) ?? [];
}

export async function buildClubSummary(host: ClubsHost, c: StoredClub, viewerUserId?: string): Promise<ClubSummary> {
  let ratingSum = 0;
  let count = 0;
  for (const m of c.members) {
    const u = await host.getUser(m.userId);
    if (u) {
      ratingSum += u.rating.rating;
      count++;
    }
  }
  return {
    id: c.id,
    name: c.name,
    tag: c.tag,
    description: c.description,
    ownerUserId: c.ownerUserId,
    ownerHandle: c.ownerHandle,
    isPrivate: c.isPrivate,
    memberCount: c.members.length,
    avgRating: count > 0 ? Math.round(ratingSum / count) : 1500,
    createdAt: c.createdAt,
    isMember: viewerUserId ? c.members.some((m) => m.userId === viewerUserId) : false,
  };
}

export async function listClubs(host: ClubsHost, authToken?: string): Promise<{
  ok: true;
  status: number;
  clubs: ClubSummary[];
}> {
  let viewerUserId: string | undefined;
  if (authToken) {
    const verified = await host.requireUser(authToken);
    if (verified.ok) viewerUserId = verified.user.userId;
  }
  const all = await getClubsList(host);
  const visible = all.filter(
    (c) => !c.isPrivate || (viewerUserId && c.members.some((m) => m.userId === viewerUserId))
  );
  const clubs = await Promise.all(visible.map((c) => buildClubSummary(host, c, viewerUserId)));
  return { ok: true, status: 200, clubs };
}

export async function getClub(host: ClubsHost,
  clubId: string,
  authToken?: string
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  let viewerUserId: string | undefined;
  if (authToken) {
    const verified = await host.requireUser(authToken);
    if (verified.ok) viewerUserId = verified.user.userId;
  }
  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  const isMember = Boolean(viewerUserId && club.members.some((m) => m.userId === viewerUserId));
  if (club.isPrivate && !isMember) {
    return { ok: false, status: 403, error: 'Bu özel kulübe erişim izniniz yok.' };
  }

  const online = host.getOnlineMap();
  const members: ClubMember[] = [];
  for (const m of club.members) {
    const u = await host.getUser(m.userId);
    if (!u) continue;
    members.push({
      userId: u.userId,
      username: u.username,
      handle: u.handle,
      title: u.title,
      rating: u.rating.rating,
      online: online.has(u.userId),
      role: m.role,
      joinedAt: m.joinedAt,
    });
  }
  members.sort((a, b) => b.rating - a.rating || a.joinedAt - b.joinedAt);

  const tournaments = (await host.getTournamentsList())
    .filter((t) => t.clubId === club.id || (Array.isArray(t.teamClubIds) && t.teamClubIds.includes(club.id)))
    .map((t) => host.toTournamentSummary(t));

  const summary = await buildClubSummary(host, club, viewerUserId);
  return {
    ok: true,
    status: 200,
    club: {
      ...summary,
      inviteCode: isMember ? club.inviteCode : undefined,
      members,
      tournaments,
    },
  };
}

export async function createClub(host: ClubsHost,
  authToken: string,
  opts: { name: string; tag: string; description?: string; isPrivate?: boolean }
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const allowed = await host.checkRateLimit(`club_create:${caller.userId}`, 3, 60 * 60_000);
  if (!allowed) {
    return { ok: false, status: 429, error: 'Çok sık kulüp oluşturuyorsunuz.' };
  }

  const name = sanitizeText(opts.name || '', 40);
  const tag = (opts.tag || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const description = sanitizeText(opts.description || '', 160) || undefined;
  if (name.length < 3) return { ok: false, status: 400, error: 'Kulüp adı en az 3 karakter olmalı.' };
  if (tag.length < 2) return { ok: false, status: 400, error: 'Kulüp etiketi 2-6 harf/rakam olmalı.' };

  const clubs = await getClubsList(host);
  if (clubs.length >= 100) {
    return { ok: false, status: 400, error: 'Kulüp kapasitesi doldu.' };
  }
  const myCount = clubs.filter((c) => c.members.some((m) => m.userId === caller.userId)).length;
  if (myCount >= 3 && caller.role !== 'admin') {
    return { ok: false, status: 400, error: 'En fazla 3 kulübe üye olabilirsiniz.' };
  }

  const now = Date.now();
  const club: StoredClub = {
    id: generateCode(8),
    name,
    tag,
    description,
    ownerUserId: caller.userId,
    ownerHandle: caller.handle,
    isPrivate: Boolean(opts.isPrivate),
    inviteCode: generateCode(6),
    createdAt: now,
    members: [{ userId: caller.userId, role: 'owner', joinedAt: now }],
  };
  clubs.unshift(club);
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
}

export async function joinClub(host: ClubsHost,
  authToken: string,
  opts: { clubId?: string; inviteCode?: string }
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const code = (opts.inviteCode || '').trim().toUpperCase();
  const club = code
    ? clubs.find((c) => c.inviteCode === code)
    : clubs.find((c) => c.id === opts.clubId);

  if (!club) return { ok: false, status: 404, error: 'Kulüp veya davet kodu bulunamadı.' };
  if (club.isPrivate && !code) {
    return { ok: false, status: 403, error: 'Özel kulübe davet koduyla katılabilirsiniz.' };
  }
  if (club.members.some((m) => m.userId === caller.userId)) {
    return getClub(host, club.id, authToken);
  }
  if (club.members.length >= 50) {
    return { ok: false, status: 400, error: 'Kulüp üye sınırı (50) doldu.' };
  }
  const myCount = clubs.filter((c) => c.members.some((m) => m.userId === caller.userId)).length;
  if (myCount >= 3 && caller.role !== 'admin') {
    return { ok: false, status: 400, error: 'En fazla 3 kulübe üye olabilirsiniz.' };
  }

  club.members.push({ userId: caller.userId, role: 'member', joinedAt: Date.now() });
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
}

export async function leaveClub(host: ClubsHost,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };

  club.members = club.members.filter((m) => m.userId !== caller.userId);
  const next = club.members.length === 0 ? clubs.filter((c) => c.id !== clubId) : clubs;
  if (club.members.length > 0 && club.ownerUserId === caller.userId) {
    club.ownerUserId = club.members[0].userId;
    club.members[0].role = 'owner';
    const nextOwner = await host.getUser(club.members[0].userId);
    if (nextOwner) {
      club.ownerHandle = nextOwner.handle;
    }
  }
  await host.storage.put('clubs', next);
  return { ok: true, status: 200 };
}

export async function deleteClub(host: ClubsHost,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Kulübü silme yetkiniz yok.' };
  }
  await host.storage.put(
    'clubs',
    clubs.filter((c) => c.id !== clubId)
  );
  return { ok: true, status: 200 };
}

// --- Fair Play İnceleme Sırası (Sadece Yönetici, Otomatik Ban Yok) ---
