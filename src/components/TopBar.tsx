import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Globe,
  Home,
  Image as ImageIcon,
  Info,
  ListChecks,
  Menu,
  Music,
  RotateCcw,
  ScrollText,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CardArtMode, CardTheme, GamePhase, Language } from '../engine/types';
import { Translations } from '../i18n/translations';

interface TopBarProps {
  t: Translations;
  lang: Language;
  phase: GamePhase;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  artMode: CardArtMode;
  cardTheme: CardTheme;
  showFooterCards: boolean;
  turnNumber: number;
  roomStatusText: string;
  dungeonCount: number;
  discardCount: number;
  onToggleLang: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleFooterCards: () => void;
  onChangeArtMode: (mode: CardArtMode) => void;
  onChangeCardTheme: (theme: CardTheme) => void;
  onOpenRules: () => void;
  onOpenBestiary: () => void;
  onOpenAbout: () => void;
  onOpenSettings: () => void;
  onPrimaryAction: () => void;
  onGoTitle: () => void;
}

export function TopBar({
  t,
  lang,
  phase,
  sfxEnabled,
  musicEnabled,
  artMode,
  cardTheme,
  showFooterCards,
  turnNumber,
  roomStatusText,
  dungeonCount,
  discardCount,
  onToggleLang,
  onToggleSfx,
  onToggleMusic,
  onToggleFooterCards,
  onChangeArtMode,
  onChangeCardTheme,
  onOpenRules,
  onOpenBestiary,
  onOpenAbout,
  onOpenSettings,
  onPrimaryAction,
  onGoTitle,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const runAndClose = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  const artModes: { id: CardArtMode; label: string }[] = [
    { id: 'svg', label: t.artModeSvg },
    { id: 'ilustra', label: t.artModeIlustra },
    { id: 'foto', label: t.artModeFoto },
  ];

  const isTitle = phase === 'TITLE';

  return (
    <header
      className={
        isTitle
          ? 'pointer-events-none fixed inset-x-0 top-0 z-40'
          : 'relative z-40 w-full'
      }
    >
      <div
        className={`mx-auto flex max-w-[1360px] items-center gap-3 px-3 sm:px-5 ${
          isTitle ? 'justify-end pt-3 sm:pt-4' : 'justify-between pt-2.5 pb-1'
        }`}
      >
        {/* Gameplay single-line room progress (left, bannerless) */}
        {!isTitle && (
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto text-[11px] text-[#c7beab] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] sm:gap-2.5 sm:text-xs">
            <span className="font-display font-semibold tracking-wider text-[#f3ead8] whitespace-nowrap shrink-0">
              {t.turn} {turnNumber}
            </span>
            <span aria-hidden="true" className="text-[#786f61] shrink-0">|</span>
            <span className="font-mono-num text-[#dfd5c2] whitespace-nowrap shrink-0">
              {roomStatusText}
            </span>
            <span aria-hidden="true" className="text-[#786f61] shrink-0">|</span>
            <span className="font-mono-num text-[#e0bd72] whitespace-nowrap shrink-0">
              {t.dungeon} {dungeonCount} {t.cardsLeft}
            </span>
            <span aria-hidden="true" className="text-[#786f61] shrink-0">|</span>
            <span className="font-mono-num text-[#c2b8a6] whitespace-nowrap shrink-0">
              {t.discard} {discardCount} {t.cardsLeft}
            </span>
          </div>
        )}

        {/* Right: Hamburger menu button + right-aligned dropdown */}
        <div
          ref={menuContainerRef}
          className="pointer-events-auto relative flex items-center shrink-0"
        >
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={t.navMenu}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#eae2d0]/18 bg-[#121519]/85 text-[#e5dcc8] shadow-md backdrop-blur-xs transition-colors hover:border-[#c89b3c]/70 hover:text-[#e0bd72] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c89b3c] shrink-0 cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {/* Compact Dropdown Menu anchored to the right */}
          {menuOpen && (
            <div
              role="menu"
              aria-label={t.navMenu}
              className="absolute top-full right-0 mt-2 w-76 max-w-[calc(100vw-1.5rem)] rounded-[6px] border border-[#c89b3c]/35 bg-[#15181d] p-1.5 shadow-2xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onPrimaryAction)}
                className="flex w-full items-center gap-2.5 rounded-[4px] bg-[#c89b3c]/16 px-3 py-2 text-left text-xs font-semibold text-[#f3d48c] transition-colors hover:bg-[#c89b3c] hover:text-[#14110e] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>{isTitle ? t.startRun : t.newRun}</span>
              </button>

              {!isTitle && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onGoTitle)}
                  className="mt-0.5 flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5 shrink-0 text-[#a89e8c]" />
                  <span>{t.navHome}</span>
                </button>
              )}

              <div className="my-1.5 border-t border-[#eae2d0]/10" />

              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onOpenRules)}
                className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <ScrollText className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                <span>{t.navRules}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onOpenBestiary)}
                className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                <span>{t.navBestiary}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onOpenAbout)}
                className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <Info className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                <span>{t.navAbout}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onOpenSettings)}
                className="flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <span aria-hidden="true" className="w-3.5 text-center text-sm leading-none text-[#c89b3c]">
                  &#9881;
                </span>
                <span>{t.navSettings}</span>
              </button>

              <div className="my-1.5 border-t border-[#eae2d0]/10" />

              {/* Card Art Mode selector (Vetor / Ilustração / Fotografia) */}
              <div className="px-2.5 py-1.5">
                <div className="mb-1.5 flex items-center gap-2 text-[11px] text-[#a89e8c]">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                  <span>{t.navCardArt}</span>
                </div>
                <div
                  role="group"
                  aria-label={t.navCardArt}
                  className="grid grid-cols-3 gap-1 rounded-[4px] border border-[#eae2d0]/12 bg-[#101215] p-1"
                >
                  {artModes.map((item) => {
                    const active = artMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeArtMode(item.id)}
                        className={`rounded-[3px] px-1 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#c89b3c] text-[#14110e]'
                            : 'text-[#bdb29f] hover:text-[#f6efe0]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Theme toggle: Modo Noturno 🌙 (default) / Modo Diurno ☀️ */}
              <div className="px-2.5 pt-1 pb-1.5">
                <div
                  role="group"
                  aria-label={t.navCardTheme}
                  className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#eae2d0]/12 bg-[#101215] p-1"
                >
                  <button
                    type="button"
                    aria-pressed={cardTheme === 'night'}
                    onClick={() => onChangeCardTheme('night')}
                    className={`rounded-[3px] px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      cardTheme === 'night'
                        ? 'bg-[#c89b3c] text-[#14110e]'
                        : 'text-[#bdb29f] hover:text-[#f6efe0]'
                    }`}
                  >
                    {t.themeNight}
                  </button>
                  <button
                    type="button"
                    aria-pressed={cardTheme === 'day'}
                    onClick={() => onChangeCardTheme('day')}
                    className={`rounded-[3px] px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      cardTheme === 'day'
                        ? 'bg-[#c89b3c] text-[#14110e]'
                        : 'text-[#bdb29f] hover:text-[#f6efe0]'
                    }`}
                  >
                    {t.themeDay}
                  </button>
                </div>
              </div>

              <div className="my-1.5 border-t border-[#eae2d0]/10" />

              {/* Debug footer card list toggle */}
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={showFooterCards}
                onClick={onToggleFooterCards}
                className="flex w-full items-center justify-between gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ListChecks
                    className={`h-3.5 w-3.5 shrink-0 ${
                      showFooterCards ? 'text-[#c89b3c]' : 'text-[#8f8574] opacity-50'
                    }`}
                  />
                  <span>{t.navFooterCards}</span>
                </span>
                <span className="font-mono-num text-[10px] text-[#a89e8c]">
                  {showFooterCards ? 'ON' : 'OFF'}
                </span>
              </button>

              <div className="my-1.5 border-t border-[#eae2d0]/10" />

              {/* Separate Sound (SFX) & Music toggles (also toggled via M key) */}
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={sfxEnabled}
                onClick={onToggleSfx}
                className="flex w-full items-center justify-between gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  {sfxEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#8f8574]" />
                  )}
                  <span>{sfxEnabled ? t.navSoundOn : t.navSoundOff}</span>
                </span>
                <span className="font-mono-num text-[10px] text-[#a89e8c]">
                  {sfxEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={musicEnabled}
                onClick={onToggleMusic}
                className="flex w-full items-center justify-between gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Music
                    className={`h-3.5 w-3.5 shrink-0 ${
                      musicEnabled ? 'text-[#c89b3c]' : 'text-[#8f8574] opacity-50'
                    }`}
                  />
                  <span>{musicEnabled ? t.navMusicOn : t.navMusicOff}</span>
                </span>
                <span className="font-mono-num text-[10px] text-[#a89e8c]">
                  {musicEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={onToggleLang}
                className="flex w-full items-center justify-between gap-2.5 rounded-[4px] px-3 py-2 text-left text-xs text-[#d6cdb9] transition-colors hover:bg-[#20242b] hover:text-[#f6efe0] whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-[#c89b3c]" />
                  <span>{t.navLanguage}</span>
                </span>
                <span className="font-mono-num text-[11px] text-[#e0bd72]">
                  {lang === 'pt' ? 'PT / EN' : 'EN / PT'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
