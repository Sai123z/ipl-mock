import type { TeamCode } from '../types/auction';

export const TEAM_COLORS: Record<TeamCode, { bg: string; text: string; border: string; hex: string }> = {
  RCB: { bg: 'bg-team-rcb', text: 'text-on-team-rcb', border: 'border-team-rcb', hex: '#C8102E' },
  CSK: { bg: 'bg-team-csk', text: 'text-on-team-csk', border: 'border-team-csk', hex: '#F9CD05' },
  MI: { bg: 'bg-team-mi', text: 'text-on-team-mi', border: 'border-team-mi', hex: '#004BA0' },
  GT: { bg: 'bg-team-gt', text: 'text-on-team-gt', border: 'border-team-gt', hex: '#1B2133' },
  KKR: { bg: 'bg-team-kkr', text: 'text-on-team-kkr', border: 'border-team-kkr', hex: '#3A225D' },
  LSG: { bg: 'bg-team-lsg', text: 'text-on-team-lsg', border: 'border-team-lsg', hex: '#0057E2' },
  SRH: { bg: 'bg-team-srh', text: 'text-on-team-srh', border: 'border-team-srh', hex: '#D84315' },
  DC: { bg: 'bg-team-dc', text: 'text-on-team-dc', border: 'border-team-dc', hex: '#004C93' },
  RR: { bg: 'bg-team-rr', text: 'text-on-team-rr', border: 'border-team-rr', hex: '#C2185B' },
  PBKS: { bg: 'bg-team-pbks', text: 'text-on-team-pbks', border: 'border-team-pbks', hex: '#B71C1C' },
};

export function getTeamColor(code: TeamCode | string) {
  return TEAM_COLORS[code as TeamCode] ?? {
    bg: 'bg-dark-primary',
    text: 'text-dark-on-primary',
    border: 'border-dark-primary',
    hex: '#B2C5FF',
  };
}

export function formatCr(val: number): string {
  if (val < 1) {
    return `₹${Math.round(val * 100)}L`;
  }
  return `₹${val.toFixed(2)} Cr`;
}

export function formatCrAlways(val: number): string {
  return `₹${val.toFixed(2)} Cr`;
}

export function formatStep(diff: number): string {
  if (diff <= 0) return 'Base';
  if (diff < 1) return `+₹${Math.round(diff * 100)}L`;
  return `+₹${diff.toFixed(2)} Cr`;
}

export function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getClockNow(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}
