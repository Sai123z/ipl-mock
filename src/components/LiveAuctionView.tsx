import { useEffect, useMemo, useState } from 'react';
import {
  AudioWaveform,
  Gavel,
  Hand,
  Megaphone,
  Pause,
  Play,
  Volume2,
  VolumeOff,
  VolumeX,
} from 'lucide-react';
import { AUCTION_SETS } from '../data/auctionData';
import { useAuction } from '../context/AuctionContext';
import type { AuctionRound, PlayerRole, VoiceLanguage } from '../types/auction';
import { formatCr, getTeamColor } from '../utils/format';
import { BroadcastHeader } from './BroadcastHeader';
import { PlayerAvatar } from './PlayerAvatar';

const VOICE_LANG_TABS: Array<{ value: VoiceLanguage; label: string }> = [
  { value: 'en', label: 'EN' },
  { value: 'hi', label: 'HI' },
  { value: 'bilingual', label: 'EN+HI' },
];

export function LiveAuctionView() {
  const {
    franchises,
    players,
    userFranchiseCode,
    setUserFranchiseCode,
    auctionMode,
    botTeams,
    toggleBotTeam,
    voiceEnabled,
    toggleVoice,
    voiceLang,
    previewMallikaVoice,
    isMallikaSpeaking,
    ttsError,
    sfxEnabled,
    toggleSfx,
    startAuction,
    currentPlayerId,
    currentPlayer,
    currentBid,
    highestBidder,
    bidHistory,
    timerSeconds,
    timerPaused,
    toggleTimerPause,
    lotHammered,
    auctioneerCaption,
    canFranchiseBid,
    placeUserBid,
    placeCustomBid,
    triggerAIBid,
    hammerLot,
    nextPlayer,
    loadPlayerOntoBlock,
    openLotModal,
  } = useAuction();

  const [rightTab, setRightTab] = useState<'purses' | 'squad'>('purses');
  const [roleFilter, setRoleFilter] = useState<'All' | PlayerRole>('All');
  const [setFilter, setSetFilter] = useState<string>('capped1');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customBidInput, setCustomBidInput] = useState<string>('');
  const [customBidError, setCustomBidError] = useState<string | null>(null);

  const uf = franchises.find((f) => f.code === userFranchiseCode) || franchises[0];

  // Keyboard shortcuts: B = bid +25L, N = next player, Space = pause/resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        placeUserBid(0.25);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        nextPlayer();
      } else if (e.code === 'Space') {
        e.preventDefault();
        toggleTimerPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextPlayer, placeUserBid, toggleTimerPause]);

  // Broadcast ticker items
  const tickerItems = useMemo(() => {
    const soldPlayers = players.filter((pl) => pl.status === 'sold').slice(-4).reverse();
    const list: Array<{ name: string; detail: string; live: boolean }> = [
      {
        name: currentPlayer.name,
        detail: highestBidder
          ? `${highestBidder} · ${formatCr(currentBid)}`
          : `Base ${formatCr(currentPlayer.basePrice)}`,
        live: true,
      },
      ...soldPlayers.map((sp) => ({
        name: sp.name,
        detail: `${sp.soldTo} · ${formatCr(sp.soldPrice)}`,
        live: false,
      })),
    ];
    if (list.length < 5) {
      const defaults = [
        { name: 'Matheesha Pathirana', detail: 'KKR · ₹15.00 Cr', live: false },
        { name: 'Trent Boult', detail: 'MI · ₹13.50 Cr', live: false },
        { name: 'Rachin Ravindra', detail: 'KKR · ₹12.00 Cr', live: false },
        { name: 'Wanindu Hasaranga', detail: 'LSG · ₹11.25 Cr', live: false },
      ];
      defaults.forEach((d) => {
        if (!list.some((x) => x.name === d.name)) list.push(d);
      });
    }
    return list.slice(0, 6);
  }, [currentBid, currentPlayer, highestBidder, players]);

  // Set tabs for current player's round
  const currentSetObj = useMemo(
    () => AUCTION_SETS.find((s) => s.id === currentPlayer.setId) || AUCTION_SETS[0],
    [currentPlayer.setId]
  );

  const currentSetPlayers = useMemo(
    () => players.filter((pl) => pl.setId === currentPlayer.setId),
    [currentPlayer.setId, players]
  );
  const currentSlotIndex = currentSetPlayers.findIndex((pl) => pl.id === currentPlayer.id) + 1;
  const roundSets = useMemo(
    () => AUCTION_SETS.filter((s) => s.round === currentSetObj.round).slice(0, 5),
    [currentSetObj.round]
  );

  // Next bid amounts
  const next25 = highestBidder
    ? Number((currentBid + 0.25).toFixed(2))
    : currentPlayer.basePrice;
  const next50 = highestBidder
    ? Number((currentBid + 0.5).toFixed(2))
    : Number((currentPlayer.basePrice + 0.25).toFixed(2));
  const next100 = highestBidder
    ? Number((currentBid + 1.0).toFixed(2))
    : Number((currentPlayer.basePrice + 0.75).toFixed(2));
  const next200 = highestBidder
    ? Number((currentBid + 2.0).toFixed(2))
    : Number((currentPlayer.basePrice + 1.75).toFixed(2));
  const minCustom = highestBidder
    ? Number((currentBid + 0.25).toFixed(2))
    : currentPlayer.basePrice;

  const handleCustomBidSubmit = () => {
    const val = parseFloat(customBidInput);
    const res = placeCustomBid(val);
    if (!res.ok) {
      setCustomBidError(res.error || 'Invalid bid');
    } else {
      setCustomBidError(null);
      setCustomBidInput('');
    }
  };

  // Sorted purses
  const sortedFranchises = useMemo(
    () => [...franchises].sort((a, b) => b.purse - a.purse),
    [franchises]
  );

  // My auction buys for right panel
  const myBuys = useMemo(
    () => players.filter((p) => p.status === 'sold' && p.soldTo === userFranchiseCode),
    [players, userFranchiseCode]
  );

  // Up next queue
  const upNextCandidates = useMemo(() => {
    const sameSet = players
      .filter((pl) => pl.setId === currentPlayer.setId && pl.id !== currentPlayer.id && pl.status === 'upcoming')
      .slice(0, 3);
    if (sameSet.length > 0) return sameSet;
    return players
      .filter((pl) => pl.id !== currentPlayer.id && pl.status === 'upcoming')
      .slice(0, 3);
  }, [currentPlayer.id, currentPlayer.setId, players]);

  // Player pool filtering
  const setMatchesFilter = (setId: number, round: AuctionRound) => {
    if (setFilter === 'All') return true;
    if (['capped1', 'uncapped1', 'round2', 'accel'].includes(setFilter)) {
      return round === setFilter;
    }
    return String(setId) === setFilter;
  };

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      const matchesRole = roleFilter === 'All' || p.role === roleFilter;
      const setObj = AUCTION_SETS.find((s) => s.id === p.setId);
      const matchesSet = q ? true : Boolean(setObj && setMatchesFilter(setObj.id, setObj.round));
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.setCode.toLowerCase().includes(q);
      return matchesRole && matchesSet && matchesSearch;
    });
  }, [players, roleFilter, searchQuery, setFilter]);

  const setsToRender = useMemo(() => {
    const q = searchQuery.trim();
    return AUCTION_SETS.filter(
      (s) =>
        (q || setMatchesFilter(s.id, s.round)) &&
        filteredPool.some((p) => p.setId === s.id)
    );
  }, [filteredPool, searchQuery, setFilter]);

  const timerPct = Math.max(0, Math.min(100, Math.round((timerSeconds / 15) * 100)));
  const minNextForStrip = highestBidder
    ? Number((currentBid + 0.25).toFixed(2))
    : currentPlayer.basePrice;

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <BroadcastHeader variant="auction" />

      {/* Live Broadcast Hammer Ticker */}
      <div className="bg-dark-surface-container-lowest border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-6 py-1.5 flex items-center gap-4 overflow-x-auto">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-team-rcb text-on-team-rcb rounded font-label text-[11px] font-semibold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-on-team-rcb" />
            <span>AUCTION DESK</span>
          </span>
          <div className="flex items-center gap-4 whitespace-nowrap">
            {tickerItems.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-body text-[12px] text-dark-on-surface">
                  <span
                    className={`font-label text-[11px] font-semibold ${
                      item.live ? 'text-dark-primary' : 'text-dark-secondary'
                    }`}
                  >
                    {item.live ? 'ON BLOCK' : 'SOLD'}
                  </span>
                  <span>{item.name}</span>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                    ({item.detail})
                  </span>
                </span>
                {idx < tickerItems.length - 1 && (
                  <span className="text-dark-outline-variant" aria-hidden="true">
                    ·
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="max-w-[1440px] w-full mx-auto px-6 py-6 flex-1 flex flex-col gap-6">
        {/* Top 12-Column Broadcast Stage + Side Purse Rail */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Live Auction Podium */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-5">
              {/* Stage Top Bar: Set Info + Countdown Timer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-dark-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-dark-secondary-container text-dark-on-secondary-container rounded font-label text-[12px] font-semibold">
                    {currentPlayer.set}
                  </span>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                    LOT #{String(currentPlayer.id).padStart(3, '0')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={startAuction}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-dark-primary text-dark-on-primary rounded border border-dark-primary font-label text-[12px] font-semibold hover:opacity-90 transition-opacity duration-100 whitespace-nowrap"
                  >
                    <Megaphone className="w-4 h-4" aria-hidden="true" />
                    <span>Start Auction</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={voiceEnabled}
                    onClick={toggleVoice}
                    title="Toggle Mallika Sagar auctioneer voice"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-dark-surface-container rounded border font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap ${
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
                    <span>Mallika Sagar</span>
                  </button>

                  <div
                    className="flex items-center bg-dark-surface-container p-0.5 rounded border border-dark-outline-variant gap-0.5"
                    role="group"
                    aria-label="Mallika Sagar voice language"
                  >
                    {VOICE_LANG_TABS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={voiceLang === opt.value}
                        onClick={() => previewMallikaVoice(opt.value)}
                        title={`Switch Mallika Sagar audio to ${opt.label}`}
                        className={`px-2 py-1 rounded font-label text-[11px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                          voiceLang === opt.value
                            ? 'bg-dark-secondary text-dark-on-secondary'
                            : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-pressed={sfxEnabled}
                    onClick={toggleSfx}
                    title="Toggle gavel and paddle sound effects"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-dark-surface-container rounded border font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                      sfxEnabled
                        ? 'text-dark-primary border-dark-primary hover:bg-dark-primary/10'
                        : 'text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {sfxEnabled ? (
                      <AudioWaveform className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <VolumeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>SFX</span>
                  </button>

                  <span className="font-label text-[12px] text-dark-on-surface-variant whitespace-nowrap">
                    Gavel Clock
                  </span>
                  <span className="px-2.5 py-1 bg-dark-surface-container rounded font-mono text-[14px] font-bold text-dark-on-surface tabular-nums min-w-[54px] text-center">
                    {timerSeconds}s
                  </span>
                  <button
                    type="button"
                    onClick={toggleTimerPause}
                    aria-label="Pause or resume auction timer"
                    className="inline-flex items-center justify-center w-9 h-9 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant hover:bg-dark-surface-container-low transition-colors duration-100"
                  >
                    {timerPaused ? (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Pause className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Gavel Countdown Progress Bar */}
              <div className="w-full h-1.5 bg-dark-surface-container rounded-full overflow-hidden -mt-2">
                <div
                  className={`h-full transition-colors duration-100 ${
                    timerSeconds <= 5 ? 'bg-team-rcb' : 'bg-dark-primary'
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>

              {/* Set-Wise Auction Slot Progression Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded p-1.5">
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Auction sets">
                  {roundSets.map((s) => {
                    const inSet = players.filter((pl) => pl.setId === s.id);
                    const completed = inSet.filter(
                      (pl) => pl.status === 'sold' || pl.status === 'unsold'
                    ).length;
                    const isActive = s.id === currentPlayer.setId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          const nextInSet =
                            inSet.find((pl) => pl.status === 'upcoming' || pl.status === 'on-block') ||
                            inSet[0];
                          if (nextInSet) loadPlayerOntoBlock(nextInSet.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                          isActive
                            ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
                            : 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
                        }`}
                      >
                        <span>{s.shortTitle}</span>
                        <span className="font-mono text-[11px] opacity-80 tabular-nums">
                          {completed}/{inSet.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Jump to any of 39 auction sets"
                    value={currentPlayer.setId}
                    onChange={(e) => {
                      const sid = Number(e.target.value);
                      const candidates = players.filter((pl) => pl.setId === sid);
                      const nextInSet =
                        candidates.find((pl) => pl.status === 'upcoming' || pl.status === 'on-block') ||
                        candidates[0];
                      if (nextInSet) loadPlayerOntoBlock(nextInSet.id);
                    }}
                    className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded font-label text-[12px] text-dark-on-surface py-1 px-2 focus:border-dark-primary focus:outline-none"
                  >
                    {AUCTION_SETS.map((s) => {
                      const count = players.filter((p) => p.setId === s.id).length;
                      return (
                        <option key={s.id} value={s.id}>
                          {s.title} ({count})
                        </option>
                      );
                    })}
                  </select>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums px-1 whitespace-nowrap">
                    Slot {currentSlotIndex}/{currentSetPlayers.length} · Set {currentPlayer.setId}/39
                  </span>
                </div>
              </div>

              {/* Player Spotlight Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Player Portrait */}
                <div className="md:col-span-4 relative">
                  <div
                    className="aspect-square w-full overflow-hidden rounded-md border border-dark-outline-variant bg-dark-surface-container-low relative"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 50% 25%, rgba(178, 197, 255, 0.14), rgba(13, 14, 17, 0.95) 75%)',
                    }}
                  >
                    <PlayerAvatar
                      name={currentPlayer.name}
                      src={currentPlayer.img}
                      country={currentPlayer.country}
                      cappedStatus={currentPlayer.cappedStatus}
                      initialsClassName="text-4xl"
                    />
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 bg-dark-surface-container-lowest/90 border border-dark-outline-variant rounded px-2 py-1">
                      <span className="font-mono text-[10px] font-semibold text-dark-primary">
                        TATA IPL 2027
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-dark-on-surface-variant">
                        {lotHammered
                          ? highestBidder
                            ? `SOLD · ${highestBidder}`
                            : 'UNSOLD'
                          : highestBidder
                          ? `BID · ${highestBidder}`
                          : 'ON BLOCK'}
                      </span>
                    </div>
                  </div>

                  {lotHammered && (
                    <div
                      className={`mt-2 px-3 py-1.5 rounded text-center font-headline text-[15px] font-semibold ${
                        highestBidder
                          ? `${getTeamColor(highestBidder).bg} ${getTeamColor(highestBidder).text}`
                          : 'bg-dark-error-container text-dark-on-error-container'
                      }`}
                    >
                      {highestBidder
                        ? `SOLD TO ${highestBidder} · ${formatCr(currentBid)}`
                        : 'UNSOLD'}
                    </div>
                  )}
                </div>

                {/* Player Bio, Stats & Live Bid Ticker */}
                <div className="md:col-span-8 flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <h2 className="font-headline text-[32px] leading-9 md:text-[42px] md:leading-[46px] font-bold tracking-tight text-dark-on-surface text-balance">
                        {currentPlayer.name}
                      </h2>
                      <p className="font-body text-[15px] leading-6 text-dark-on-surface-variant">
                        {currentPlayer.country} · {currentPlayer.role} · {currentPlayer.style}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 bg-dark-tertiary-container text-dark-on-tertiary-container rounded font-label text-[12px] font-semibold whitespace-nowrap">
                      {currentPlayer.overseas ? 'OVERSEAS' : 'INDIAN'} ·{' '}
                      {currentPlayer.cappedStatus.toUpperCase()}
                    </span>
                  </div>

                  {/* Career T20 Snapshot */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5">
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Base Price
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                        {formatCr(currentPlayer.basePrice)}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        T20 Matches
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                        {currentPlayer.matches}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        {currentPlayer.stat3Label}
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                        {currentPlayer.stat3Val}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        {currentPlayer.stat4Label}
                      </span>
                      <span className="font-mono text-[14px] font-bold text-dark-on-surface tabular-nums">
                        {currentPlayer.stat4Val}
                      </span>
                    </div>
                  </div>

                  {/* Live Bid Scoreboard */}
                  <div className="bg-dark-surface-container border border-dark-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Current Highest Bid
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[28px] leading-8 font-bold text-dark-primary tabular-nums">
                          {formatCr(currentBid)}
                        </span>
                        <span className="font-body text-[12px] text-dark-on-surface-variant">
                          {lotHammered
                            ? highestBidder
                              ? 'Hammered Sold!'
                              : 'Passed Unsold'
                            : highestBidder === userFranchiseCode
                            ? 'You hold the highest bid'
                            : highestBidder
                            ? 'Active bidding war'
                            : 'Opening base price'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-dark-surface-container-lowest border border-dark-outline-variant rounded px-3 py-2">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Holding Bid:
                      </span>
                      {highestBidder ? (
                        <span className="inline-flex items-center gap-2 font-headline text-[16px] font-semibold text-dark-on-surface">
                          <span
                            className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold ${
                              getTeamColor(highestBidder).bg
                            } ${getTeamColor(highestBidder).text}`}
                          >
                            {highestBidder}
                          </span>
                          <span>
                            {franchises.find((f) => f.code === highestBidder)?.name}
                          </span>
                        </span>
                      ) : (
                        <span className="font-headline text-[16px] font-semibold text-dark-on-surface">
                          No Bids Yet
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 10-Franchise Live Table Paddles */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11px] font-semibold tracking-wide text-dark-on-surface-variant">
                        LIVE AUCTION TABLE · 10 FRANCHISE PADDLES
                      </span>
                      <button
                        type="button"
                        onClick={() => openLotModal()}
                        className="font-label text-[11px] font-semibold text-dark-primary hover:underline"
                      >
                        View Bidding History →
                      </button>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                      {franchises.map((f) => {
                        const tc = getTeamColor(f.code);
                        const isHolding = highestBidder === f.code;
                        const eligible = canFranchiseBid(f, currentPlayer, minNextForStrip);

                        if (isHolding) {
                          return (
                            <div
                              key={f.code}
                              className={`rounded px-1 py-1.5 ${tc.bg} ${tc.text} border border-dark-on-surface flex flex-col items-center justify-center text-center`}
                            >
                              <span className="font-headline text-[12px] font-bold">
                                {f.code}
                              </span>
                              <span className="font-label text-[10px] font-semibold">BID</span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={f.code}
                            className={`rounded px-1 py-1.5 border flex flex-col items-center justify-center text-center ${
                              eligible
                                ? 'bg-dark-surface-container-lowest border-dark-outline-variant text-dark-on-surface'
                                : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant opacity-40'
                            }`}
                          >
                            <span className="font-headline text-[12px] font-bold">{f.code}</span>
                            <span className="font-label text-[10px] font-semibold">
                              {eligible ? 'IN' : 'OUT'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Bidding Controls */}
              <div className="pt-4 border-t border-dark-outline-variant flex flex-col gap-3">
                {/* Multiplayer Paddle Bar */}
                {auctionMode === 'multiplayer' && (
                  <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Multiplayer Paddles — Select a human franchise to bid
                      </span>
                      <span className="font-mono text-[12px] text-dark-primary tabular-nums">
                        {franchises.length - botTeams.size} Human · {botTeams.size} Bots
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {franchises.map((f) => {
                        const tc = getTeamColor(f.code);
                        const isBot = botTeams.has(f.code);
                        const isSelected = f.code === userFranchiseCode;
                        if (isBot) {
                          return (
                            <span
                              key={f.code}
                              className="px-2.5 py-1 rounded bg-dark-surface-container border border-dark-outline-variant font-label text-[12px] text-dark-on-surface-variant opacity-60"
                            >
                              {f.code} · BOT
                            </span>
                          );
                        }
                        return (
                          <button
                            key={f.code}
                            type="button"
                            onClick={() => setUserFranchiseCode(f.code)}
                            className={`px-2.5 py-1 rounded font-headline text-[12px] font-bold transition-all duration-100 ${
                              tc.bg
                            } ${tc.text} ${
                              isSelected
                                ? 'ring-2 ring-dark-primary ring-offset-1 ring-offset-dark-surface-container-low'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                          >
                            {f.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Primary Red Big Bid Button */}
                <button
                  type="button"
                  onClick={() => placeUserBid(0.25)}
                  disabled={
                    lotHammered ||
                    highestBidder === userFranchiseCode ||
                    !canFranchiseBid(uf, currentPlayer, next25)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-team-rcb text-on-team-rcb rounded border border-team-rcb font-headline text-[20px] font-bold hover:opacity-90 transition-opacity duration-100 disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                >
                  <Hand className="w-6 h-6" aria-hidden="true" />
                  <span>
                    {highestBidder
                      ? `PLACE BID +₹25L · ${formatCr(next25)}`
                      : `OPEN BID · ${formatCr(next25)}`}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => placeUserBid(0.5)}
                      disabled={
                        lotHammered ||
                        highestBidder === userFranchiseCode ||
                        !canFranchiseBid(uf, currentPlayer, next50)
                      }
                      className="inline-flex items-center justify-center px-3.5 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-primary font-label text-[13px] font-semibold hover:bg-dark-primary/10 transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed tabular-nums whitespace-nowrap"
                    >
                      Bid +₹50L ({formatCr(next50)})
                    </button>
                    <button
                      type="button"
                      onClick={() => placeUserBid(1.0)}
                      disabled={
                        lotHammered ||
                        highestBidder === userFranchiseCode ||
                        !canFranchiseBid(uf, currentPlayer, next100)
                      }
                      className="inline-flex items-center justify-center px-3.5 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-primary font-label text-[13px] font-semibold hover:bg-dark-primary/10 transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed tabular-nums whitespace-nowrap"
                    >
                      Bid +₹1.00 Cr ({formatCr(next100)})
                    </button>
                    <button
                      type="button"
                      onClick={() => placeUserBid(2.0)}
                      disabled={
                        lotHammered ||
                        highestBidder === userFranchiseCode ||
                        !canFranchiseBid(uf, currentPlayer, next200)
                      }
                      className="inline-flex items-center justify-center px-3.5 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-primary font-label text-[13px] font-semibold hover:bg-dark-primary/10 transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed tabular-nums whitespace-nowrap"
                    >
                      Bid +₹2.00 Cr ({formatCr(next200)})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerAIBid()}
                      disabled={lotHammered || botTeams.size === 0}
                      className="inline-flex items-center justify-center px-3.5 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant font-label text-[13px] font-semibold hover:bg-dark-surface-container-low transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Trigger AI Bid
                    </button>
                    <button
                      type="button"
                      onClick={hammerLot}
                      disabled={lotHammered}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-dark-secondary text-dark-on-secondary rounded border border-dark-secondary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity duration-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Gavel className="w-4 h-4" aria-hidden="true" />
                      <span>Hammer Sold</span>
                    </button>
                    <button
                      type="button"
                      onClick={nextPlayer}
                      className="inline-flex items-center justify-center px-3.5 py-2 bg-dark-surface-container text-dark-on-surface rounded border border-dark-outline-variant font-label text-[13px] font-semibold hover:bg-dark-surface-container-low transition-colors duration-100 whitespace-nowrap"
                    >
                      Next Player
                    </button>
                  </div>
                </div>

                {/* Custom Bid Row */}
                <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="custom-bid-input"
                      className="font-label text-[12px] text-dark-on-surface-variant whitespace-nowrap"
                    >
                      Custom Bid (₹ Cr):
                    </label>
                    <input
                      id="custom-bid-input"
                      type="number"
                      step="0.25"
                      min={minCustom}
                      value={customBidInput}
                      onChange={(e) => {
                        setCustomBidInput(e.target.value);
                        setCustomBidError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCustomBidSubmit();
                        }
                      }}
                      disabled={lotHammered || highestBidder === userFranchiseCode}
                      placeholder={minCustom.toFixed(2)}
                      className="w-28 bg-dark-surface-container-lowest border border-dark-outline-variant rounded px-2.5 py-1 font-mono text-[14px] font-bold text-dark-on-surface tabular-nums focus:border-dark-primary focus:outline-none disabled:opacity-40"
                    />
                    <button
                      type="button"
                      onClick={handleCustomBidSubmit}
                      disabled={
                        lotHammered ||
                        highestBidder === userFranchiseCode ||
                        !canFranchiseBid(uf, currentPlayer, minCustom)
                      }
                      className="inline-flex items-center justify-center px-3.5 py-1.5 bg-dark-primary text-dark-on-primary rounded border border-dark-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity duration-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Place Custom Bid
                    </button>
                  </div>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                    {customBidError
                      ? customBidError
                      : highestBidder === userFranchiseCode
                      ? 'You hold the highest bid'
                      : `Min valid bid: ${formatCr(minCustom)} · Max purse: ${formatCr(uf.purse)}`}
                  </span>
                </div>
              </div>

              {/* Compact Live Bid Log */}
              <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] text-dark-on-surface-variant">
                    Live Auctioneer Log
                  </span>
                  <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                    {bidHistory.length} {bidHistory.length === 1 ? 'bid placed' : 'bids placed'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 py-1 border-b border-dark-outline-variant/60">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-dark-secondary-container text-dark-on-secondary-container rounded font-label text-[11px] font-semibold shrink-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isMallikaSpeaking ? 'bg-dark-primary animate-pulse' : 'bg-dark-secondary'
                      }`}
                    />
                    <span>
                      Mallika Sagar ({voiceLang === 'hi' ? 'HI' : voiceLang === 'bilingual' ? 'EN+HI' : 'EN'})
                    </span>
                  </span>
                  <p className="font-body text-[12px] text-dark-on-surface flex-1">
                    “{auctioneerCaption}”
                  </p>
                  {ttsError && (
                    <span className="font-body text-[11px] text-dark-error">
                      {ttsError}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {bidHistory.length === 0 ? (
                    <span className="font-body text-[12px] text-dark-on-surface-variant">
                      Awaiting opening paddle raise…
                    </span>
                  ) : (
                    bidHistory.slice(0, 5).map((b, idx) => {
                      const btc = getTeamColor(b.team);
                      return (
                        <span
                          key={`${b.num}-${b.team}`}
                          className={`px-2 py-1 rounded font-mono text-[12px] tabular-nums ${
                            idx === 0
                              ? `${btc.bg} ${btc.text}`
                              : 'bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant'
                          }`}
                        >
                          {b.team} · {formatCr(b.amount)}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </article>
          </div>

          {/* Right 4 Columns: Side Purse Rail & My Squad Inspector */}
          <aside className="lg:col-span-4 bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-4 flex flex-col gap-4">
            <div className="flex flex-col gap-4">
              <div
                role="tablist"
                aria-label="Franchise inspector"
                className="grid grid-cols-2 bg-dark-surface-container p-1 rounded border border-dark-outline-variant gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'purses'}
                  onClick={() => setRightTab('purses')}
                  className={`px-2 py-1.5 rounded font-label text-[13px] font-semibold text-center transition-colors duration-100 ${
                    rightTab === 'purses'
                      ? 'bg-dark-surface-container-lowest text-dark-primary border border-dark-outline-variant'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  All 10 Purses
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'squad'}
                  onClick={() => setRightTab('squad')}
                  className={`px-2 py-1.5 rounded font-label text-[13px] font-semibold text-center transition-colors duration-100 ${
                    rightTab === 'squad'
                      ? 'bg-dark-surface-container-lowest text-dark-primary border border-dark-outline-variant'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  My Squad ({uf.players})
                </button>
              </div>

              {rightTab === 'purses' ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between pb-1 border-b border-dark-outline-variant">
                    <span className="font-label text-[12px] text-dark-on-surface-variant">
                      Franchise
                    </span>
                    <span className="font-label text-[12px] text-dark-on-surface-variant">
                      Remaining Purse · Slots
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {sortedFranchises.map((f) => {
                      const isUser = f.code === userFranchiseCode;
                      const isBot = botTeams.has(f.code);
                      const tc = getTeamColor(f.code);
                      const pct = Math.min(100, Math.max(4, Math.round((f.purse / 50) * 100)));

                      return (
                        <div
                          key={f.code}
                          className={`border rounded p-2 flex flex-col gap-1.5 ${
                            isUser
                              ? 'border-dark-primary bg-dark-surface-container-low'
                              : 'border-dark-outline-variant bg-dark-surface-container-lowest'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`px-2 py-0.5 rounded font-headline text-[12px] font-bold shrink-0 ${tc.bg} ${tc.text}`}
                              >
                                {f.code}
                              </span>
                              <span className="font-body text-[12px] text-dark-on-surface truncate">
                                {f.name}
                              </span>
                              {auctionMode === 'ai' ? (
                                <span
                                  className={`px-1.5 py-0.5 rounded font-label text-[10px] font-semibold shrink-0 ${
                                    isUser
                                      ? 'bg-dark-primary text-dark-on-primary'
                                      : 'bg-dark-surface-container text-dark-on-surface-variant'
                                  }`}
                                >
                                  {isUser ? 'YOU' : 'BOT'}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleBotTeam(f.code)}
                                  title={isBot ? 'Switch to Human' : 'Switch to AI Bot'}
                                  className={`px-1.5 py-0.5 rounded font-label text-[10px] font-semibold border shrink-0 ${
                                    isBot
                                      ? 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant hover:border-dark-primary'
                                      : 'bg-dark-primary/15 text-dark-primary border-dark-primary hover:bg-dark-primary/25'
                                  }`}
                                >
                                  {isBot ? 'BOT' : isUser ? 'ACTIVE' : 'HUMAN'}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-[13px] font-bold text-dark-primary tabular-nums">
                                {formatCr(f.purse)}
                              </span>
                              <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                                {f.players}/25
                              </span>
                            </div>
                          </div>

                          <div className="w-full h-1.5 bg-dark-surface-container rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${tc.bg}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded p-2.5">
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Auction Buys
                      </span>
                      <span className="font-mono text-[15px] font-bold text-dark-primary tabular-nums">
                        {myBuys.length}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-[12px] text-dark-on-surface-variant">
                        Retained Core
                      </span>
                      <span className="font-mono text-[15px] font-bold text-dark-on-surface tabular-nums">
                        {uf.retained.length} core ({uf.retainedCount})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-[12px] text-dark-on-surface-variant">
                      New Auction Signings
                    </span>
                    {myBuys.length === 0 ? (
                      <p className="font-body text-[12px] text-dark-on-surface-variant py-2">
                        No auction signings yet. Win a bid on the stage to add players here.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {myBuys.map((b) => (
                          <div
                            key={b.id}
                            className="flex items-center justify-between gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded p-2"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded overflow-hidden border border-dark-outline-variant shrink-0">
                                <PlayerAvatar
                                  name={b.name}
                                  src={b.img}
                                  initialsClassName="text-xs"
                                />
                              </div>
                              <div className="flex flex-col">
                                <span className="font-headline text-[14px] font-semibold text-dark-on-surface">
                                  {b.name}
                                </span>
                                <span className="font-body text-[12px] text-dark-on-surface-variant">
                                  {b.role}
                                </span>
                              </div>
                            </div>
                            <span className="font-mono text-[12px] font-bold text-dark-primary tabular-nums">
                              {formatCr(b.soldPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 pt-2 border-t border-dark-outline-variant">
                    <span className="font-label text-[12px] text-dark-on-surface-variant">
                      Retained Star Core
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {uf.retained.map((r) => (
                        <div
                          key={r.name}
                          className="flex items-center justify-between gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded p-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded overflow-hidden border border-dark-outline-variant shrink-0">
                              <PlayerAvatar
                                name={r.name}
                                src={r.img}
                                initialsClassName="text-xs"
                              />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-headline text-[13px] font-semibold text-dark-on-surface truncate">
                                {r.name}
                              </span>
                              <span className="font-body text-[11px] text-dark-on-surface-variant">
                                {r.role} · {r.country}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-[12px] font-bold text-dark-primary tabular-nums shrink-0">
                            {formatCr(r.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Up Next on the Block */}
            <div className="pt-4 border-t border-dark-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] font-semibold tracking-wide text-dark-on-surface-variant">
                  UP NEXT ON THE BLOCK
                </span>
                <span className="font-mono text-[12px] text-dark-primary tabular-nums">
                  {currentPlayer.set}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {upNextCandidates.length === 0 ? (
                  <p className="font-body text-[12px] text-dark-on-surface-variant">
                    All lots in this set completed.
                  </p>
                ) : (
                  upNextCandidates.map((np) => (
                    <button
                      key={np.id}
                      type="button"
                      onClick={() => loadPlayerOntoBlock(np.id)}
                      className="w-full text-left bg-dark-surface-container-low hover:bg-dark-surface-container border border-dark-outline-variant hover:border-dark-primary rounded px-3 py-2 flex items-center justify-between gap-2 transition-colors duration-100"
                    >
                      <div className="flex flex-col">
                        <span className="font-title text-[13px] font-semibold text-dark-on-surface">
                          {np.name}
                        </span>
                        <span className="font-body text-[11px] text-dark-on-surface-variant">
                          {np.country} · {np.role}
                        </span>
                      </div>
                      <span className="font-mono text-[12px] text-dark-primary tabular-nums shrink-0">
                        {formatCr(np.basePrice)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </aside>
        </section>

        {/* Bottom Section: Registered IPL 2027 Player Pool */}
        <section className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-4 pb-4 border-b border-dark-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[22px] leading-7 font-semibold text-dark-on-surface">
                  Registered IPL 2027 Player Pool (39 Official Sets · 282 Players)
                </h2>
                <p className="font-body text-[12px] text-dark-on-surface-variant">
                  Complete BCCI TATA IPL 2027 Auction List (Dec 16, Goa). Browse by Set 1–39 or
                  search all 282 shortlisted players.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter players by role">
                  {(
                    [
                      ['All', 'All'],
                      ['Batter', 'Batters'],
                      ['All-Rounder', 'All-Rounders'],
                      ['Wicketkeeper', 'Wicketkeepers'],
                      ['Bowler', 'Bowlers'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRoleFilter(val)}
                      className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                        roleFilter === val
                          ? 'bg-dark-primary text-dark-on-primary'
                          : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search any of 282 players…"
                  aria-label="Search registered players"
                  className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-3 py-1.5 font-body text-[12px] text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter players by auction round">
                {(
                  [
                    ['capped1', 'Sets 1–5 · Capped (31)'],
                    ['uncapped1', 'Sets 6–10 · Uncapped (40)'],
                    ['round2', 'Sets 11–17 · Round 2 (56)'],
                    ['accel', 'Sets 18–39 · Accelerated (155)'],
                    ['All', 'All 39 Sets (282)'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSetFilter(val)}
                    className={`px-2.5 py-1 rounded font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                      setFilter === val
                        ? 'bg-dark-secondary-container text-dark-on-secondary-container'
                        : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by specific auction set"
                value={['capped1', 'uncapped1', 'round2', 'accel', 'All'].includes(setFilter) ? 'round' : setFilter}
                onChange={(e) => {
                  if (e.target.value === 'round') {
                    setSetFilter('capped1');
                  } else {
                    setSetFilter(e.target.value);
                  }
                }}
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded font-label text-[12px] text-dark-on-surface py-1 px-2.5 focus:border-dark-primary focus:outline-none"
              >
                <option value="round">Jump to Set (1–39)…</option>
                {AUCTION_SETS.map((s) => {
                  const count = players.filter((p) => p.setId === s.id).length;
                  return (
                    <option key={s.id} value={String(s.id)}>
                      {s.title} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {setsToRender.length === 0 ? (
              <p className="font-body text-[13px] text-dark-on-surface-variant py-4">
                No players match your current set, role, or search filter.
              </p>
            ) : (
              setsToRender.map((s) => {
                const setPlayers = filteredPool.filter((p) => p.setId === s.id);
                const allInSet = players.filter((p) => p.setId === s.id);
                const doneCount = allInSet.filter(
                  (p) => p.status === 'sold' || p.status === 'unsold'
                ).length;

                return (
                  <div key={s.id} className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-dark-surface-container-low border border-dark-outline-variant rounded px-4 py-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-dark-secondary-container text-dark-on-secondary-container rounded font-label text-[12px] font-semibold">
                          {s.title}
                        </span>
                        <span className="font-body text-[12px] text-dark-on-surface-variant">
                          {s.subtitle}
                        </span>
                      </div>
                      <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                        {doneCount}/{allInSet.length} Completed
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
                      {setPlayers.map((p) => {
                        const isCurrent = p.id === currentPlayerId;
                        const slotNum = allInSet.findIndex((pl) => pl.id === p.id) + 1;

                        let statusEl = (
                          <span className="px-1.5 py-0.5 bg-dark-surface-container text-dark-on-surface-variant rounded font-label text-[11px] font-semibold">
                            UPCOMING
                          </span>
                        );
                        if (isCurrent && !lotHammered) {
                          statusEl = (
                            <span className="px-1.5 py-0.5 bg-dark-primary/10 text-dark-primary border border-dark-primary rounded font-label text-[11px] font-semibold">
                              ON BLOCK
                            </span>
                          );
                        } else if (p.status === 'sold' && p.soldTo) {
                          const stc = getTeamColor(p.soldTo);
                          statusEl = (
                            <span
                              className={`px-1.5 py-0.5 ${stc.bg} ${stc.text} rounded font-label text-[11px] font-semibold`}
                            >
                              SOLD · {p.soldTo}
                            </span>
                          );
                        } else if (p.status === 'unsold') {
                          statusEl = (
                            <span className="px-1.5 py-0.5 bg-dark-error-container text-dark-on-error-container rounded font-label text-[11px] font-semibold">
                              UNSOLD
                            </span>
                          );
                        }

                        return (
                          <article
                            key={p.id}
                            className={`bg-dark-surface-container-lowest border ${
                              isCurrent ? 'border-dark-primary' : 'border-dark-outline-variant'
                            } rounded-md p-4 flex flex-col justify-between gap-2.5 h-full`}
                          >
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between gap-1">
                                {statusEl}
                                <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
                                  SLOT {slotNum} · {p.overseas ? 'OS' : 'IND'}
                                </span>
                              </div>

                              <div className="aspect-square w-full overflow-hidden rounded border border-dark-outline-variant bg-dark-surface-container-low">
                                <PlayerAvatar
                                  name={p.name}
                                  src={p.img}
                                  country={p.country}
                                  cappedStatus={p.cappedStatus}
                                  initialsClassName="text-2xl"
                                />
                              </div>

                              <div className="flex flex-col gap-0.5">
                                <h3 className="font-headline text-[15px] leading-5 font-semibold text-dark-on-surface">
                                  {p.name}
                                </h3>
                                <p className="font-body text-[12px] text-dark-on-surface-variant">
                                  {p.country} · {p.role}
                                </p>
                              </div>
                            </div>

                            <footer className="pt-2 border-t border-dark-outline-variant flex items-center justify-between gap-1">
                              <span className="font-mono text-[14px] font-bold text-dark-primary tabular-nums">
                                {p.status === 'sold' ? formatCr(p.soldPrice) : formatCr(p.basePrice)}
                              </span>
                              <button
                                type="button"
                                onClick={() => loadPlayerOntoBlock(p.id)}
                                className="px-2.5 py-1 bg-dark-surface-container-low hover:bg-dark-primary hover:text-dark-on-primary text-dark-on-surface border border-dark-outline-variant rounded font-label text-[12px] font-semibold transition-colors duration-100 whitespace-nowrap"
                              >
                                {isCurrent ? 'On Stage' : 'Bring to Block'}
                              </button>
                            </footer>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
