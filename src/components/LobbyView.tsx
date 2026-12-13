import { Gavel, Volume2, VolumeX } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import type { VoiceLanguage } from '../types/auction';
import { getTeamColor } from '../utils/format';
import { PlayerAvatar } from './PlayerAvatar';

const VOICE_LANG_OPTIONS: Array<{ value: VoiceLanguage; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'bilingual', label: 'EN + HI' },
];

export function LobbyView() {
  const {
    franchises,
    userFranchiseCode,
    setUserFranchiseCode,
    auctionMode,
    setAuctionMode,
    voiceEnabled,
    toggleVoice,
    voiceLang,
    previewMallikaVoice,
    isMallikaSpeaking,
    ttsError,
    setScreen,
    setSummarySelectedCode,
  } = useAuction();

  const selectedFranchise =
    franchises.find((f) => f.code === userFranchiseCode) || franchises[5];
  const selectedColor = getTeamColor(selectedFranchise.code);

  const handleEnterAuction = () => {
    setScreen('auction');
  };

  const handleViewRetained = () => {
    setSummarySelectedCode(selectedFranchise.code);
    setScreen('summary');
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      {/* Top Accent Bar */}
      <div
        className={`h-1.5 w-full transition-colors duration-100 ease-out ${selectedColor.bg}`}
      />

      <main className="max-w-[1360px] w-full mx-auto px-6 py-8 flex-1 flex flex-col gap-6">
        {/* Lobby Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-dark-outline-variant">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded bg-dark-primary text-dark-on-primary flex items-center justify-center shrink-0">
              <Gavel className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-dark-primary/10 text-dark-primary border border-dark-primary rounded font-label text-[11px] font-semibold tracking-wide"
                >
                  <span className="w-2 h-2 rounded-full bg-dark-primary" />
                  <span>LIVE WAR ROOM · GRAND HYATT, GOA</span>
                </span>
                <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                  282 PLAYERS · 39 SETS · ₹130 Cr CAP · RTM ACTIVE
                </span>
              </div>
              <h1 className="font-headline text-[32px] leading-9 md:text-[44px] md:leading-[48px] font-bold tracking-tight text-dark-on-surface text-balance">
                Choose Your IPL Franchise
              </h1>
              <p className="font-body text-[14px] leading-5 text-dark-on-surface-variant max-w-prose">
                Step into the official TATA IPL 2027 auction table. Inspect each franchise&apos;s
                remaining purse, overseas slots, RTM cards, and retained core before Mallika Sagar
                drops the opening gavel.
              </p>
            </div>
          </div>

          {/* Auction Setup Controls */}
          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center bg-dark-surface-container p-1 rounded border border-dark-outline-variant gap-1"
                role="group"
                aria-label="Select opponent mode"
              >
                <button
                  type="button"
                  aria-pressed={auctionMode === 'ai'}
                  onClick={() => setAuctionMode('ai')}
                  className={`px-4 py-1.5 rounded font-label text-[13px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                    auctionMode === 'ai'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  AI Bots (9 Bots)
                </button>
                <button
                  type="button"
                  aria-pressed={auctionMode === 'multiplayer'}
                  onClick={() => setAuctionMode('multiplayer')}
                  className={`px-4 py-1.5 rounded font-label text-[13px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                    auctionMode === 'multiplayer'
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Multiplayer
                </button>
              </div>

              <button
                type="button"
                aria-pressed={voiceEnabled}
                onClick={toggleVoice}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 bg-dark-surface-container rounded border font-label text-[13px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                  voiceEnabled
                    ? 'text-dark-primary border-dark-primary hover:bg-dark-primary/10'
                    : 'text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  Mallika Sagar: {voiceEnabled ? (isMallikaSpeaking ? 'SPEAKING' : 'ON') : 'OFF'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center bg-dark-surface-container p-1 rounded border border-dark-outline-variant gap-1"
                role="group"
                aria-label="Mallika Sagar voice language"
              >
                {VOICE_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={voiceLang === opt.value}
                    onClick={() => previewMallikaVoice(opt.value)}
                    className={`px-3 py-1 rounded font-label text-[12px] font-semibold whitespace-nowrap transition-colors duration-100 ${
                      voiceLang === opt.value
                        ? 'bg-dark-secondary text-dark-on-secondary'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {ttsError && (
                <span className="font-body text-[11px] text-dark-error max-w-xs truncate" title={ttsError}>
                  {ttsError}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* 10-Franchise Interactive Selection Grid */}
        <section aria-label="All 10 IPL Franchises">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
            {franchises.map((f) => {
              const isSelected = f.code === userFranchiseCode;
              const tc = getTeamColor(f.code);
              const slotsLeft = f.maxSquad - f.players;

              return (
                <button
                  key={f.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setUserFranchiseCode(f.code)}
                  className={`text-left border rounded-md overflow-hidden flex flex-col justify-between h-full transition-colors duration-100 ${
                    isSelected
                      ? 'border-dark-primary bg-dark-surface-container'
                      : 'border-dark-outline-variant bg-dark-surface-container-lowest hover:border-dark-primary/60 hover:bg-dark-surface-container-low'
                  }`}
                >
                  <div className={`h-1.5 w-full ${tc.bg}`} />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${tc.bg} ${tc.text}`}
                          >
                            {f.code}
                          </span>
                          <span
                            className={`font-mono text-[12px] tabular-nums ${
                              f.titles > 0
                                ? 'text-dark-secondary'
                                : 'text-dark-on-surface-variant'
                            }`}
                          >
                            {f.titles}★
                          </span>
                        </div>
                        {isSelected ? (
                          <span className="px-1.5 py-0.5 bg-dark-primary text-dark-on-primary rounded font-label text-[10px] font-semibold tracking-wide">
                            SELECTED
                          </span>
                        ) : (
                          <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                            {slotsLeft} slots
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col">
                        <h2 className="font-headline text-[15px] leading-5 font-semibold text-dark-on-surface">
                          {f.name}
                        </h2>
                        <span className="font-body text-[12px] leading-4 text-dark-on-surface-variant">
                          {f.venue} · Capt: {f.captain}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 bg-dark-surface-container-low border border-dark-outline-variant rounded p-2">
                      <div className="flex flex-col">
                        <span className="font-label text-[10px] font-semibold tracking-wider text-dark-on-surface-variant">
                          PURSE
                        </span>
                        <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                          ₹{f.purse.toFixed(2)} Cr
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label text-[10px] font-semibold tracking-wider text-dark-on-surface-variant">
                          SQUAD · RTM
                        </span>
                        <span className="font-mono text-[12px] text-dark-on-surface tabular-nums">
                          {f.players}/{f.maxSquad} · {f.rtm} RTM
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-2 border-t border-dark-outline-variant">
                      <span className="font-label text-[10px] font-semibold tracking-wider text-dark-on-surface-variant">
                        RETAINED CORE ({f.retained.length} STARS)
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {f.retained.map((r) => (
                          <div
                            key={r.name}
                            className="flex items-center gap-1.5 bg-dark-surface-container-low border border-dark-outline-variant rounded p-1 min-w-0"
                          >
                            <div className="w-7 h-7 rounded overflow-hidden border border-dark-outline-variant bg-dark-surface-container shrink-0">
                              <PlayerAvatar
                                name={r.name}
                                src={r.img}
                                initialsClassName="text-[10px]"
                              />
                            </div>
                            <span className="font-body text-[11px] leading-tight text-dark-on-surface truncate">
                              {r.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Team Confirmation & Enter Auction Bar */}
        <footer className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span
              className={`px-4 py-2 rounded font-headline text-[18px] font-bold ${selectedColor.bg} ${selectedColor.text}`}
            >
              {selectedFranchise.code}
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-label text-[11px] font-semibold tracking-wider text-dark-on-surface-variant">
                  SELECTED FRANCHISE
                </span>
                <span className="px-2 py-0.5 bg-dark-surface-container border border-dark-outline-variant rounded font-label text-[11px] font-semibold text-dark-primary">
                  {auctionMode === 'ai' ? 'AI BOTS' : 'MULTIPLAYER'}
                </span>
              </div>
              <h2 className="font-headline text-[22px] leading-7 font-semibold text-dark-on-surface">
                {selectedFranchise.name}
              </h2>
            </div>

            <div className="flex items-center gap-4 bg-dark-surface-container-low border border-dark-outline-variant rounded px-4 py-2">
              <div className="flex flex-col">
                <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                  Starting Purse
                </span>
                <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                  ₹{selectedFranchise.purse.toFixed(2)} Cr
                </span>
              </div>
              <div className="w-px h-8 bg-dark-outline-variant" />
              <div className="flex flex-col">
                <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                  Slots Open
                </span>
                <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                  {selectedFranchise.maxSquad - selectedFranchise.players} Slots (
                  {selectedFranchise.players}/{selectedFranchise.maxSquad})
                </span>
              </div>
              <div className="w-px h-8 bg-dark-outline-variant" />
              <div className="flex flex-col">
                <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">
                  OS Open
                </span>
                <span className="font-mono text-[14px] font-bold text-dark-secondary tabular-nums">
                  {selectedFranchise.maxOS - selectedFranchise.overseas} OS ·{' '}
                  {selectedFranchise.rtm} RTM
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleViewRetained}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant font-label text-[13px] font-semibold hover:bg-dark-surface-container-high transition-colors duration-100 whitespace-nowrap"
            >
              View Retained Squads
            </button>

            <button
              type="button"
              onClick={handleEnterAuction}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-team-rcb text-on-team-rcb rounded border border-team-rcb font-headline text-[15px] font-semibold hover:opacity-90 transition-opacity duration-100 whitespace-nowrap"
            >
              <Gavel className="w-5 h-5" aria-hidden="true" />
              <span>Start Auction as {selectedFranchise.code}</span>
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
