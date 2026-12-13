import { useMemo, useState } from 'react';
import { Banknote, Gavel, RotateCcw, Sparkles, Users } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import type { Franchise, PlayerRole, TeamCode } from '../types/auction';
import { formatCr, formatCrAlways, getTeamColor } from '../utils/format';
import { BroadcastHeader } from './BroadcastHeader';
import { PlayerAvatar } from './PlayerAvatar';

interface CombinedRosterItem {
  id?: number;
  name: string;
  role: PlayerRole;
  country: string;
  price: number;
  set: string;
  acq: 'Auction' | 'Retained';
  img?: string | null;
}

export function SummaryView() {
  const {
    franchises,
    players,
    summarySelectedCode,
    setSummarySelectedCode,
    setScreen,
    openLotModal,
    loadSampleAuction,
    resetAuction,
  } = useAuction();

  const [acqFilter, setAcqFilter] = useState<'All' | 'Auction' | 'Retained'>('All');
  const [roleFilter, setRoleFilter] = useState<'All' | PlayerRole>('All');

  const soldPlayers = useMemo(
    () => players.filter((p) => p.status === 'sold' && p.soldTo !== null),
    [players]
  );

  const unsoldCount = useMemo(
    () => players.filter((p) => p.status === 'unsold').length,
    [players]
  );

  const getFranchiseStats = (f: Franchise) => {
    const buys = soldPlayers.filter((p) => p.soldTo === f.code);
    const auctionSpent = buys.reduce((sum, p) => sum + p.soldPrice, 0);
    const purseLeft = f.purse;
    const totalSpent = Number((130 - purseLeft).toFixed(2));
    const squadCount = f.players;
    const overseasCount = f.overseas;

    const combined: CombinedRosterItem[] = [
      ...buys.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        country: p.country,
        price: p.soldPrice,
        set: p.set,
        acq: 'Auction' as const,
        img: p.img,
      })),
      ...f.retained.map((r) => ({
        name: r.name,
        role: r.role,
        country: r.country,
        price: r.price,
        set: 'RETAINED',
        acq: 'Retained' as const,
        img: r.img || null,
      })),
    ];

    const roles: Record<PlayerRole, number> = {
      Batter: 0,
      'All-Rounder': 0,
      Wicketkeeper: 0,
      Bowler: 0,
    };
    combined.forEach((p) => {
      roles[p.role] = (roles[p.role] || 0) + 1;
    });

    return {
      buys,
      auctionSpent,
      purseLeft,
      totalSpent,
      squadCount,
      overseasCount,
      combined,
      roles,
    };
  };

  const selectedFranchise =
    franchises.find((f) => f.code === summarySelectedCode) || franchises[0];
  const selectedStats = getFranchiseStats(selectedFranchise);
  const selectedColor = getTeamColor(selectedFranchise.code);

  // League KPIs
  const totalRemaining = useMemo(
    () => franchises.reduce((sum, f) => sum + f.purse, 0),
    [franchises]
  );
  const totalDeployed = Number((1300 - totalRemaining).toFixed(2));
  const overseasSoldCount = useMemo(
    () => soldPlayers.filter((p) => p.overseas).length,
    [soldPlayers]
  );

  const topBuy = useMemo(() => {
    if (soldPlayers.length === 0) return null;
    return [...soldPlayers].sort((a, b) => b.soldPrice - a.soldPrice)[0];
  }, [soldPlayers]);

  const top8Signings = useMemo(
    () => [...soldPlayers].sort((a, b) => b.soldPrice - a.soldPrice).slice(0, 8),
    [soldPlayers]
  );

  const filteredRoster = selectedStats.combined.filter((p) => {
    const okAcq = acqFilter === 'All' || p.acq === acqFilter;
    const okRole = roleFilter === 'All' || p.role === roleFilter;
    return okAcq && okRole;
  });

  const capPct = Math.min(100, Math.round((selectedStats.totalSpent / 130) * 1000) / 10);
  const totalCore = selectedStats.combined.length || 1;

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <BroadcastHeader variant="summary" />

      <main className="max-w-[1440px] w-full mx-auto px-6 py-6 flex-1 flex flex-col gap-6">
        {/* Session Mode Bar */}
        <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-[12px] font-semibold text-dark-on-surface">
              {soldPlayers.length === 0
                ? 'Showing live pre-auction retained squads (0 lots hammered yet).'
                : `Live auction ledger: ${soldPlayers.length} players signed across 10 franchises.`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadSampleAuction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-dark-primary text-dark-on-primary rounded font-label text-[12px] font-semibold hover:opacity-90 transition-opacity duration-100 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Simulate Completed Auction (47 Buys)</span>
            </button>
            <button
              type="button"
              onClick={resetAuction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant rounded font-label text-[12px] font-semibold hover:bg-dark-surface-container-high transition-colors duration-100 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Auction</span>
            </button>
          </div>
        </div>

        {/* Section 1: 4-Card Auction Summary KPI Strip */}
        <section
          aria-label="Auction highlights"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
        >
          <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant">
                League Purse Deployed
              </span>
              <Banknote className="w-5 h-5 text-dark-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[24px] leading-7 font-bold text-dark-primary tabular-nums">
                {formatCrAlways(totalDeployed)}
              </span>
              <span className="font-body text-[12px] text-dark-on-surface-variant tabular-nums">
                {formatCrAlways(totalRemaining)} remaining across 10 franchises
              </span>
            </div>
          </article>

          <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant">
                Auction Activity
              </span>
              <Users className="w-5 h-5 text-dark-secondary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[24px] leading-7 font-bold text-dark-on-surface tabular-nums">
                {soldPlayers.length} Sold
              </span>
              <span className="font-body text-[12px] text-dark-on-surface-variant tabular-nums">
                {overseasSoldCount} Overseas · {soldPlayers.length - overseasSoldCount} Indian ·{' '}
                {unsoldCount > 0
                  ? `${unsoldCount} Unsold`
                  : `${players.length - soldPlayers.length} Remaining`}
              </span>
            </div>
          </article>

          <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant">
                Top Acquisition
              </span>
              {topBuy && topBuy.soldTo ? (
                <span
                  className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${
                    getTeamColor(topBuy.soldTo).bg
                  } ${getTeamColor(topBuy.soldTo).text}`}
                >
                  {topBuy.soldTo}
                </span>
              ) : (
                <span className="font-mono text-[12px] text-dark-on-surface-variant">—</span>
              )}
            </div>
            {topBuy ? (
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded overflow-hidden border border-dark-outline-variant shrink-0">
                  <PlayerAvatar name={topBuy.name} src={topBuy.img} initialsClassName="text-sm" />
                </div>
                <div className="flex flex-col">
                  <span className="font-headline text-[15px] font-semibold text-dark-on-surface">
                    {topBuy.name}
                  </span>
                  <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                    {formatCrAlways(topBuy.soldPrice)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <span className="font-headline text-[15px] font-semibold text-dark-on-surface">
                  No Lots Sold Yet
                </span>
                <span className="font-body text-[12px] text-dark-on-surface-variant">
                  Hammer a lot in Live Room or simulate results
                </span>
              </div>
            )}
          </article>

          <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant">
                Selected Franchise Fill
              </span>
              <span
                className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${selectedColor.bg} ${selectedColor.text}`}
              >
                {selectedFranchise.code}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[24px] leading-7 font-bold text-dark-on-surface tabular-nums">
                {selectedStats.squadCount} / 25 Players
              </span>
              <span className="font-body text-[12px] text-dark-on-surface-variant tabular-nums">
                {selectedStats.buys.length} Auction Buys · {selectedFranchise.retainedCount} Retained
                Core
              </span>
            </div>
          </article>
        </section>

        {/* Section 2: All 10 IPL Franchises Purse & Squad Ledger */}
        <section className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dark-outline-variant">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[22px] leading-7 font-semibold text-dark-on-surface">
                All 10 Franchises — Purse &amp; Squad Comparison
              </h2>
              <p className="font-body text-[12px] text-dark-on-surface-variant">
                Click any franchise row to inspect its full retained core, new auction signings, and
                role balance below.
              </p>
            </div>
            <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
              CAP: ₹130.00 Cr / TEAM
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-outline-variant text-dark-on-surface-variant font-label text-[12px]">
                  <th className="py-2 px-2">Franchise</th>
                  <th className="py-2 px-2">Purse Spent</th>
                  <th className="py-2 px-2">Purse Left</th>
                  <th className="py-2 px-2">Squad</th>
                  <th className="py-2 px-2">Overseas</th>
                  <th className="py-2 px-2">Auction Buys</th>
                  <th className="py-2 px-2">Role Split (BAT · AR · WK · BWL)</th>
                  <th className="py-2 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-outline-variant/60">
                {franchises.map((f) => {
                  const st = getFranchiseStats(f);
                  const tc = getTeamColor(f.code);
                  const isSelected = f.code === summarySelectedCode;
                  return (
                    <tr
                      key={f.code}
                      onClick={() => setSummarySelectedCode(f.code as TeamCode)}
                      className={`cursor-pointer transition-colors duration-100 ${
                        isSelected
                          ? 'bg-dark-surface-container-low'
                          : 'hover:bg-dark-surface-container-low/60'
                      }`}
                    >
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${tc.bg} ${tc.text}`}
                          >
                            {f.code}
                          </span>
                          <span className="font-body text-[14px] text-dark-on-surface whitespace-nowrap">
                            {f.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-on-surface tabular-nums whitespace-nowrap">
                        {formatCrAlways(st.totalSpent)}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-primary tabular-nums whitespace-nowrap">
                        {formatCrAlways(st.purseLeft)}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-on-surface tabular-nums whitespace-nowrap">
                        {st.squadCount} / 25
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-secondary tabular-nums whitespace-nowrap">
                        {st.overseasCount} / 8
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-on-surface tabular-nums whitespace-nowrap">
                        {st.buys.length}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[12px] text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                        {st.roles.Batter} · {st.roles['All-Rounder']} · {st.roles.Wicketkeeper} ·{' '}
                        {st.roles.Bowler}
                      </td>
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSummarySelectedCode(f.code as TeamCode);
                          }}
                          className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold ${
                            isSelected
                              ? 'bg-dark-primary text-dark-on-primary'
                              : 'bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant hover:border-dark-primary'
                          }`}
                        >
                          {isSelected ? 'Inspecting' : 'View Squad'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Selected Franchise Squad Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 Columns */}
          <aside className="lg:col-span-4 bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-dark-outline-variant">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded font-headline text-[15px] font-bold ${selectedColor.bg} ${selectedColor.text}`}
                >
                  {selectedFranchise.code}
                </span>
                <h2 className="font-headline text-[18px] font-semibold text-dark-on-surface">
                  {selectedFranchise.name}
                </h2>
              </div>
            </div>

            {/* Purse Meter */}
            <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-[12px] text-dark-on-surface-variant">
                  Salary Cap Utilization
                </span>
                <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                  {capPct}%
                </span>
              </div>
              <div className="w-full h-2 bg-dark-surface-container rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${selectedColor.bg}`}
                  style={{ width: `${capPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                <span>Spent: {formatCrAlways(selectedStats.totalSpent)}</span>
                <span>Left: {formatCrAlways(selectedStats.purseLeft)}</span>
              </div>
            </div>

            {/* Role Distribution */}
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-[15px] font-semibold text-dark-on-surface">
                Squad Role Balance
              </h3>
              <div className="flex flex-col gap-2">
                {(
                  [
                    ['Batter', 'Batters'],
                    ['All-Rounder', 'All-Rounders'],
                    ['Wicketkeeper', 'Wicketkeepers'],
                    ['Bowler', 'Bowlers'],
                  ] as const
                ).map(([key, label]) => {
                  const count = selectedStats.roles[key] || 0;
                  const widthPct = Math.max(6, Math.round((count / totalCore) * 100));
                  return (
                    <div key={key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-body text-dark-on-surface-variant">{label}</span>
                        <span className="font-mono text-dark-on-surface tabular-nums">{count}</span>
                      </div>
                      <div className="w-full h-1.5 bg-dark-surface-container rounded-full overflow-hidden">
                        <div
                          className="h-full bg-dark-primary rounded-full"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Overseas & Domestic Split */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-dark-outline-variant">
              <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                <span className="font-label text-[12px] text-dark-on-surface-variant">
                  Indian Players
                </span>
                <span className="font-mono text-[22px] font-bold text-dark-on-surface tabular-nums">
                  {Math.max(0, selectedStats.squadCount - selectedStats.overseasCount)}
                </span>
              </div>
              <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                <span className="font-label text-[12px] text-dark-on-surface-variant">
                  Overseas (Max 8)
                </span>
                <span className="font-mono text-[22px] font-bold text-dark-secondary tabular-nums">
                  {selectedStats.overseasCount} / 8
                </span>
              </div>
            </div>

            {/* Retained Star Core */}
            <div className="flex flex-col gap-2 pt-2 border-t border-dark-outline-variant">
              <span className="font-label text-[12px] text-dark-on-surface-variant">
                Retained Marquee Core
              </span>
              <div className="flex flex-col gap-1.5">
                {selectedFranchise.retained.map((r) => (
                  <div
                    key={r.name}
                    className="flex items-center justify-between gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded px-2 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded overflow-hidden border border-dark-outline-variant bg-dark-surface-container shrink-0">
                        <PlayerAvatar
                          name={r.name}
                          src={r.img}
                          initialsClassName="text-[10px]"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-body text-[12px] font-medium text-dark-on-surface truncate">
                          {r.name}
                        </span>
                        <span className="font-body text-[10px] text-dark-on-surface-variant">
                          {r.role}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] font-bold text-dark-primary tabular-nums shrink-0">
                      {formatCrAlways(r.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Right 8 Columns: Full Squad Roster Grid */}
          <div className="lg:col-span-8 bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-dark-outline-variant">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[22px] leading-7 font-semibold text-dark-on-surface">
                  {selectedFranchise.code} Squad Roster ({selectedStats.combined.length} Key
                  Players)
                </h2>
                <p className="font-body text-[12px] text-dark-on-surface-variant">
                  {selectedFranchise.name} · {selectedStats.buys.length} Auction Signings &amp;{' '}
                  {selectedFranchise.retained.length} Retained Marquee Stars (
                  {selectedFranchise.retainedCount} total retained in squad)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1" role="group" aria-label="Filter by acquisition type">
                  {(
                    [
                      ['All', 'All'],
                      ['Auction', 'Auction Buys'],
                      ['Retained', 'Retained Core'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAcqFilter(val)}
                      className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap ${
                        acqFilter === val
                          ? 'bg-dark-secondary-container text-dark-on-secondary-container'
                          : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1" role="group" aria-label="Filter squad by role">
                  {(
                    [
                      ['All', 'All Roles'],
                      ['Batter', 'Batters'],
                      ['All-Rounder', 'All-Rounders'],
                      ['Wicketkeeper', 'WKs'],
                      ['Bowler', 'Bowlers'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRoleFilter(val)}
                      className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap ${
                        roleFilter === val
                          ? 'bg-dark-primary text-dark-on-primary'
                          : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
              {filteredRoster.length === 0 ? (
                <p className="col-span-full font-body text-[13px] text-dark-on-surface-variant py-4">
                  No players match the selected acquisition or role filter.
                </p>
              ) : (
                filteredRoster.map((p) => (
                  <article
                    key={`${p.acq}-${p.name}`}
                    className="bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-4 flex flex-col justify-between gap-2.5 h-full"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-1">
                        {p.acq === 'Auction' ? (
                          <span
                            className={`px-1.5 py-0.5 ${selectedColor.bg} ${selectedColor.text} rounded font-label text-[11px] font-semibold`}
                          >
                            AUCTION BUY
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant rounded font-label text-[11px] font-semibold">
                            RETAINED
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
                          {p.country === 'India' ? 'IND' : 'OS'}
                        </span>
                      </div>

                      <div className="aspect-square w-full overflow-hidden rounded border border-dark-outline-variant bg-dark-surface-container">
                        <PlayerAvatar
                          name={p.name}
                          src={p.img}
                          country={p.country}
                          initialsClassName="text-2xl"
                        />
                      </div>

                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-headline text-[15px] font-semibold text-dark-on-surface">
                          {p.name}
                        </h3>
                        <p className="font-body text-[12px] text-dark-on-surface-variant">
                          {p.country} · {p.role}
                        </p>
                      </div>
                    </div>

                    <footer className="pt-2 border-t border-dark-outline-variant flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-dark-on-surface-variant">
                        {p.set}
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                        {formatCrAlways(p.price)}
                      </span>
                    </footer>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Section 4: Top Auction Signings Ledger */}
        <section className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dark-outline-variant">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[22px] leading-7 font-semibold text-dark-on-surface">
                Top Auction Signings — TATA IPL 2027
              </h2>
              <p className="font-body text-[12px] text-dark-on-surface-variant">
                Highest hammer prices across all 39 auction sets in Goa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScreen('auction')}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-dark-primary text-dark-on-primary rounded font-label text-[12px] font-semibold hover:opacity-90 transition-opacity duration-100 whitespace-nowrap"
            >
              <Gavel className="w-4 h-4" aria-hidden="true" />
              <span>Return to Live Auction</span>
            </button>
          </div>

          {top8Signings.length === 0 ? (
            <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-6 flex flex-wrap items-center justify-between gap-4">
              <p className="font-body text-[13px] text-dark-on-surface-variant">
                No players have been hammered sold in the current session yet. Bid in the Live
                Auction Room or click &ldquo;Simulate Completed Auction&rdquo; above to preview full
                signings.
              </p>
              <button
                type="button"
                onClick={() => openLotModal('stokes')}
                className="px-3.5 py-1.5 bg-dark-surface-container border border-dark-primary text-dark-primary rounded font-label text-[12px] font-semibold hover:bg-dark-primary/10 whitespace-nowrap"
              >
                Inspect Sample Lot History
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              {top8Signings.map((p, idx) => {
                const tc = getTeamColor(p.soldTo || 'CSK');
                return (
                  <article
                    key={p.id}
                    onClick={() => openLotModal(p.id)}
                    className="cursor-pointer bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary rounded-md p-4 flex flex-col justify-between gap-3 h-full transition-colors duration-100"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                        #{idx + 1} · {p.set}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${tc.bg} ${tc.text}`}
                      >
                        {p.soldTo}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-14 h-14 rounded overflow-hidden border border-dark-outline-variant shrink-0">
                        <PlayerAvatar
                          name={p.name}
                          src={p.img}
                          initialsClassName="text-base"
                        />
                      </div>
                      <div className="flex flex-col">
                        <h3 className="font-headline text-[15px] font-semibold text-dark-on-surface">
                          {p.name}
                        </h3>
                        <span className="font-body text-[12px] text-dark-on-surface-variant">
                          {p.country} · {p.role}
                        </span>
                      </div>
                    </div>

                    <footer className="pt-2 border-t border-dark-outline-variant flex items-center justify-between">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Hammer Price
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                        {formatCr(p.soldPrice)}
                      </span>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
