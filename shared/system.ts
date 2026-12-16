import type { AdminDashboardStats } from './protocol';

export interface Backup {
  id: string;
  started: number;
  completed?: number;
  automatic: boolean;
  players: number;
  failed?: boolean;
}

export type SystemAction =
  | { action: 'backup' }
  | { action: 'restore'; id: string; player: string; confirmation: string };

export interface SystemStatus {
  stats: AdminDashboardStats;
  backups: Backup[];
  storageBytes: number;
  vaultBytes: number;
  paint: Record<'mobile' | 'desktop', { total: number; count: number }>;
  sockets: number;
  disconnects: number;
  hubSince: number;
  turnstile: boolean;
  push: boolean;
  sample: { since: number; calls: number; errors: number; elapsed: number; limited: number };
}

export type SystemResponse = { ok: boolean; error?: string; system?: SystemStatus };
