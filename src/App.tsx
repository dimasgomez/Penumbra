import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { findStrongestMonster } from './audio/cardAudioCatalog';
import { soundEngine } from './audio/soundEngine';
import { AdminSoundTestPage } from './components/AdminSoundTestPage';
import { CardArtwork } from './components/CardArtwork';
import { DynamicBackground } from './components/DynamicBackground';
import { EquipmentZone } from './components/EquipmentZone';
import { FooterCardTracker } from './components/FooterCardTracker';
import { LifeForecastPanel } from './components/LifeForecastPanel';
import {
  AboutModal,
  BestiaryModal,
  EndGameOverlay,
  RulesModal,
  SettingsModal,
} from './components/Modals';
import { PlayingCard } from './components/PlayingCard';
import { TitleScreen } from './components/TitleScreen';
import { TopBar } from './components/TopBar';
import { CardThemeContext } from './context/CardThemeContext';
import { getSuitSymbol } from './engine/bestiary';
import {
  BattleNarration,
  buildCardActionNarration,
  buildFleeNarration,
} from './engine/narration';
import { previewCardAction } from './engine/preview';
import {
  canFleeRoom,
  createTitleGameState,
  fleeRoom,
  playCardFromRoom,
  startNewGame,
} from './engine/rules';
import {
  CardArtMode,
  CardTheme,
  CombatMode,
  GameState,
  Language,
} from './engine/types';
import { TRANSLATIONS } from './i18n/translations';

const STORAGE_LANG = 'scoundrel_lang_v1';
const STORAGE_SFX = 'scoundrel_sound_v1';
const STORAGE_MUSIC = 'penumbra_music_v1';
const STORAGE_ART_MODE = 'penumbra_art_mode_v1';
const STORAGE_CARD_THEME = 'penumbra_card_theme_v1';
const STORAGE_FOOTER_CARDS = 'penumbra_footer_cards_v1';
const STORAGE_BEST = 'scoundrel_best_score_v1';

const FLEE_TRANSITION_MS = 3000;
const FLEE_TAIL_MS = 2000;

function readStoredLanguage(): Language {
  try {
    const val = localStorage.getItem(STORAGE_LANG);
    return val === 'en' ? 'en' : 'pt';
  } catch {
    return 'pt';
  }
}

function readStoredBool(key: string, fallback = true): boolean {
  try {
    const val = localStorage.getItem(key);
    if (val === null) return fallback;
    return val !== 'false';
  } catch {
    return fallback;
  }
}

function readStoredArtMode(): CardArtMode {
  try {
    const val = localStorage.getItem(STORAGE_ART_MODE);
    if (val === 'svg' || val === 'ilustra' || val === 'foto') {
      return val;
    }
    return 'ilustra';
  } catch {
    return 'ilustra';
  }
}

function readStoredCardTheme(): CardTheme {
  try {
    const val = localStorage.getItem(STORAGE_CARD_THEME);
    return val === 'day' ? 'day' : 'night';
  } catch {
    return 'night';
  }
}

function readStoredBestScore(): number | null {
  try {
    const val = localStorage.getItem(STORAGE_BEST);
    if (val === null) return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  const normalized = window.location.pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

function renderNarrationText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#f3d487]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function App() {
  const [adminRoute, setAdminRoute] = useState<boolean>(isAdminPath);
  const [lang, setLang] = useState<Language>(readStoredLanguage);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => readStoredBool(STORAGE_SFX, true));
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() =>
    readStoredBool(STORAGE_MUSIC, true)
  );
  const [artMode, setArtMode] = useState<CardArtMode>(readStoredArtMode);
  const [cardTheme, setCardTheme] = useState<CardTheme>(readStoredCardTheme);
  const [showFooterCards, setShowFooterCards] = useState<boolean>(() =>
    readStoredBool(STORAGE_FOOTER_CARDS, true)
  );
  const [bestScore, setBestScore] = useState<number | null>(readStoredBestScore);

  const [gameState, setGameState] = useState<GameState>(() => createTitleGameState());
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [keyboardSelectedCardId, setKeyboardSelectedCardId] = useState<string | null>(null);
  const [keyboardActionFocus, setKeyboardActionFocus] = useState<'flee' | 'barehanded' | null>(null);
  const [touchSelectedCardId, setTouchSelectedCardId] = useState<string | null>(null);
  const [combatMode, setCombatMode] = useState<CombatMode>('weapon');
  const [isFleeing, setIsFleeing] = useState(false);
  const [battleNarration, setBattleNarration] = useState<BattleNarration | null>(null);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const fleeTimerRef = useRef<number | null>(null);
  const lastCardIdRef = useRef<string | null>(null);
  const preMuteRef = useRef<{ sfx: boolean; music: boolean }>({ sfx: true, music: true });

  const t = TRANSLATIONS[lang];

  const handleToggleMuteAll = useCallback(() => {
    if (sfxEnabled || musicEnabled) {
      preMuteRef.current = { sfx: sfxEnabled, music: musicEnabled };
      setSfxEnabled(false);
      setMusicEnabled(false);
    } else {
      const restore = preMuteRef.current;
      setSfxEnabled(restore.sfx || !restore.music ? restore.sfx : true);
      setMusicEnabled(restore.music || !restore.sfx ? restore.music : true);
      if (!restore.sfx && !restore.music) {
        setSfxEnabled(true);
        setMusicEnabled(true);
      }
    }
  }, [sfxEnabled, musicEnabled]);

  const cancelPendingFlee = useCallback(() => {
    if (fleeTimerRef.current !== null) {
      window.clearTimeout(fleeTimerRef.current);
      fleeTimerRef.current = null;
    }
    setIsFleeing(false);
  }, []);

  useEffect(() => {
    return () => {
      if (fleeTimerRef.current !== null) {
        window.clearTimeout(fleeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onPopState = () => setAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = adminRoute
      ? 'Teste de som — Penumbra'
      : 'Penumbra — Calabouço em Cartas';
  }, [adminRoute]);

  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
    try {
      localStorage.setItem(STORAGE_SFX, String(sfxEnabled));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [sfxEnabled]);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
    try {
      localStorage.setItem(STORAGE_MUSIC, String(musicEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [musicEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ART_MODE, artMode);
    } catch {
      // Ignore storage errors
    }
  }, [artMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CARD_THEME, cardTheme);
    } catch {
      // Ignore storage errors
    }
  }, [cardTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FOOTER_CARDS, String(showFooterCards));
    } catch {
      // Ignore storage errors
    }
  }, [showFooterCards]);

  useEffect(() => {
    if (adminRoute) {
      soundEngine.setMusicMode('silent');
    } else if (gameState.phase === 'TITLE') {
      soundEngine.setMusicMode('title');
    } else if (gameState.phase === 'PLAYING') {
      soundEngine.setMusicMode('dungeon');
    } else {
      soundEngine.setMusicMode('silent');
    }
  }, [adminRoute, gameState.phase]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  // Persist best official score when a run concludes
  useEffect(() => {
    if ((gameState.phase === 'VICTORY' || gameState.phase === 'DEFEAT') && gameState.score) {
      const total = gameState.score.total;
      if (bestScore === null || total > bestScore) {
        setBestScore(total);
        try {
          localStorage.setItem(STORAGE_BEST, String(total));
        } catch {
          // Ignore storage errors
        }
      }
    }
  }, [gameState.phase, gameState.score, bestScore]);

  const activePreviewCardId = isFleeing
    ? null
    : hoveredCardId ?? keyboardSelectedCardId ?? touchSelectedCardId;

  const activePreview = useMemo(() => {
    if (gameState.phase !== 'PLAYING' || !activePreviewCardId) {
      return null;
    }
    const card = gameState.room.find((c) => c.id === activePreviewCardId);
    if (!card) return null;
    return previewCardAction(gameState, card, combatMode);
  }, [gameState, activePreviewCardId, combatMode]);

  const handleStartNewRun = useCallback(() => {
    cancelPendingFlee();
    soundEngine.clearScheduled();
    setHoveredCardId(null);
    setKeyboardSelectedCardId(null);
    setKeyboardActionFocus(null);
    setTouchSelectedCardId(null);
    lastCardIdRef.current = null;
    setCombatMode('weapon');
    setBattleNarration(null);
    const freshState = startNewGame();
    setGameState(freshState);
    soundEngine.rotateAmbientForNewRun();
    soundEngine.playRoomTraversal(0);
    soundEngine.play('deal', 140);
    soundEngine.playRoomEntrance(freshState.room, 340);
  }, [cancelPendingFlee]);

  const handlePlayCard = useCallback(
    (cardId: string) => {
      if (gameState.phase !== 'PLAYING' || isFleeing) return;
      const card = gameState.room.find((c) => c.id === cardId);
      if (!card) return;

      const previousLord = findStrongestMonster(gameState.room);
      const preview = previewCardAction(gameState, card, combatMode);
      const nextState = playCardFromRoom(gameState, cardId, combatMode);

      setBattleNarration(
        buildCardActionNarration(card, {
          combatMode: preview.effectiveMode,
          potionWasted: preview.potionWasted,
        })
      );

      if (card.category === 'weapon') {
        soundEngine.playWeaponCard(card);
      } else if (card.category === 'potion') {
        soundEngine.playPotionCard(card, preview.potionWasted);
      } else {
        soundEngine.playMonsterBattleCard(card, preview.effectiveMode ?? 'barehanded');
      }

      // "Porrada!" lasts strictly for a single card: always snap back to Armed ("weapon")
      setCombatMode('weapon');

      if (nextState.phase === 'VICTORY') {
        soundEngine.play('victory', 320);
      } else if (nextState.phase === 'DEFEAT') {
        soundEngine.play('defeat', 320);
        if (card.category === 'monster') {
          soundEngine.playMonsterEntranceCard(card, 650);
        }
      } else if (nextState.turnNumber > gameState.turnNumber) {
        // Crossing into a new room: rotate ambient sound if elapsed, play traversal, deal, and strongest monster entrance
        soundEngine.rotateAmbientForRoom();
        soundEngine.playRoomTraversal(240);
        soundEngine.play('deal', 360);
        soundEngine.playRoomEntrance(nextState.room, 580);
      } else if (card.category === 'monster' && previousLord?.id === card.id) {
        // Defeated the room's strongest monster: the next "lord of the room" announces itself
        soundEngine.playRoomEntrance(nextState.room, 420);
      }

      setHoveredCardId(null);
      setKeyboardSelectedCardId(null);
      setKeyboardActionFocus(null);
      setTouchSelectedCardId(null);
      setGameState(nextState);
    },
    [gameState, combatMode, isFleeing]
  );

  const handleCardHoverStart = useCallback(
    (cardId: string) => {
      if (gameState.phase !== 'PLAYING' || isFleeing) return;
      setKeyboardSelectedCardId(null);
      setKeyboardActionFocus(null);
      lastCardIdRef.current = cardId;
      setHoveredCardId((current) => {
        if (current !== cardId) {
          const card = gameState.room.find((c) => c.id === cardId);
          if (card) {
            soundEngine.playCardHover(card);
          }
        }
        return cardId;
      });
    },
    [gameState.phase, gameState.room, isFleeing]
  );

  const handleCardInteraction = useCallback(
    (cardId: string) => {
      if (isFleeing) return;
      // On coarse pointer (touch devices), first tap selects for HP preview, second tap resolves
      const isTouchPrimary =
        typeof window !== 'undefined' &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches;

      if (isTouchPrimary && touchSelectedCardId !== cardId) {
        const card = gameState.room.find((c) => c.id === cardId);
        if (card) {
          soundEngine.playCardHover(card);
        }
        setTouchSelectedCardId(cardId);
        return;
      }

      handlePlayCard(cardId);
    },
    [touchSelectedCardId, handlePlayCard, isFleeing, gameState.room]
  );

  const handleFlee = useCallback(() => {
    if (!canFleeRoom(gameState) || isFleeing) return;
    cancelPendingFlee();
    soundEngine.clearScheduled();
    setHoveredCardId(null);
    setKeyboardSelectedCardId(null);
    setKeyboardActionFocus(null);
    setTouchSelectedCardId(null);
    setCombatMode('weapon');
    setIsFleeing(true);
    setBattleNarration(buildFleeNarration(gameState.room));

    // Start the ~5s flee audio immediately; room transitions after 3s while the final ~2s trail into the next room
    soundEngine.playFleeSequence();

    const stateSnapshot = gameState;
    fleeTimerRef.current = window.setTimeout(() => {
      fleeTimerRef.current = null;
      const nextState = fleeRoom(stateSnapshot);
      setIsFleeing(false);
      setGameState(nextState);
      soundEngine.rotateAmbientForRoom();
      soundEngine.play('deal', 0);
      // Let the remaining ~2s of the flee sound finish in the new room before the lord announces itself
      soundEngine.playRoomEntrance(nextState.room, FLEE_TAIL_MS);
    }, FLEE_TRANSITION_MS);
  }, [gameState, isFleeing, cancelPendingFlee]);

  // Full 2-row keyboard navigation:
  // ↑/↓ toggles between Room Cards and Action Buttons ((F)ugir ← → Lutar (D)esarmado)
  // ←/→ moves horizontally within the active row · Enter activates selection ·
  // 1–4 direct play · F flee · D/B barehanded · Escape clears modals & selection
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const targetEl = event.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }

      if (adminRoute) {
        return;
      }

      if (
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'm'
      ) {
        event.preventDefault();
        handleToggleMuteAll();
        return;
      }

      if (event.key === 'Escape') {
        setRulesOpen(false);
        setBestiaryOpen(false);
        setAboutOpen(false);
        setSettingsOpen(false);
        setTouchSelectedCardId(null);
        setKeyboardSelectedCardId(null);
        setKeyboardActionFocus(null);
        return;
      }
      if (rulesOpen || bestiaryOpen || aboutOpen || settingsOpen || isFleeing) {
        return;
      }

      // Title screen: <Enter> enters the dungeon
      if (gameState.phase === 'TITLE') {
        if (event.key === 'Enter' && !event.repeat) {
          const activeEl = document.activeElement as HTMLElement | null;
          if (activeEl instanceof HTMLButtonElement && Boolean(activeEl.closest('header'))) {
            return;
          }
          event.preventDefault();
          handleStartNewRun();
        }
        return;
      }

      // Game Over / Victory: <Enter> or <Space> starts a new run immediately
      if (gameState.phase === 'DEFEAT' || gameState.phase === 'VICTORY') {
        if (
          (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') &&
          !event.repeat
        ) {
          const activeEl = document.activeElement as HTMLElement | null;
          if (activeEl instanceof HTMLButtonElement && Boolean(activeEl.closest('header'))) {
            return;
          }
          event.preventDefault();
          handleStartNewRun();
        }
        return;
      }

      if (gameState.phase !== 'PLAYING') {
        return;
      }

      // ↑ / ↓ switches between Room Cards row and Bottom Actions row ((F)ugir ← → Lutar (D)esarmado)
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement !== document.body
        ) {
          document.activeElement.blur();
        }

        if (keyboardActionFocus !== null) {
          // Move from Actions row back to Cards row
          setKeyboardActionFocus(null);
          if (gameState.room.length > 0) {
            const remembered = lastCardIdRef.current
              ? gameState.room.find((c) => c.id === lastCardIdRef.current)
              : undefined;
            const targetCard = remembered ?? gameState.room[0];
            setHoveredCardId(null);
            setTouchSelectedCardId(null);
            setKeyboardSelectedCardId(targetCard.id);
            lastCardIdRef.current = targetCard.id;
            soundEngine.playCardHover(targetCard);
          }
        } else {
          // Move from Cards row (or idle) to Actions row
          const currentCardId = keyboardSelectedCardId ?? hoveredCardId;
          if (currentCardId) {
            lastCardIdRef.current = currentCardId;
          }
          setHoveredCardId(null);
          setTouchSelectedCardId(null);
          setKeyboardSelectedCardId(null);
          const initialAction: 'flee' | 'barehanded' = canFleeRoom(gameState)
            ? 'flee'
            : gameState.equippedWeapon
              ? 'barehanded'
              : 'flee';
          setKeyboardActionFocus(initialAction);
        }
        return;
      }

      // ← / → navigates within the active row:
      // - Actions row: ← = (F)ugir / (F)lee, → = Lutar (D)esarmado / (B)rawl
      // - Cards row: moves across room cards
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement !== document.body
        ) {
          document.activeElement.blur();
        }

        if (keyboardActionFocus !== null) {
          setKeyboardActionFocus(event.key === 'ArrowLeft' ? 'flee' : 'barehanded');
          return;
        }

        if (gameState.room.length === 0) return;
        const isForward = event.key === 'ArrowRight';
        const currentId = keyboardSelectedCardId ?? hoveredCardId;
        const currentIdx = currentId
          ? gameState.room.findIndex((c) => c.id === currentId)
          : -1;
        const nextIdx =
          currentIdx === -1
            ? isForward
              ? 0
              : gameState.room.length - 1
            : isForward
              ? (currentIdx + 1) % gameState.room.length
              : (currentIdx - 1 + gameState.room.length) % gameState.room.length;
        const nextCard = gameState.room[nextIdx];
        if (nextCard) {
          setHoveredCardId(null);
          setTouchSelectedCardId(null);
          setKeyboardSelectedCardId(nextCard.id);
          lastCardIdRef.current = nextCard.id;
          soundEngine.playCardHover(nextCard);
        }
        return;
      }

      if (event.key === 'Enter') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl instanceof HTMLButtonElement && Boolean(activeEl.closest('header'))) {
          return;
        }

        if (keyboardActionFocus === 'flee') {
          event.preventDefault();
          if (canFleeRoom(gameState)) {
            handleFlee();
          }
          return;
        }
        if (keyboardActionFocus === 'barehanded') {
          event.preventDefault();
          if (gameState.equippedWeapon) {
            setCombatMode((prev) => (prev === 'weapon' ? 'barehanded' : 'weapon'));
          }
          return;
        }

        const isHudButton =
          activeEl instanceof HTMLButtonElement && Boolean(activeEl.closest('[data-hud-dock]'));
        if (isHudButton) {
          return;
        }
        const selectedId = keyboardSelectedCardId ?? hoveredCardId ?? touchSelectedCardId;
        if (selectedId && gameState.room.some((c) => c.id === selectedId)) {
          event.preventDefault();
          handlePlayCard(selectedId);
        }
        return;
      }

      const key = event.key.toLowerCase();
      if ((key === 'b' || key === 'd') && gameState.equippedWeapon) {
        event.preventDefault();
        setCombatMode((prev) => (prev === 'weapon' ? 'barehanded' : 'weapon'));
        return;
      }
      if (key === 'f' && canFleeRoom(gameState)) {
        event.preventDefault();
        handleFlee();
        return;
      }
      if (['1', '2', '3', '4'].includes(key)) {
        const idx = Number(key) - 1;
        const target = gameState.roomSlots[idx];
        if (target) {
          event.preventDefault();
          handlePlayCard(target.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    adminRoute,
    rulesOpen,
    bestiaryOpen,
    aboutOpen,
    settingsOpen,
    gameState,
    isFleeing,
    keyboardSelectedCardId,
    keyboardActionFocus,
    hoveredCardId,
    touchSelectedCardId,
    handleFlee,
    handlePlayCard,
    handleStartNewRun,
    handleToggleMuteAll,
  ]);

  const fleeAllowed = canFleeRoom(gameState) && !isFleeing;

  const cardsNeededInRoom =
    gameState.dungeon.length === 0
      ? gameState.room.length
      : Math.max(1, 3 - gameState.cardsResolvedThisTurn);

  const lastDiscarded =
    gameState.discard.length > 0
      ? gameState.discard[gameState.discard.length - 1]
      : null;

  if (adminRoute) {
    return (
      <AdminSoundTestPage
        onBackToGame={() => {
          window.history.pushState({}, '', '/');
          setAdminRoute(false);
        }}
      />
    );
  }

  const roomStatusText = isFleeing
    ? t.fleeing
    : gameState.dungeon.length === 0
      ? t.finalRoomNote
      : `${cardsNeededInRoom} ${t.cardsToPlay}`;

  const isBarehandedActive = !gameState.equippedWeapon || combatMode === 'barehanded';

  return (
    <CardThemeContext.Provider value={cardTheme}>
      <div
        data-card-theme={cardTheme}
        className="dungeon-table-bg relative flex min-h-screen flex-col text-[#ebe3d2]"
      >
      <DynamicBackground
        phase={gameState.phase}
        artMode={artMode}
        room={gameState.room}
        turnNumber={gameState.turnNumber}
      />

      <TopBar
        t={t}
        lang={lang}
        phase={gameState.phase}
        sfxEnabled={sfxEnabled}
        musicEnabled={musicEnabled}
        artMode={artMode}
        cardTheme={cardTheme}
        showFooterCards={showFooterCards}
        turnNumber={gameState.turnNumber}
        roomStatusText={roomStatusText}
        dungeonCount={gameState.dungeon.length}
        discardCount={gameState.discard.length}
        onToggleLang={() => setLang((prev) => (prev === 'pt' ? 'en' : 'pt'))}
        onToggleSfx={() => setSfxEnabled((prev) => !prev)}
        onToggleMusic={() => setMusicEnabled((prev) => !prev)}
        onToggleFooterCards={() => setShowFooterCards((prev) => !prev)}
        onChangeArtMode={setArtMode}
        onChangeCardTheme={setCardTheme}
        onOpenRules={() => setRulesOpen(true)}
        onOpenBestiary={() => setBestiaryOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onPrimaryAction={handleStartNewRun}
        onGoTitle={() => {
          cancelPendingFlee();
          soundEngine.clearScheduled();
          setHoveredCardId(null);
          setKeyboardSelectedCardId(null);
          setKeyboardActionFocus(null);
          setTouchSelectedCardId(null);
          lastCardIdRef.current = null;
          setCombatMode('weapon');
          setBattleNarration(null);
          setGameState(createTitleGameState());
        }}
      />

      {gameState.phase === 'TITLE' ? (
        <div className="relative z-10 flex flex-1 flex-col">
          <TitleScreen
            t={t}
            lang={lang}
            artMode={artMode}
            bestScore={bestScore}
            onStart={handleStartNewRun}
          />
        </div>
      ) : (
        <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-between gap-4 px-3 py-3 sm:px-5 lg:py-4">
          {/* UPPER TABLE: [Subtle Dungeon Pile] — [Room 4 Cards] — [Subtle Discard Pile] */}
          <div className="my-auto grid grid-cols-1 items-center gap-4 lg:grid-cols-[76px_1fr_76px] xl:grid-cols-[88px_1fr_88px]">
            {/* Left subtle mini Dungeon pile (desktop) */}
            <aside
              aria-label={`${t.dungeon}: ${gameState.dungeon.length}`}
              title={`${t.dungeon}: ${gameState.dungeon.length} ${t.cardsLeft}`}
              className="hidden flex-col items-center opacity-60 transition-opacity hover:opacity-90 lg:flex"
            >
              <div className="relative h-[94px] w-[66px]">
                {gameState.dungeon.length > 0 ? (
                  <>
                    {gameState.dungeon.length > 10 && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 translate-x-1 translate-y-1 rounded-[4px] border border-[#c89b3c]/25 bg-[#121417]"
                      />
                    )}
                    <CardArtwork
                      imagePath="/assets/cards/svg_n/card_back.svg"
                      artMode={artMode}
                      alt={t.dungeon}
                      className="relative z-10 h-full w-full rounded-[4px] object-cover shadow-md"
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-[4px] border border-dashed border-[#eae2d0]/18 text-[10px] text-[#7a7062]">
                    0
                  </div>
                )}
              </div>
              <span className="font-mono-num mt-1.5 text-[10px] tracking-wider text-[#b7ad9a]">
                {gameState.dungeon.length}
              </span>
            </aside>

            {/* Center Arena: The Room (4 fixed slots so remaining cards never shift) */}
            <section className="flex flex-col items-center">
              <div
                className={`grid w-full max-w-[840px] grid-cols-2 gap-3 transition-opacity duration-500 sm:grid-cols-4 sm:gap-4 ${
                  isFleeing ? 'pointer-events-none opacity-45' : 'opacity-100'
                }`}
              >
                {gameState.roomSlots.map((card, slotIdx) => {
                  const isSelected = card !== null && activePreviewCardId === card.id;
                  return (
                    <div
                      key={`room-slot-${slotIdx}`}
                      className="relative aspect-[5/7.2] min-h-[215px] w-full sm:min-h-[260px]"
                    >
                      <AnimatePresence mode="wait">
                        {card ? (
                          <PlayingCard
                            key={card.id}
                            card={card}
                            lang={lang}
                            t={t}
                            artMode={artMode}
                            index={slotIdx}
                            isSelected={isSelected}
                            preview={isSelected ? activePreview : null}
                            interactive={gameState.phase === 'PLAYING' && !isFleeing}
                            onHoverStart={() => handleCardHoverStart(card.id)}
                            onHoverEnd={() =>
                              setHoveredCardId((current) =>
                                current === card.id ? null : current
                              )
                            }
                            onClick={() => handleCardInteraction(card.id)}
                          />
                        ) : (
                          <div
                            key={`empty-slot-${slotIdx}`}
                            aria-hidden="true"
                            className="h-full w-full rounded-[6px] border border-dashed border-[#eae2d0]/8 bg-[#0e1013]/20"
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Mobile 2-tap explicit confirmation bar when a card is inspected */}
              {touchSelectedCardId && activePreview && !isFleeing && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex w-full max-w-[840px] items-center justify-between gap-3 rounded-[4px] border border-[#c89b3c]/50 bg-[#1a1d22] px-3.5 py-2.5 sm:hidden"
                >
                  <span className="truncate text-xs text-[#e7decb]">
                    {activePreview.card.name[lang]} · HP {activePreview.currentHp} →{' '}
                    {activePreview.nextHp}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlayCard(touchSelectedCardId)}
                    className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#c89b3c] px-3.5 py-2 text-xs font-semibold text-[#13110e] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{t.confirmAction}</span>
                  </button>
                </motion.div>
              )}
            </section>

            {/* Right subtle mini Discard pile (desktop) */}
            <aside
              aria-label={`${t.discard}: ${gameState.discard.length}`}
              title={
                lastDiscarded
                  ? `${t.discard} (${gameState.discard.length}): ${lastDiscarded.rankLabel}${getSuitSymbol(lastDiscarded.suit)} ${lastDiscarded.name[lang]}`
                  : `${t.discard}: 0`
              }
              className="hidden flex-col items-center opacity-50 transition-opacity hover:opacity-80 lg:flex"
            >
              <div className="relative h-[94px] w-[66px]">
                {gameState.discard.length > 0 ? (
                  <CardArtwork
                    imagePath="/assets/cards/svg_n/card_back.svg"
                    artMode={artMode}
                    alt={t.discard}
                    className="h-full w-full rounded-[4px] object-cover grayscale-[40%] shadow-sm"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-[4px] border border-dashed border-[#eae2d0]/14 text-[10px] text-[#6f6659]">
                    0
                  </div>
                )}
              </div>
              <span className="font-mono-num mt-1.5 text-[10px] tracking-wider text-[#9b9180]">
                {gameState.discard.length}
              </span>
            </aside>
          </div>

          {/* MID-TABLE NARRATION: live action / combat / rescue / flee phrase between the cards and the personal base */}
          <div
            aria-live="polite"
            className="mx-auto flex min-h-[38px] w-full max-w-[840px] items-center justify-center px-2 text-center sm:min-h-[42px]"
          >
            <AnimatePresence mode="wait">
              {battleNarration && (
                <motion.p
                  key={battleNarration.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-[5px] border border-[#eae2d0]/12 bg-[#0d0f13]/68 px-4 py-1.5 text-sm leading-snug text-[#ece3d1] shadow-sm backdrop-blur-xs sm:text-[15px]"
                >
                  {renderNarrationText(battleNarration.text[lang])}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* LOWER TABLE: Squeezed unified row (~12-15% side margins) — [HP] | [Weapon + Slain] | [🏃🏼‍♂️ / 👊🏼] */}
          <div
            data-hud-dock
            className="mx-auto flex w-full max-w-[880px] flex-nowrap items-stretch gap-2 overflow-x-auto rounded-[6px] border border-[#eae2d0]/12 bg-[#16191d]/92 p-2 backdrop-blur-xs sm:gap-2.5 sm:p-2.5 md:w-[80%] lg:w-[74%]"
          >
            {/* 1. HP + Live Forecast Panel */}
            <LifeForecastPanel
              hp={gameState.hp}
              maxHp={gameState.maxHp}
              potionUsedThisTurn={gameState.potionUsedThisTurn}
              preview={activePreview}
              lang={lang}
              t={t}
            />

            <div aria-hidden="true" className="w-px shrink-0 bg-[#eae2d0]/10" />

            {/* 2. Equipped Weapon + Slain Monsters */}
            <EquipmentZone
              equippedWeapon={gameState.equippedWeapon}
              slainStack={gameState.slainStack}
              artMode={artMode}
              lang={lang}
              t={t}
            />

            <div aria-hidden="true" className="w-px shrink-0 bg-[#eae2d0]/10" />

            {/* 3. Side-by-side action buttons: (F)ugir (🏃🏼‍♂️) ← → Lutar (D)esarmado (👊🏼) */}
            <div className="flex shrink-0 items-stretch gap-1.5">
              <button
                type="button"
                disabled={!fleeAllowed}
                onClick={handleFlee}
                onMouseEnter={() => setKeyboardActionFocus(null)}
                title={t.fleeActionAlt}
                aria-label={t.fleeActionAlt}
                className={`flex w-[48px] items-center justify-center rounded-[5px] border transition-all sm:w-[54px] ${
                  isFleeing
                    ? 'border-[#c89b3c]/70 bg-[#262118] opacity-90 cursor-wait'
                    : fleeAllowed
                      ? 'border-[#eae2d0]/28 bg-[#1d2127] hover:border-[#c89b3c] hover:bg-[#252a32] cursor-pointer'
                      : 'border-[#eae2d0]/10 bg-[#121417]/70 opacity-35 cursor-not-allowed'
                } ${
                  keyboardActionFocus === 'flee'
                    ? 'ring-2 ring-[#e0bd72] border-[#e0bd72] opacity-100'
                    : ''
                }`}
              >
                <span aria-hidden="true" className="text-xl leading-none sm:text-2xl">
                  🏃🏼‍♂️
                </span>
              </button>

              <button
                type="button"
                disabled={!gameState.equippedWeapon || isFleeing}
                aria-pressed={combatMode === 'barehanded'}
                onClick={() =>
                  setCombatMode((prev) => (prev === 'weapon' ? 'barehanded' : 'weapon'))
                }
                onMouseEnter={() => setKeyboardActionFocus(null)}
                title={t.barehandedActionAlt}
                aria-label={t.barehandedActionAlt}
                className={`flex w-[48px] items-center justify-center rounded-[5px] border transition-all sm:w-[54px] ${
                  !gameState.equippedWeapon || isFleeing
                    ? 'border-[#eae2d0]/12 bg-[#14171b] opacity-40 cursor-not-allowed'
                    : isBarehandedActive
                      ? 'border-[#dc2626]/85 bg-[#7f1d1d]/90 shadow-inner ring-1 ring-[#ef4444]/50 hover:bg-[#991b1b] cursor-pointer'
                      : 'border-[#c89b3c]/45 bg-[#1e2228] opacity-80 hover:border-[#dc2626]/75 hover:bg-[#2a1c1e] hover:opacity-100 cursor-pointer'
                } ${
                  keyboardActionFocus === 'barehanded'
                    ? 'ring-2 ring-[#e0bd72] border-[#e0bd72] opacity-100'
                    : ''
                }`}
              >
                <span aria-hidden="true" className="text-xl leading-none sm:text-2xl">
                  👊🏼
                </span>
              </button>
            </div>
          </div>

          {showFooterCards && <FooterCardTracker state={gameState} lang={lang} />}
        </main>
      )}

      <RulesModal open={rulesOpen} t={t} onClose={() => setRulesOpen(false)} />
      <BestiaryModal
        open={bestiaryOpen}
        lang={lang}
        artMode={artMode}
        t={t}
        onClose={() => setBestiaryOpen(false)}
      />
      <AboutModal open={aboutOpen} t={t} onClose={() => setAboutOpen(false)} />
      <SettingsModal open={settingsOpen} t={t} onClose={() => setSettingsOpen(false)} />
        <EndGameOverlay
          state={gameState}
          lang={lang}
          artMode={artMode}
          t={t}
          bestScore={bestScore}
          onPlayAgain={handleStartNewRun}
        />
      </div>
    </CardThemeContext.Provider>
  );
}
