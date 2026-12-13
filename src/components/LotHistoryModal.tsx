import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Gavel, X } from 'lucide-react';
import { FEATURED_LOT_HISTORIES } from '../data/auctionData';
import { useAuction } from '../context/AuctionContext';
import type { FeaturedLotHistory, TeamCode } from '../types/auction';
import { formatCrAlways, getTeamColor } from '../utils/format';
import { PlayerAvatar } from './PlayerAvatar';

export function LotHistoryModal() {
  const {
    lotModalOpen,
    lotModalTargetId,
    closeLotModal,
    players,
    franchises,
    setScreen,
  } = useAuction();

  const [selectedKey, setSelectedKey] = useState<string | number>(lotModalTargetId);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    setSelectedKey(lotModalTargetId);
  }, [lotModalTargetId]);

  // Close on Escape
  useEffect(() => {
    if (!lotModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLotModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeLotModal, lotModalOpen]);

  // Build available switcher items: 6 featured lots + any live hammered players not already in featured
  const lotsList = useMemo(() => {
    const items: FeaturedLotHistory[] = FEATURED_LOT_HISTORIES.map((featured) => {
      const livePlayer = players.find((p) => p.id === featured.playerId);
      if (livePlayer && livePlayer.status === 'sold' && livePlayer.bids.length > 0 && livePlayer.soldTo) {
        const upliftPct = Math.round(
          ((livePlayer.soldPrice - livePlayer.basePrice) / livePlayer.basePrice) * 100
        );
        const teamsMap = new Map<TeamCode, number>();
        livePlayer.bids.forEach((b) => {
          const cur = teamsMap.get(b.team) || 0;
          if (b.amount > cur) teamsMap.set(b.team, b.amount);
        });
        const sortedTeams = [...teamsMap.entries()].sort((a, b) => b[1] - a[1]);
        const runnerUp = sortedTeams[1];

        return {
          ...featured,
          winner: livePlayer.soldTo,
          hammerPrice: formatCrAlways(livePlayer.soldPrice),
          basePrice: formatCrAlways(livePlayer.basePrice),
          uplift: `+${upliftPct}% vs Base`,
          contested: sortedTeams.map(([team, max], i) => ({
            team,
            role: i === 0 ? 'Winning Bid' : i === 1 ? 'Runner-Up' : 'Early Bidder',
            maxBid: formatCrAlways(max),
            impact:
              i === 0
                ? `Purse left: ${formatCrAlways(
                    franchises.find((f) => f.code === team)?.purse ?? 0
                  )}`
                : `Withdrew above ${formatCrAlways(max)}`,
          })),
          winningMargin: runnerUp
            ? `Winning margin over ${
                franchises.find((f) => f.code === runnerUp[0])?.name || runnerUp[0]
              } (${formatCrAlways(runnerUp[1])})`
            : 'Opening paddle win',
          bids: [...livePlayer.bids]
            .reverse()
            .map((b, idx) => ({
              num: idx + 1,
              team: b.team,
              amount: formatCrAlways(b.amount),
              step: b.step,
              clock: b.clock,
              call: b.call,
            })),
        };
      }
      return featured;
    });

    // Also include any other live-sold players with recorded bids
    players
      .filter(
        (p) =>
          p.status === 'sold' &&
          p.soldTo &&
          p.bids.length > 0 &&
          !FEATURED_LOT_HISTORIES.some((f) => f.playerId === p.id)
      )
      .forEach((livePlayer) => {
        const upliftPct = Math.round(
          ((livePlayer.soldPrice - livePlayer.basePrice) / livePlayer.basePrice) * 100
        );
        const teamsMap = new Map<TeamCode, number>();
        livePlayer.bids.forEach((b) => {
          const cur = teamsMap.get(b.team) || 0;
          if (b.amount > cur) teamsMap.set(b.team, b.amount);
        });
        const sortedTeams = [...teamsMap.entries()].sort((a, b) => b[1] - a[1]);
        const runnerUp = sortedTeams[1];
        items.unshift({
          id: String(livePlayer.id),
          playerId: livePlayer.id,
          name: livePlayer.name,
          photo: livePlayer.img,
          setTag: `${livePlayer.set} · LOT #${String(livePlayer.id).padStart(3, '0')}`,
          origin: livePlayer.overseas ? 'OVERSEAS' : 'INDIAN',
          meta: `${livePlayer.country} · ${livePlayer.role} · ${livePlayer.style}`,
          winner: livePlayer.soldTo,
          hammerPrice: formatCrAlways(livePlayer.soldPrice),
          basePrice: formatCrAlways(livePlayer.basePrice),
          uplift: `+${upliftPct}% vs Base`,
          iplCaps: `${livePlayer.cappedStatus} Player`,
          matches: String(livePlayer.matches),
          primaryLabel: livePlayer.stat3Label.toUpperCase(),
          primaryValue: livePlayer.stat3Val,
          rateLabel: livePlayer.stat4Label.toUpperCase(),
          rateValue: livePlayer.stat4Val,
          prevTeam: 'IPL 2027 Pool',
          scoutingNote: `Live session acquisition from ${livePlayer.set} (${livePlayer.cappedStatus}).`,
          tags: [livePlayer.role, livePlayer.country, livePlayer.cappedStatus],
          contested: sortedTeams.map(([team, max], i) => ({
            team,
            role: i === 0 ? 'Winning Bid' : i === 1 ? 'Runner-Up' : 'Bidder',
            maxBid: formatCrAlways(max),
            impact:
              i === 0
                ? `Purse left: ${formatCrAlways(
                    franchises.find((f) => f.code === team)?.purse ?? 0
                  )}`
                : `Exited at ${formatCrAlways(max)}`,
          })),
          winningMargin: runnerUp
            ? `Winning margin over ${
                franchises.find((f) => f.code === runnerUp[0])?.name || runnerUp[0]
              } (${formatCrAlways(runnerUp[1])})`
            : 'Opening paddle win',
          duration: 'Live Session',
          lotFooter: `Lot #${String(livePlayer.id).padStart(
            3,
            '0'
          )} · Verified by TATA IPL 2027 Auctioneer Desk (Goa)`,
          bids: [...livePlayer.bids]
            .reverse()
            .map((b, idx) => ({
              num: idx + 1,
              team: b.team,
              amount: formatCrAlways(b.amount),
              step: b.step,
              clock: b.clock,
              call: b.call,
            })),
        });
      });

    return items;
  }, [franchises, players]);

  if (!lotModalOpen) return null;

  const activeLot =
    lotsList.find(
      (l) => l.id === selectedKey || String(l.playerId) === String(selectedKey)
    ) || lotsList[0];

  const winnerCode = activeLot.winner || 'CSK';
  const teamColor = getTeamColor(winnerCode);
  const orderedBids =
    sortOrder === 'desc' ? [...activeLot.bids].reverse() : [...activeLot.bids];
  const maxBidNum = activeLot.bids.length;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-dark-surface-container-lowest/90 backdrop-blur-xs px-4 sm:px-6 py-8 flex items-center justify-center"
      onClick={closeLotModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-player-name"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[980px] bg-dark-surface-container-low border border-dark-outline-variant rounded-md overflow-hidden flex flex-col my-auto"
      >
        {/* Dynamic Franchise Accent Bar */}
        <div className={`h-1.5 w-full transition-colors duration-100 ${teamColor.bg}`} />

        {/* Top Player Switcher & Modal Close Bar */}
        <div className="bg-dark-surface-container-lowest border-b border-dark-outline-variant px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Featured auction lots">
            <span className="font-label text-[11px] font-semibold tracking-wide text-dark-on-surface-variant mr-1">
              INSPECT LOT:
            </span>
            {lotsList.map((l) => {
              const isActive = l.id === activeLot.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedKey(l.id)}
                  className={`px-2.5 py-1 rounded border font-label text-[11px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                    isActive
                      ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
                  }`}
                >
                  {l.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={closeLotModal}
            aria-label="Close player detail modal"
            className="inline-flex items-center justify-center w-9 h-9 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant hover:bg-dark-surface-container-high transition-colors duration-100 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Player Identity & Hammer Outcome Header */}
        <header className="p-6 bg-dark-surface-container border-b border-dark-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-28 h-28 rounded border border-dark-outline-variant bg-dark-surface-container-lowest overflow-hidden shrink-0">
              <PlayerAvatar
                name={activeLot.name}
                src={activeLot.photo}
                initialsClassName="text-3xl"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12px] text-dark-primary bg-dark-primary-container/50 border border-dark-primary/40 px-2 py-0.5 rounded tabular-nums">
                  {activeLot.setTag}
                </span>
                <span className="font-label text-[11px] font-semibold text-dark-secondary bg-dark-secondary-container/40 border border-dark-secondary/40 px-2 py-0.5 rounded">
                  {activeLot.origin}
                </span>
                <span
                  role="status"
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-success text-on-success rounded font-label text-[12px] font-semibold"
                >
                  <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>SOLD TO {winnerCode}</span>
                </span>
              </div>

              <h1
                id="modal-player-name"
                className="font-headline text-[28px] leading-8 font-bold text-dark-on-surface text-balance"
              >
                {activeLot.name}
              </h1>

              <p className="font-body text-[14px] text-dark-on-surface-variant">
                {activeLot.meta}
              </p>
            </div>
          </div>

          {/* Final Hammer Price Callout */}
          <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md px-4 py-4 flex flex-col items-start md:items-end gap-1 shrink-0">
            <span className="font-label text-[11px] font-semibold tracking-wider text-dark-on-surface-variant">
              FINAL HAMMER PRICE
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[24px] leading-7 font-bold text-dark-primary tabular-nums">
                {activeLot.hammerPrice}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-headline text-[13px] font-bold ${teamColor.bg} ${teamColor.text}`}
              >
                {winnerCode}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[12px] tabular-nums">
              <span className="text-dark-on-surface-variant">Base {activeLot.basePrice}</span>
              <span className="text-dark-outline-variant">·</span>
              <span className="text-dark-secondary">{activeLot.uplift}</span>
            </div>
          </div>
        </header>

        {/* Modal Two-Column Body */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 5 Columns: Career Profile & Contested Franchises */}
          <section aria-label="Player career profile" className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[18px] font-semibold text-dark-on-surface">
                  Career T20 Profile
                </h2>
                <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                  {activeLot.iplCaps}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                    T20 MATCHES
                  </span>
                  <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                    {activeLot.matches}
                  </span>
                </div>
                <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                    {activeLot.primaryLabel}
                  </span>
                  <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                    {activeLot.primaryValue}
                  </span>
                </div>
                <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                    {activeLot.rateLabel}
                  </span>
                  <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                    {activeLot.rateValue}
                  </span>
                </div>
                <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                    PREVIOUS IPL TEAM
                  </span>
                  <span className="font-mono text-[14px] font-bold text-dark-on-surface">
                    {activeLot.prevTeam}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-dark-outline-variant flex flex-col gap-1.5">
                <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                  SCOUTING SUMMARY
                </span>
                <p className="font-body text-[12px] leading-4 text-dark-on-surface">
                  {activeLot.scoutingNote}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {activeLot.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 bg-dark-surface-container border border-dark-outline-variant rounded font-label text-[11px] text-dark-on-surface-variant"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[18px] font-semibold text-dark-on-surface">
                  Contested Franchises
                </h2>
                <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                  {activeLot.contested.length} Teams
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {activeLot.contested.map((c) => {
                  const ct = getTeamColor(c.team);
                  const franchiseName =
                    franchises.find((f) => f.code === c.team)?.name || c.team;
                  return (
                    <div
                      key={c.team}
                      className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-headline text-[11px] font-bold ${ct.bg} ${ct.text}`}
                        >
                          {c.team}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-title text-[12px] font-semibold text-dark-on-surface">
                            {franchiseName}
                          </span>
                          <span className="font-body text-[11px] text-dark-on-surface-variant">
                            {c.role} · {c.impact}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums whitespace-nowrap shrink-0">
                        {c.maxBid}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right 7 Columns: Bidding History Ledger */}
          <section
            aria-label="Bidding history ledger"
            className="lg:col-span-7 bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-[18px] font-semibold text-dark-on-surface">
                  Bidding History Ledger
                </h2>
                <p className="font-body text-[12px] text-dark-on-surface-variant">
                  {activeLot.bids.length} paddles raised · Opening bid {activeLot.basePrice} to{' '}
                  {activeLot.hammerPrice} hammer
                </p>
              </div>

              <div className="flex items-center gap-1 bg-dark-surface-container p-1 rounded border border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setSortOrder('desc')}
                  className={`px-2.5 py-1 rounded font-label text-[11px] font-semibold transition-colors duration-100 ${
                    sortOrder === 'desc'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Latest First
                </button>
                <button
                  type="button"
                  onClick={() => setSortOrder('asc')}
                  className={`px-2.5 py-1 rounded font-label text-[11px] font-semibold transition-colors duration-100 ${
                    sortOrder === 'asc'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Opening First
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-dark-outline-variant rounded">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-dark-surface-container border-b border-dark-outline-variant">
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant">
                      BID
                    </th>
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant">
                      FRANCHISE
                    </th>
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant text-right">
                      AMOUNT
                    </th>
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant text-right">
                      STEP
                    </th>
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant text-right">
                      CLOCK
                    </th>
                    <th className="px-2.5 py-2 font-label text-[11px] font-semibold text-dark-on-surface-variant">
                      CALL
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-outline-variant">
                  {orderedBids.map((b) => {
                    const bt = getTeamColor(b.team);
                    const isWinning = b.num === maxBidNum;
                    const teamName = franchises.find((f) => f.code === b.team)?.name || b.team;
                    return (
                      <tr
                        key={`${b.num}-${b.team}`}
                        className={
                          isWinning
                            ? 'bg-dark-primary-container/30'
                            : 'bg-dark-surface-container-lowest'
                        }
                      >
                        <td className="px-2.5 py-2 font-mono text-[12px] text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                          #{String(b.num).padStart(2, '0')}
                        </td>
                        <td className="px-2.5 py-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-headline text-[11px] font-bold ${bt.bg} ${bt.text}`}
                            >
                              {b.team}
                            </span>
                            <span className="font-body text-[12px] text-dark-on-surface hidden sm:inline">
                              {teamName}
                            </span>
                          </div>
                        </td>
                        <td className="px-2.5 py-2 font-mono text-[14px] font-bold text-dark-primary text-right tabular-nums whitespace-nowrap">
                          {b.amount}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-[12px] text-dark-secondary text-right tabular-nums whitespace-nowrap">
                          {b.step}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-[12px] text-dark-on-surface-variant text-right tabular-nums whitespace-nowrap">
                          {b.clock}
                        </td>
                        <td className="px-2.5 py-2">
                          {isWinning ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-success text-on-success rounded font-label text-[11px] font-semibold whitespace-nowrap">
                              {b.call}
                            </span>
                          ) : (
                            <span className="font-body text-[12px] text-dark-on-surface-variant whitespace-nowrap">
                              {b.call}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-dark-primary shrink-0" aria-hidden="true" />
                <span className="font-body text-[12px] text-dark-on-surface">
                  {activeLot.winningMargin}
                </span>
              </div>
              <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                {activeLot.duration}
              </span>
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <footer className="bg-dark-surface-container-lowest border-t border-dark-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-[12px] text-dark-on-surface-variant">
            {activeLot.lotFooter}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                closeLotModal();
                setScreen('summary');
              }}
              className="inline-flex items-center justify-center px-4 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant font-label text-[13px] font-semibold hover:bg-dark-surface-container-high transition-colors duration-100 whitespace-nowrap"
            >
              View Squad Breakdown
            </button>
            <button
              type="button"
              onClick={() => {
                closeLotModal();
                setScreen('auction');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-dark-primary text-dark-on-primary rounded border border-dark-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity duration-100 whitespace-nowrap"
            >
              <Gavel className="w-4 h-4" aria-hidden="true" />
              <span>Back to Live Auction</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
