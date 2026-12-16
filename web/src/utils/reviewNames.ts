import type { UserProfile } from '../../../shared/protocol';
import { loadLichessSession } from '../lichess/auth';

export function reviewNames(profile: UserProfile | null): string[] {
  const names: string[] = [];
  if (profile?.handle) names.push(profile.handle);
  if (profile?.username) names.push(profile.username);
  if (profile?.lichessUsername) names.push(profile.lichessUsername);
  const lichessSess = loadLichessSession();
  if (lichessSess?.account.username) names.push(lichessSess.account.username);
  try {
    const localName = localStorage.getItem('chess_username');
    if (localName) names.push(localName);
  } catch {
    // ignore
  }
  return names;
}
