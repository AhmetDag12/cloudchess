import { Bot, BookOpen, ChartNoAxesCombined, Crosshair, DoorOpen, Download, GraduationCap,
  History, LayoutGrid, Monitor, Moon, Puzzle, ScanSearch, Settings, ShieldCheck,
  Sun, Swords, Trophy, Tv, UsersRound, UserRoundPlus, Medal, Zap } from 'lucide-react';
import type { StudioIconName } from './MenuIcons';

const glyphs = {
  play:Swords, open:DoorOpen, bot:Bot, puzzles:Puzzle, coordinates:Crosshair,
  openings:BookOpen, lessons:GraduationCap, analysis:ScanSearch, insights:ChartNoAxesCombined,
  clubs:UsersRound, leaderboard:Medal, tournaments:Trophy, tv:Tv, history:History,
  friends:UserRoundPlus, settings:Settings, admin:ShieldCheck, install:Download,
  monitor:Monitor, moon:Moon, sun:Sun, menu:LayoutGrid, storm:Zap
};

export function NavGlyph({name, className, active}: {
  name:StudioIconName; className?:string; active?:boolean;
}) {
  if (name === 'lichess') return <svg aria-hidden="true" className={className} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <path d="M5 21h15C19 13 21 6 12 5L9 2v4L3 13l2 3 6-3q0 3-5 5zM9 9h.2"/>
  </svg>;
  const Glyph = glyphs[name];
  return <Glyph aria-hidden="true" className={className} strokeWidth={active ? 2.3 : 1.85}/>;
}
