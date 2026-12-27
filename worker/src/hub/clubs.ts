import type {
  ClubDetail,
  ClubMember,
  ClubSummary,
  ClubWallPost,
  OpenRoomListing,
  SimulSummary,
  TournamentSummary,
} from '../../../shared/protocol.ts';
import { generateCode, sanitizeText } from '../env.ts';
import type {
  OnlineEntry,
  RequireUserOptions,
  RequireUserResult,
  StoredClub,
  StoredSimul,
  StoredTournament,
  StoredUser,
} from './types.ts';

export interface ClubsHost {
  storage: DurableObjectStorage;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  getOnlineMap(): Map<string, OnlineEntry>;
  getOpenRoomsMap(): Promise<Record<string, OpenRoomListing>>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  getTournamentsList(): Promise<StoredTournament[]>;
  toTournamentSummary(t: StoredTournament): TournamentSummary;
  getSimulsList(): Promise<StoredSimul[]>;
  toSimulSummary(s: StoredSimul): SimulSummary;
}

export async function getClubsList(host: ClubsHost): Promise<StoredClub[]> {
  return (await host.storage.get<StoredClub[]>('clubs')) ?? [];
}

async function computeClubAvgRating(host: ClubsHost, c: StoredClub): Promise<number> {
  let ratingSum = 0;
  let count = 0;
  for (const m of c.members) {
    const u = await host.getUser(m.userId);
    if (u) {
      ratingSum += u.rating.rating;
      count++;
    }
  }
  return count > 0 ? Math.round(ratingSum / count) : 1500;
}

export async function buildClubSummary(
  host: ClubsHost,
  c: StoredClub,
  viewerUserId?: string,
  knownAvgRating?: number
): Promise<ClubSummary> {
  const avgRating =
    typeof knownAvgRating === 'number'
      ? knownAvgRating
      : typeof c.cachedAvgRating === 'number'
        ? c.cachedAvgRating
        : await computeClubAvgRating(host, c);
  return {
    id: c.id,
    name: c.name,
    tag: c.tag,
    description: c.description,
    pinnedNotice: c.pinnedNotice,
    ownerUserId: c.ownerUserId,
    ownerHandle: c.ownerHandle,
    isPrivate: c.isPrivate,
    memberCount: c.members.length,
    avgRating,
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
  let mutated = false;
  for (const c of all) {
    if (typeof c.cachedAvgRating !== 'number') {
      c.cachedAvgRating = await computeClubAvgRating(host, c);
      mutated = true;
    }
  }
  if (mutated) {
    await host.storage.put('clubs', all);
  }
  const visible = all.filter(
    (c) => !c.isPrivate || (viewerUserId && c.members.some((m) => m.userId === viewerUserId))
  );
  const clubs = await Promise.all(visible.map((c) => buildClubSummary(host, c, viewerUserId, c.cachedAvgRating)));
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
  const openMap = await host.getOpenRoomsMap();
  const members: ClubMember[] = [];
  let ratingSum = 0;
  for (const m of club.members) {
    const u = await host.getUser(m.userId);
    if (!u) continue;
    ratingSum += u.rating.rating;
    const live = online.get(u.userId);
    const visibleRoom =
      live?.activeRoomCode && openMap[live.activeRoomCode] ? live.activeRoomCode : undefined;
    members.push({
      userId: u.userId,
      username: u.username,
      handle: u.handle,
      title: u.title,
      rating: u.rating.rating,
      online: Boolean(live && live.sockets.length > 0),
      ...(visibleRoom ? { activeRoomCode: visibleRoom } : {}),
      role: m.role,
      joinedAt: m.joinedAt,
    });
  }
  members.sort((a, b) => b.rating - a.rating || a.joinedAt - b.joinedAt);
  const freshAvg = members.length > 0 ? Math.round(ratingSum / members.length) : 1500;
  if (club.cachedAvgRating !== freshAvg) {
    club.cachedAvgRating = freshAvg;
    await host.storage.put('clubs', clubs);
  }

  const tournaments = (await host.getTournamentsList())
    .filter((t) => t.clubId === club.id || (Array.isArray(t.teamClubIds) && t.teamClubIds.includes(club.id)))
    .map((t) => host.toTournamentSummary(t));

  const simuls = (await host.getSimulsList())
    .filter((s) => s.clubId === club.id)
    .map((s) => host.toSimulSummary(s));

  const summary = await buildClubSummary(host, club, viewerUserId, freshAvg);
  return {
    ok: true,
    status: 200,
    club: {
      ...summary,
      inviteCode: isMember ? club.inviteCode : undefined,
      members,
      tournaments,
      simuls,
      wallPosts: club.wallPosts ?? [],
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
    cachedAvgRating: Math.round(caller.rating.rating),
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
  club.cachedAvgRating = await computeClubAvgRating(host, club);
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
  if (club.members.length > 0) {
    if (club.ownerUserId === caller.userId) {
      club.ownerUserId = club.members[0].userId;
      club.members[0].role = 'owner';
      const nextOwner = await host.getUser(club.members[0].userId);
      if (nextOwner) {
        club.ownerHandle = nextOwner.handle;
      }
    }
    club.cachedAvgRating = await computeClubAvgRating(host, club);
  }
  await host.storage.put('clubs', next);
  return { ok: true, status: 200 };
}

export async function updateClub(
  host: ClubsHost,
  authToken: string,
  clubId: string,
  opts: { description?: string; isPrivate?: boolean; pinnedNotice?: string }
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Kulübü düzenleme yetkiniz yok.' };
  }

  if (opts.description !== undefined) {
    club.description = sanitizeText(opts.description, 160) || undefined;
  }
  if (typeof opts.isPrivate === 'boolean') {
    club.isPrivate = opts.isPrivate;
  }
  if (opts.pinnedNotice !== undefined) {
    club.pinnedNotice = sanitizeText(opts.pinnedNotice, 220) || undefined;
  }
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
}

export async function rotateClubInvite(
  host: ClubsHost,
  authToken: string,
  clubId: string
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Davet kodunu yenileme yetkiniz yok.' };
  }

  let nextCode = generateCode(6);
  for (let i = 0; i < 4 && nextCode === club.inviteCode; i++) {
    nextCode = generateCode(6);
  }
  club.inviteCode = nextCode;
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
}

export async function kickClubMember(
  host: ClubsHost,
  authToken: string,
  clubId: string,
  targetUserId: string
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Üye çıkarma yetkiniz yok.' };
  }
  if (!targetUserId || targetUserId === club.ownerUserId) {
    return { ok: false, status: 400, error: 'Kulüp kurucusu çıkarılamaz.' };
  }
  const exists = club.members.some((m) => m.userId === targetUserId);
  if (!exists) {
    return { ok: false, status: 404, error: 'Üye kulüpte bulunamadı.' };
  }

  club.members = club.members.filter((m) => m.userId !== targetUserId);
  club.cachedAvgRating = await computeClubAvgRating(host, club);
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
}

export async function transferClubOwner(
  host: ClubsHost,
  authToken: string,
  clubId: string,
  targetUserId: string
): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
  if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Kuruculuk devretme yetkiniz yok.' };
  }
  if (!targetUserId || targetUserId === club.ownerUserId) {
    return { ok: false, status: 400, error: 'Geçerli bir hedef üye seçin.' };
  }
  const targetMember = club.members.find((m) => m.userId === targetUserId);
  if (!targetMember) {
    return { ok: false, status: 404, error: 'Hedef kullanıcı bu kulübün üyesi değil.' };
  }
  const targetUser = await host.getUser(targetUserId);
  if (!targetUser) {
    return { ok: false, status: 404, error: 'Hedef kullanıcı bulunamadı.' };
  }

  for (const m of club.members) {
    m.role = m.userId === targetUserId ? 'owner' : 'member';
  }
  club.ownerUserId = targetUserId;
  club.ownerHandle = targetUser.handle;
  await host.storage.put('clubs', clubs);
  return getClub(host, club.id, authToken);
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

export async function postClubWallMessage(
  host: ClubsHost,
  authToken: string,
  clubId: string,
  textRaw: string
): Promise<{ ok: boolean; status: number; post?: ClubWallPost; wallPosts?: ClubWallPost[]; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const allowed = await host.checkRateLimit(`club_wall:${caller.userId}`, 10, 60_000);
  if (!allowed) {
    return { ok: false, status: 429, error: 'Çok hızlı duvar mesajı gönderiyorsunuz.' };
  }

  const text = sanitizeText(textRaw || '', 280);
  if (!text) {
    return { ok: false, status: 400, error: 'Mesaj boş olamaz.' };
  }

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };

  const isMember = club.members.some((m) => m.userId === caller.userId);
  if (!isMember) {
    return { ok: false, status: 403, error: 'Kulüp duvarına yazmak için kulüp üyesi olmalısınız.' };
  }

  const post: ClubWallPost = {
    id: generateCode(10),
    userId: caller.userId,
    handle: caller.handle,
    title: caller.title,
    text,
    createdAt: Date.now(),
  };
  club.wallPosts = [post, ...(club.wallPosts ?? [])].slice(0, 30);
  await host.storage.put('clubs', clubs);
  return { ok: true, status: 200, post, wallPosts: club.wallPosts };
}

export async function deleteClubWallMessage(
  host: ClubsHost,
  authToken: string,
  clubId: string,
  postId: string
): Promise<{ ok: boolean; status: number; wallPosts?: ClubWallPost[]; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const clubs = await getClubsList(host);
  const club = clubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };

  const posts = club.wallPosts ?? [];
  const target = posts.find((p) => p.id === postId);
  if (!target) return { ok: false, status: 404, error: 'Mesaj bulunamadı.' };

  const canDelete =
    caller.role === 'admin' ||
    club.ownerUserId === caller.userId ||
    target.userId === caller.userId;
  if (!canDelete) {
    return { ok: false, status: 403, error: 'Bu mesajı silme yetkiniz yok.' };
  }

  club.wallPosts = posts.filter((p) => p.id !== postId);
  await host.storage.put('clubs', clubs);
  return { ok: true, status: 200, wallPosts: club.wallPosts };
}

// --- Fair Play İnceleme Sırası (Sadece Yönetici, Otomatik Ban Yok) ---
