import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUCTION_SETS,
  FEATURED_LOT_HISTORIES,
  INITIAL_FRANCHISES,
  SAMPLE_COMPLETED_SALES,
  buildInitialPlayers,
} from '../data/auctionData';
import type {
  AppScreen,
  AuctionMode,
  BidStepRecord,
  Franchise,
  Player,
  TeamCode,
  VoiceLanguage,
  VoiceTone,
} from '../types/auction';
import {
  FRANCHISE_HINDI_NAMES,
  ROLE_HINDI,
  formatSpeechCr,
  formatSpeechCrHindi,
  playBidChime,
  playGavelStrike,
  playTickSound,
  speakMallika,
  stopMallikaSpeech,
} from '../utils/audio';
import { formatStep, getClockNow } from '../utils/format';

interface AuctionContextValue {
  screen: AppScreen;
  setScreen: (s: AppScreen) => void;
  franchises: Franchise[];
  players: Player[];
  userFranchiseCode: TeamCode;
  setUserFranchiseCode: (code: TeamCode) => void;
  auctionMode: AuctionMode;
  setAuctionMode: (mode: AuctionMode) => void;
  botTeams: Set<TeamCode>;
  toggleBotTeam: (code: TeamCode) => void;
  voiceEnabled: boolean;
  toggleVoice: () => void;
  voiceLang: VoiceLanguage;
  setVoiceLang: (lang: VoiceLanguage) => void;
  isMallikaSpeaking: boolean;
  ttsError: string | null;
  previewMallikaVoice: (langOverride?: VoiceLanguage) => void;
  sfxEnabled: boolean;
  toggleSfx: () => void;
  auctionStarted: boolean;
  startAuction: () => void;
  currentPlayerId: number;
  currentPlayer: Player;
  currentBid: number;
  highestBidder: TeamCode | null;
  bidHistory: BidStepRecord[];
  timerSeconds: number;
  timerPaused: boolean;
  toggleTimerPause: () => void;
  lotHammered: boolean;
  auctioneerCaption: string;
  canFranchiseBid: (franchise: Franchise, player: Player, amount: number) => boolean;
  placeUserBid: (increment: number) => void;
  placeCustomBid: (val: number) => { ok: boolean; error?: string };
  triggerAIBid: () => boolean;
  hammerLot: () => void;
  nextPlayer: () => void;
  loadPlayerOntoBlock: (id: number) => void;
  lotModalOpen: boolean;
  lotModalTargetId: string | number;
  openLotModal: (targetId?: string | number) => void;
  closeLotModal: () => void;
  summarySelectedCode: TeamCode;
  setSummarySelectedCode: (code: TeamCode) => void;
  loadSampleAuction: () => void;
  resetAuction: () => void;
}

const AuctionContext = createContext<AuctionContextValue | null>(null);

const STORAGE_KEY_TEAM = 'ipl2027_selected_team';
const STORAGE_KEY_MODE = 'ipl2027_selected_mode';
const STORAGE_KEY_VOICE = 'ipl2027_voice';
const STORAGE_KEY_VOICE_LANG = 'ipl2027_voice_lang';

function cloneInitialFranchises(): Franchise[] {
  return INITIAL_FRANCHISES.map((f) => ({
    ...f,
    retained: f.retained.map((r) => ({ ...r })),
  }));
}

function defaultWelcomeCaption(lang: VoiceLanguage): string {
  if (lang === 'hi') {
    return 'टाटा आईपीएल 2027 मेगा ऑक्शन, गोवा में आपका स्वागत है। शुरुआत करने के लिए Start Auction पर क्लिक करें।';
  }
  if (lang === 'bilingual') {
    return 'Welcome to the TATA IPL 2027 Mega Auction in Goa — गोवा में आपका स्वागत है। Click Start Auction to begin.';
  }
  return 'Welcome to the TATA IPL 2027 Mega Auction in Goa. Click Start Auction to hear the opening gavel call.';
}

export function AuctionProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('lobby');

  const [userFranchiseCode, setUserFranchiseCodeState] = useState<TeamCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TEAM) as TeamCode | null;
      if (saved && INITIAL_FRANCHISES.some((f) => f.code === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return 'CSK';
  });

  const [auctionMode, setAuctionModeState] = useState<AuctionMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MODE);
      if (saved === 'ai' || saved === 'multiplayer') return saved;
    } catch {
      // Ignore
    }
    return 'ai';
  });

  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VOICE);
      if (saved === '0') return false;
    } catch {
      // Ignore
    }
    return true;
  });

  const [voiceLang, setVoiceLangState] = useState<VoiceLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VOICE_LANG);
      if (saved === 'en' || saved === 'hi' || saved === 'bilingual') return saved;
    } catch {
      // Ignore
    }
    return 'bilingual';
  });

  const [isMallikaSpeaking, setIsMallikaSpeaking] = useState<boolean>(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);

  const [botTeams, setBotTeams] = useState<Set<TeamCode>>(() => {
    if (auctionMode === 'multiplayer') return new Set();
    return new Set(
      INITIAL_FRANCHISES.filter((f) => f.code !== userFranchiseCode).map((f) => f.code)
    );
  });

  const [franchises, setFranchises] = useState<Franchise[]>(cloneInitialFranchises);
  const [players, setPlayers] = useState<Player[]>(buildInitialPlayers);

  const [currentPlayerId, setCurrentPlayerId] = useState<number>(8);
  const [currentBid, setCurrentBid] = useState<number>(2.0);
  const [highestBidder, setHighestBidder] = useState<TeamCode | null>(null);
  const [bidHistory, setBidHistory] = useState<BidStepRecord[]>([]);
  const [timerSeconds, setTimerSeconds] = useState<number>(15);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);
  const [lotHammered, setLotHammered] = useState<boolean>(false);
  const [auctionStarted, setAuctionStarted] = useState<boolean>(false);
  const [auctioneerCaption, setAuctioneerCaption] = useState<string>(() =>
    defaultWelcomeCaption(voiceLang)
  );

  const [lotModalOpen, setLotModalOpen] = useState<boolean>(false);
  const [lotModalTargetId, setLotModalTargetId] = useState<string | number>('stokes');
  const [summarySelectedCode, setSummarySelectedCode] = useState<TeamCode>(userFranchiseCode);

  const announce = useCallback(
    (
      text: string,
      options: {
        tone?: VoiceTone;
        interrupt?: boolean;
        forceEnable?: boolean;
        langOverride?: VoiceLanguage;
      } = {}
    ) => {
      const activeLang = options.langOverride ?? voiceLang;
      const shouldSpeak = options.forceEnable ? true : voiceEnabled;
      setAuctioneerCaption(text);
      if (!shouldSpeak) return;
      setTtsError(null);
      void speakMallika(text, true, {
        lang: activeLang,
        tone: options.tone ?? 'general',
        interrupt: options.interrupt ?? true,
        onStart: () => setIsMallikaSpeaking(true),
        onEnd: () => setIsMallikaSpeaking(false),
        onError: (err) => {
          setIsMallikaSpeaking(false);
          setTtsError(err);
        },
      });
    },
    [voiceEnabled, voiceLang]
  );

  const setVoiceLang = useCallback(
    (lang: VoiceLanguage) => {
      setVoiceLangState(lang);
      setTtsError(null);
      try {
        localStorage.setItem(STORAGE_KEY_VOICE_LANG, lang);
      } catch {
        // Ignore
      }
      if (!auctionStarted) {
        setAuctioneerCaption(defaultWelcomeCaption(lang));
      }
    },
    [auctionStarted]
  );

  const previewMallikaVoice = useCallback(
    (langOverride?: VoiceLanguage) => {
      const targetLang = langOverride ?? voiceLang;
      if (langOverride) {
        setVoiceLangState(langOverride);
        try {
          localStorage.setItem(STORAGE_KEY_VOICE_LANG, langOverride);
        } catch {
          // Ignore
        }
      }
      setVoiceEnabled(true);
      try {
        localStorage.setItem(STORAGE_KEY_VOICE, '1');
      } catch {
        // Ignore
      }
      const sample =
        targetLang === 'hi'
          ? 'नमस्कार! मैं मल्लिका सागर हूँ। टाटा आईपीएल 2027 मेगा ऑक्शन में आपका स्वागत है।'
          : targetLang === 'bilingual'
            ? 'Good evening Goa! मैं मल्लिका सागर हूँ, and welcome to the TATA IPL 2027 Mega Auction!'
            : 'Good evening Goa! This is Mallika Sagar, welcoming you to the TATA IPL 2027 Mega Auction.';
      announce(sample, {
        tone: 'opening',
        interrupt: true,
        forceEnable: true,
        langOverride: targetLang,
      });
    },
    [announce, voiceLang]
  );

  const setUserFranchiseCode = useCallback(
    (code: TeamCode) => {
      setUserFranchiseCodeState(code);
      setSummarySelectedCode(code);
      try {
        localStorage.setItem(STORAGE_KEY_TEAM, code);
      } catch {
        // Ignore
      }
      if (auctionMode === 'ai') {
        setBotTeams(
          new Set(INITIAL_FRANCHISES.filter((f) => f.code !== code).map((f) => f.code))
        );
      } else {
        setBotTeams((prev) => {
          const next = new Set(prev);
          next.delete(code);
          return next;
        });
      }
    },
    [auctionMode]
  );

  const setAuctionMode = useCallback(
    (mode: AuctionMode) => {
      setAuctionModeState(mode);
      try {
        localStorage.setItem(STORAGE_KEY_MODE, mode);
      } catch {
        // Ignore
      }
      if (mode === 'ai') {
        setBotTeams(
          new Set(
            INITIAL_FRANCHISES.filter((f) => f.code !== userFranchiseCode).map((f) => f.code)
          )
        );
      } else {
        setBotTeams(new Set());
      }
    },
    [userFranchiseCode]
  );

  const toggleBotTeam = useCallback(
    (code: TeamCode) => {
      setBotTeams((prev) => {
        const next = new Set(prev);
        if (next.has(code)) {
          next.delete(code);
        } else {
          next.add(code);
          if (userFranchiseCode === code) {
            const nextHuman = INITIAL_FRANCHISES.find((fr) => !next.has(fr.code));
            if (nextHuman) {
              setUserFranchiseCodeState(nextHuman.code);
            }
          }
        }
        return next;
      });
    },
    [userFranchiseCode]
  );

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY_VOICE, next ? '1' : '0');
      } catch {
        // Ignore
      }
      if (next) {
        const msg =
          voiceLang === 'hi'
            ? 'मल्लिका सागर की आवाज़ सक्रिय है। हम बोली के लिए तैयार हैं।'
            : voiceLang === 'bilingual'
              ? 'Mallika Sagar voice active — ऑक्शन के लिए तैयार हैं!'
              : 'Mallika Sagar voice active. Ready on the podium.';
        announce(msg, { tone: 'general', interrupt: true, forceEnable: true });
      } else {
        stopMallikaSpeech();
        setIsMallikaSpeaking(false);
      }
      return next;
    });
  }, [announce, voiceLang]);

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) playBidChime(true, true);
      return next;
    });
  }, []);

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === currentPlayerId) || players[0],
    [players, currentPlayerId]
  );

  const startAuction = useCallback(() => {
    setAuctionStarted(true);
    setTimerPaused(false);
    setTimerSeconds(15);
    playGavelStrike(sfxEnabled);

    const roleHi = ROLE_HINDI[currentPlayer.role] || currentPlayer.role;
    const msg =
      voiceLang === 'hi'
        ? `टाटा आईपीएल 2027 मेगा ऑक्शन में आपका स्वागत है। शुरुआत करते हैं लॉट नंबर ${currentPlayer.id}, ${currentPlayer.name}, ${roleHi} के साथ। बेस प्राइस है ${formatSpeechCrHindi(currentPlayer.basePrice)}। क्या पहला पैडल उठेगा?`
        : voiceLang === 'bilingual'
          ? `Welcome to the TATA IPL 2027 Mega Auction in Goa! शुरुआत करते हैं Lot ${currentPlayer.id}, ${currentPlayer.name}, ${currentPlayer.role} से। Base price ${formatSpeechCr(currentPlayer.basePrice)} — क्या पहला पैडल उठेगा?`
          : `Welcome to the TATA IPL 2027 Mega Auction in Goa. Let us begin with Lot ${currentPlayer.id}, ${currentPlayer.name}, ${currentPlayer.role} from ${currentPlayer.country}. Base price is ${formatSpeechCr(currentPlayer.basePrice)}. Do I have an opening bid?`;

    announce(msg, { tone: 'opening', interrupt: true });
  }, [announce, currentPlayer, sfxEnabled, voiceLang]);

  const canFranchiseBid = useCallback(
    (franchise: Franchise, player: Player, amount: number): boolean => {
      if (!franchise || !player) return false;
      if (franchise.purse < amount) return false;
      if (franchise.players >= franchise.maxSquad) return false;
      if (player.overseas && franchise.overseas >= franchise.maxOS) return false;
      return true;
    },
    []
  );

  const loadPlayerOntoBlock = useCallback(
    (id: number) => {
      const target = players.find((p) => p.id === id);
      if (!target) return;
      const setChanged = currentPlayer.setId !== target.setId;
      const setMeta = AUCTION_SETS.find((s) => s.id === target.setId);

      setCurrentPlayerId(id);
      setCurrentBid(target.status === 'sold' ? target.soldPrice : target.basePrice);
      setHighestBidder(target.status === 'sold' ? target.soldTo : null);
      setBidHistory(target.bids ? [...target.bids] : []);
      setLotHammered(target.status === 'sold' || target.status === 'unsold');
      setTimerSeconds(15);

      if (target.status === 'upcoming' || target.status === 'on-block') {
        setPlayers((prev) =>
          prev.map((pl) => {
            if (pl.id === id) return { ...pl, status: 'on-block' };
            if (pl.status === 'on-block' && pl.id !== id) return { ...pl, status: 'upcoming' };
            return pl;
          })
        );
      }

      if (auctionStarted) {
        const setPrefixEn =
          setChanged && setMeta ? `Moving to ${setMeta.title.replace('·', ',')}. ` : '';
        const setPrefixHi =
          setChanged && setMeta ? `अब चलते हैं ${setMeta.shortTitle} की ओर। ` : '';
        const roleHi = ROLE_HINDI[target.role] || target.role;

        const msg =
          voiceLang === 'hi'
            ? `${setPrefixHi}अगला खिलाड़ी, लॉट नंबर ${target.id}, ${target.name}, ${roleHi}। बेस प्राइस ${formatSpeechCrHindi(target.basePrice)}।`
            : voiceLang === 'bilingual'
              ? `${setPrefixEn}Next on the block, Lot ${target.id}, ${target.name}, ${target.role}। बेस प्राइस ${formatSpeechCrHindi(target.basePrice)}।`
              : `${setPrefixEn}Next on the block, Lot ${target.id}, ${target.name}, ${target.role} from ${target.country}. Base price ${formatSpeechCr(target.basePrice)}.`;

        announce(msg, { tone: 'opening', interrupt: true });
      }
    },
    [announce, auctionStarted, currentPlayer.setId, players, voiceLang]
  );

  const placeUserBid = useCallback(
    (increment: number) => {
      if (lotHammered) return;
      const uf = franchises.find((f) => f.code === userFranchiseCode);
      if (!uf) return;
      const nextAmount = highestBidder
        ? Number((currentBid + increment).toFixed(2))
        : Number(
            (increment === 0.25
              ? currentPlayer.basePrice
              : currentPlayer.basePrice + increment - 0.25
            ).toFixed(2)
          );

      if (!canFranchiseBid(uf, currentPlayer, nextAmount) || highestBidder === userFranchiseCode) {
        return;
      }

      setAuctionStarted(true);
      const stepStr = highestBidder ? formatStep(nextAmount - currentBid) : 'Base';
      const newEntry: BidStepRecord = {
        num: bidHistory.length + 1,
        team: userFranchiseCode,
        amount: nextAmount,
        step: stepStr,
        clock: getClockNow(),
        call: bidHistory.length === 0 ? 'Opening Paddle' : 'Counter Bid',
      };

      setCurrentBid(nextAmount);
      setHighestBidder(userFranchiseCode);
      setBidHistory((prev) => [newEntry, ...prev]);
      setPlayers((prev) =>
        prev.map((pl) =>
          pl.id === currentPlayer.id ? { ...pl, bids: [newEntry, ...pl.bids] } : pl
        )
      );
      setTimerSeconds(15);
      playBidChime(sfxEnabled, true);

      const nextAsk = Number((nextAmount + 0.25).toFixed(2));
      const teamHi = FRANCHISE_HINDI_NAMES[uf.code] || uf.name;
      const msg =
        voiceLang === 'hi'
          ? `${teamHi} की ओर से ${formatSpeechCrHindi(nextAmount)} की बोली! क्या ${formatSpeechCrHindi(nextAsk)} मिलेंगे?`
          : voiceLang === 'bilingual'
            ? `Bid of ${formatSpeechCr(nextAmount)} from ${uf.name}! ${teamHi} के पास है बोली, do I see ${formatSpeechCr(nextAsk)}?`
            : `Bid of ${formatSpeechCr(nextAmount)} from ${uf.name}. Do I see ${formatSpeechCr(nextAsk)}?`;

      announce(msg, { tone: 'bid', interrupt: true });
    },
    [
      announce,
      bidHistory.length,
      canFranchiseBid,
      currentBid,
      currentPlayer,
      franchises,
      highestBidder,
      lotHammered,
      sfxEnabled,
      userFranchiseCode,
      voiceLang,
    ]
  );

  const placeCustomBid = useCallback(
    (val: number): { ok: boolean; error?: string } => {
      if (lotHammered) return { ok: false, error: 'Lot already hammered' };
      const uf = franchises.find((f) => f.code === userFranchiseCode);
      if (!uf) return { ok: false, error: 'Franchise not found' };

      const rounded = Number(val.toFixed(2));
      const minValid = highestBidder
        ? Number((currentBid + 0.25).toFixed(2))
        : currentPlayer.basePrice;

      if (Number.isNaN(rounded) || rounded < minValid) {
        return { ok: false, error: `Enter at least ₹${minValid.toFixed(2)} Cr` };
      }
      if (!canFranchiseBid(uf, currentPlayer, rounded) || highestBidder === userFranchiseCode) {
        return { ok: false, error: 'Exceeds purse or squad/overseas limit' };
      }

      setAuctionStarted(true);
      const newEntry: BidStepRecord = {
        num: bidHistory.length + 1,
        team: userFranchiseCode,
        amount: rounded,
        step: highestBidder ? formatStep(rounded - currentBid) : 'Base',
        clock: getClockNow(),
        call: bidHistory.length === 0 ? 'Opening Paddle' : 'Jump Bid',
      };

      setCurrentBid(rounded);
      setHighestBidder(userFranchiseCode);
      setBidHistory((prev) => [newEntry, ...prev]);
      setPlayers((prev) =>
        prev.map((pl) =>
          pl.id === currentPlayer.id ? { ...pl, bids: [newEntry, ...pl.bids] } : pl
        )
      );
      setTimerSeconds(15);
      playBidChime(sfxEnabled, true);

      const nextAsk = Number((rounded + 0.25).toFixed(2));
      const teamHi = FRANCHISE_HINDI_NAMES[uf.code] || uf.name;
      const msg =
        voiceLang === 'hi'
          ? `ज़बरदस्त जंप बिड! ${teamHi} से सीधे ${formatSpeechCrHindi(rounded)}! क्या ${formatSpeechCrHindi(nextAsk)} की बोली आएगी?`
          : voiceLang === 'bilingual'
            ? `Jump bid of ${formatSpeechCr(rounded)} from ${uf.name}! ${teamHi} की बड़ी बोली, do I see ${formatSpeechCr(nextAsk)}?`
            : `Jump bid of ${formatSpeechCr(rounded)} from ${uf.name}! Do I see ${formatSpeechCr(nextAsk)}?`;

      announce(msg, { tone: 'bid', interrupt: true });
      return { ok: true };
    },
    [
      announce,
      bidHistory.length,
      canFranchiseBid,
      currentBid,
      currentPlayer,
      franchises,
      highestBidder,
      lotHammered,
      sfxEnabled,
      userFranchiseCode,
      voiceLang,
    ]
  );

  const triggerAIBid = useCallback((): boolean => {
    if (lotHammered || botTeams.size === 0) return false;
    const nextAmount = highestBidder
      ? Number((currentBid + 0.25).toFixed(2))
      : currentPlayer.basePrice;

    const eligible = franchises.filter(
      (f) =>
        botTeams.has(f.code) &&
        f.code !== highestBidder &&
        canFranchiseBid(f, currentPlayer, nextAmount) &&
        nextAmount <= currentPlayer.maxVal
    );
    if (eligible.length === 0) return false;

    eligible.sort((a, b) => b.purse - a.purse);
    const aiTeam = eligible[0];

    const newEntry: BidStepRecord = {
      num: bidHistory.length + 1,
      team: aiTeam.code,
      amount: nextAmount,
      step: highestBidder ? '+₹25L' : 'Base',
      clock: getClockNow(),
      call: bidHistory.length === 0 ? 'Opening Paddle' : 'AI Counter Bid',
    };

    setCurrentBid(nextAmount);
    setHighestBidder(aiTeam.code);
    setBidHistory((prev) => [newEntry, ...prev]);
    setPlayers((prev) =>
      prev.map((pl) =>
        pl.id === currentPlayer.id ? { ...pl, bids: [newEntry, ...pl.bids] } : pl
      )
    );
    setTimerSeconds(15);
    playBidChime(sfxEnabled, false);

    const teamHi = FRANCHISE_HINDI_NAMES[aiTeam.code] || aiTeam.name;
    const msg =
      voiceLang === 'hi'
        ? `${teamHi} ने पैडल उठाया — ${formatSpeechCrHindi(nextAmount)}!`
        : voiceLang === 'bilingual'
          ? `${aiTeam.name} raise the paddle! ${teamHi} की बोली ${formatSpeechCrHindi(nextAmount)}।`
          : `${aiTeam.name} raise the paddle for ${formatSpeechCr(nextAmount)}.`;

    announce(msg, { tone: 'bid', interrupt: true });
    return true;
  }, [
    announce,
    bidHistory.length,
    botTeams,
    canFranchiseBid,
    currentBid,
    currentPlayer,
    franchises,
    highestBidder,
    lotHammered,
    sfxEnabled,
    voiceLang,
  ]);

  const hammerLot = useCallback(() => {
    if (lotHammered) return;
    setLotHammered(true);
    playGavelStrike(sfxEnabled);

    if (highestBidder) {
      const winner = franchises.find((f) => f.code === highestBidder);
      const winnerName = winner?.name ?? highestBidder;
      const winnerHi = FRANCHISE_HINDI_NAMES[highestBidder] || winnerName;

      setFranchises((prev) =>
        prev.map((f) => {
          if (f.code !== highestBidder) return f;
          return {
            ...f,
            purse: Number((f.purse - currentBid).toFixed(2)),
            players: f.players + 1,
            overseas: currentPlayer.overseas ? f.overseas + 1 : f.overseas,
          };
        })
      );

      setPlayers((prev) =>
        prev.map((pl) => {
          if (pl.id !== currentPlayer.id) return pl;
          const updatedBids = pl.bids.map((b, i) =>
            i === 0 ? { ...b, call: 'Hammer Sold' } : b
          );
          return {
            ...pl,
            status: 'sold',
            soldTo: highestBidder,
            soldPrice: currentBid,
            bids: updatedBids,
          };
        })
      );
      setBidHistory((prev) =>
        prev.map((b, i) => (i === 0 ? { ...b, call: 'Hammer Sold' } : b))
      );

      const msg =
        voiceLang === 'hi'
          ? `अंतिम चेतावनी... और बिके! ${currentPlayer.name} जाते हैं ${winnerHi} के पास ${formatSpeechCrHindi(currentBid)} में!`
          : voiceLang === 'bilingual'
            ? `Fair warning! Sold! ${currentPlayer.name} बिके हैं ${winnerHi} को ${formatSpeechCr(currentBid)} में!`
            : `Fair warning! Sold! ${currentPlayer.name} goes to ${winnerName} for ${formatSpeechCr(currentBid)}!`;

      announce(msg, { tone: 'sold', interrupt: true });
    } else {
      setPlayers((prev) =>
        prev.map((pl) => (pl.id === currentPlayer.id ? { ...pl, status: 'unsold' } : pl))
      );

      const msg =
        voiceLang === 'hi'
          ? `कोई बोली नहीं आई। ${currentPlayer.name} अनसोल्ड रहते हैं।`
          : voiceLang === 'bilingual'
            ? `No opening bid — कोई बोली नहीं। ${currentPlayer.name} goes unsold.`
            : `No opening bid. ${currentPlayer.name} goes unsold.`;

      announce(msg, { tone: 'unsold', interrupt: true });
    }
  }, [
    announce,
    currentBid,
    currentPlayer,
    franchises,
    highestBidder,
    lotHammered,
    sfxEnabled,
    voiceLang,
  ]);

  const nextPlayer = useCallback(() => {
    setAuctionStarted(true);
    const idx = players.findIndex((p) => p.id === currentPlayerId);
    const next = players[(idx + 1) % players.length];
    loadPlayerOntoBlock(next.id);
  }, [currentPlayerId, loadPlayerOntoBlock, players]);

  const toggleTimerPause = useCallback(() => {
    setTimerPaused((prev) => !prev);
  }, []);

  const openLotModal = useCallback(
    (targetId?: string | number) => {
      if (targetId !== undefined) {
        setLotModalTargetId(targetId);
      } else {
        const matchFeatured = FEATURED_LOT_HISTORIES.find((f) => f.playerId === currentPlayerId);
        setLotModalTargetId(matchFeatured ? matchFeatured.id : currentPlayerId);
      }
      setLotModalOpen(true);
    },
    [currentPlayerId]
  );

  const closeLotModal = useCallback(() => {
    setLotModalOpen(false);
  }, []);

  const loadSampleAuction = useCallback(() => {
    const freshFranchises = cloneInitialFranchises();
    const freshPlayers = buildInitialPlayers();

    SAMPLE_COMPLETED_SALES.forEach((sale) => {
      const pl = freshPlayers.find((p) => p.name === sale.playerName);
      const fr = freshFranchises.find((f) => f.code === sale.team);
      if (pl && fr) {
        pl.status = 'sold';
        pl.soldTo = sale.team;
        pl.soldPrice = sale.price;
        fr.purse = Math.max(0, Number((fr.purse - sale.price).toFixed(2)));
        fr.players += 1;
        if (pl.overseas) {
          fr.overseas = Math.min(fr.maxOS, fr.overseas + 1);
        }
        const featured = FEATURED_LOT_HISTORIES.find((fl) => fl.playerId === pl.id);
        if (featured) {
          pl.bids = [...featured.bids]
            .reverse()
            .map((b) => ({
              num: b.num,
              team: b.team,
              amount: Number(b.amount.replace(/[₹,Cr\s]/g, '')) || sale.price,
              step: b.step,
              clock: b.clock,
              call: b.call,
            }));
        }
      }
    });

    setFranchises(freshFranchises);
    setPlayers(freshPlayers);
    setLotHammered(true);
    setHighestBidder('CSK');
    setCurrentBid(16.5);
    setCurrentPlayerId(8);
  }, []);

  const resetAuction = useCallback(() => {
    stopMallikaSpeech();
    setIsMallikaSpeaking(false);
    setFranchises(cloneInitialFranchises());
    setPlayers(buildInitialPlayers());
    setCurrentPlayerId(8);
    setCurrentBid(2.0);
    setHighestBidder(null);
    setBidHistory([]);
    setTimerSeconds(15);
    setTimerPaused(false);
    setLotHammered(false);
    setAuctionStarted(false);
    setAuctioneerCaption(defaultWelcomeCaption(voiceLang));
  }, [voiceLang]);

  // Keep refs fresh for the 1-second auction clock interval
  const clockStateRef = useRef({
    screen,
    timerPaused,
    lotHammered,
    timerSeconds,
    highestBidder,
    currentBid,
    sfxEnabled,
    voiceLang,
    triggerAIBid,
    hammerLot,
    announce,
  });

  useEffect(() => {
    clockStateRef.current = {
      screen,
      timerPaused,
      lotHammered,
      timerSeconds,
      highestBidder,
      currentBid,
      sfxEnabled,
      voiceLang,
      triggerAIBid,
      hammerLot,
      announce,
    };
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const s = clockStateRef.current;
      if (s.screen !== 'auction' || s.timerPaused || s.lotHammered) return;
      const nextSec = s.timerSeconds - 1;
      if (nextSec === 11 && Math.random() > 0.25) {
        s.triggerAIBid();
      }
      if (nextSec > 0 && nextSec <= 5) {
        playTickSound(s.sfxEnabled);
      }
      if (nextSec === 5 && s.highestBidder) {
        const msg =
          s.voiceLang === 'hi'
            ? `${formatSpeechCrHindi(s.currentBid)} — एक बार...`
            : s.voiceLang === 'bilingual'
              ? `Going once at ${formatSpeechCr(s.currentBid)} — एक बार!`
              : `Going once at ${formatSpeechCr(s.currentBid)}…`;
        s.announce(msg, { tone: 'warning', interrupt: true });
      }
      if (nextSec === 2 && s.highestBidder) {
        const msg =
          s.voiceLang === 'hi'
            ? 'दो बार... अंतिम मौका!'
            : s.voiceLang === 'bilingual'
              ? 'Going twice — अंतिम कॉल!'
              : 'Going twice… last call!';
        s.announce(msg, { tone: 'warning', interrupt: true });
      }
      if (nextSec <= 0) {
        s.hammerLot();
      } else {
        setTimerSeconds(nextSec);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const value: AuctionContextValue = {
    screen,
    setScreen,
    franchises,
    players,
    userFranchiseCode,
    setUserFranchiseCode,
    auctionMode,
    setAuctionMode,
    botTeams,
    toggleBotTeam,
    voiceEnabled,
    toggleVoice,
    voiceLang,
    setVoiceLang,
    isMallikaSpeaking,
    ttsError,
    previewMallikaVoice,
    sfxEnabled,
    toggleSfx,
    auctionStarted,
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
    lotModalOpen,
    lotModalTargetId,
    openLotModal,
    closeLotModal,
    summarySelectedCode,
    setSummarySelectedCode,
    loadSampleAuction,
    resetAuction,
  };

  return <AuctionContext.Provider value={value}>{children}</AuctionContext.Provider>;
}

export function useAuction() {
  const ctx = useContext(AuctionContext);
  if (!ctx) throw new Error('useAuction must be used inside AuctionProvider');
  return ctx;
}
