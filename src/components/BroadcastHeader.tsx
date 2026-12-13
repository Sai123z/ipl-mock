import { BarChart3, Gavel } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import type { TeamCode } from '../types/auction';
import { formatCr, getTeamColor } from '../utils/format';

interface BroadcastHeaderProps {
  variant: 'auction' | 'summary';
}

export function BroadcastHeader({ variant }: BroadcastHeaderProps) {
  const {
    screen,
    setScreen,
    franchises,
    userFranchiseCode,
    setUserFranchiseCode,
    summarySelectedCode,
    setSummarySelectedCode,
    auctionMode,
    setAuctionMode,
    openLotModal,
  } = useAuction();

  const activeCode = variant === 'auction' ? userFranchiseCode : summarySelectedCode;
  const activeFranchise =
    franchises.find((f) => f.code === activeCode) || franchises[0];
  const tc = getTeamColor(activeFranchise.code);

  const handleSelectChange = (code: TeamCode) => {
    if (variant === 'auction') {
      setUserFranchiseCode(code);
    } else {
      setSummarySelectedCode(code);
    }
  };

  return (
    <header className="bg-dark-surface-container-lowest border-b border-dark-outline-variant sticky top-0 z-30">
      <div
        className={`h-1.5 w-full transition-colors duration-100 ease-out ${tc.bg}`}
      />
      <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Event Meta */}
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded bg-dark-primary text-dark-on-primary flex items-center justify-center shrink-0">
            {variant === 'auction' ? (
              <Gavel className="w-5 h-5" aria-hidden="true" />
            ) : (
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-[18px] leading-6 font-semibold text-dark-on-surface whitespace-nowrap">
                TATA IPL 2027 AUCTION
              </h1>
              <span
                role="status"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-dark-primary/10 text-dark-primary border border-dark-primary rounded font-label text-[12px] font-semibold whitespace-nowrap"
              >
                <span className="w-2 h-2 rounded-full bg-dark-primary" />
                <span>{variant === 'auction' ? 'LIVE · GOA' : 'SUMMARY · GOA'}</span>
              </span>
            </div>
            <p className="font-body text-[12px] leading-4 text-dark-on-surface-variant">
              {variant === 'auction'
                ? '282 Shortlisted Players · 66 Available Slots · ₹130 Cr Franchise Cap'
                : 'Post-Auction Purse Ledger · 10-Franchise Squad Breakdown · ₹130 Cr Cap'}
            </p>
          </div>
        </div>

        {/* Navigation, Mode & Active Franchise Readout */}
        <div className="flex flex-wrap items-center gap-3">
          <nav
            aria-label="Auction views"
            className="flex items-center bg-dark-surface-container p-1 rounded border border-dark-outline-variant gap-1"
          >
            <button
              type="button"
              onClick={() => setScreen('lobby')}
              className="px-2.5 py-1 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100"
            >
              Choose Team
            </button>
            <button
              type="button"
              onClick={() => setScreen('auction')}
              aria-current={screen === 'auction' ? 'page' : undefined}
              className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                screen === 'auction'
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Live Auction Room
            </button>
            <button
              type="button"
              onClick={() => setScreen('summary')}
              aria-current={screen === 'summary' ? 'page' : undefined}
              className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                screen === 'summary'
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Auction Summary &amp; Squads
            </button>
            <button
              type="button"
              onClick={() => openLotModal()}
              className="px-2.5 py-1 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100"
            >
              Lot History
            </button>
          </nav>

          {variant === 'auction' && (
            <div
              className="flex items-center bg-dark-surface-container p-1 rounded border border-dark-outline-variant gap-1"
              role="group"
              aria-label="Auction opponent mode"
            >
              <button
                type="button"
                aria-pressed={auctionMode === 'ai'}
                onClick={() => setAuctionMode('ai')}
                className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                  auctionMode === 'ai'
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                AI Bots
              </button>
              <button
                type="button"
                aria-pressed={auctionMode === 'multiplayer'}
                onClick={() => setAuctionMode('multiplayer')}
                className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                  auctionMode === 'multiplayer'
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Multiplayer
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded px-3 py-1">
            <span
              className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${tc.bg} ${tc.text}`}
            >
              {activeFranchise.code}
            </span>
            <label
              htmlFor="header-franchise-select"
              className="font-label text-[12px] font-semibold text-dark-on-surface-variant whitespace-nowrap"
            >
              {variant === 'summary'
                ? 'Inspecting:'
                : auctionMode === 'ai'
                ? 'Managing:'
                : 'Active Paddle:'}
            </label>
            <select
              id="header-franchise-select"
              value={activeFranchise.code}
              onChange={(e) => handleSelectChange(e.target.value as TeamCode)}
              className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded font-headline text-[14px] font-semibold text-dark-on-surface py-1 px-2 focus:border-dark-primary focus:outline-none"
            >
              {franchises.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.code} — {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 bg-dark-surface-container-low border border-dark-outline-variant rounded px-3 py-1">
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant whitespace-nowrap">
                {variant === 'auction' ? 'My Purse Left' : 'Purse Left'}
              </span>
              <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums whitespace-nowrap">
                {formatCr(activeFranchise.purse)}
              </span>
            </div>
            <div className="w-px h-7 bg-dark-outline-variant" />
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant whitespace-nowrap">
                {variant === 'auction' ? 'Squad Slots' : 'Squad Size'}
              </span>
              <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums whitespace-nowrap">
                {activeFranchise.players} / {activeFranchise.maxSquad}
              </span>
            </div>
            <div className="w-px h-7 bg-dark-outline-variant" />
            <div className="flex flex-col">
              <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant whitespace-nowrap">
                Overseas
              </span>
              <span className="font-mono text-[14px] font-bold text-dark-secondary tabular-nums whitespace-nowrap">
                {activeFranchise.overseas} / {activeFranchise.maxOS}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
