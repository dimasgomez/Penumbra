import { CardArtMode, CardTheme, ScoundrelCard, Suit } from './types';

/**
 * Extracts the stem name from a card image path, e.g.:
 * "/assets/cards/svg_n/monster_dragon.svg" -> "monster_dragon"
 */
export function getCardArtStem(imagePath: string): string {
  const filename = imagePath.split('/').pop() ?? imagePath;
  return filename.replace(/\.(svg|png|jpe?g|webp)$/i, '');
}

export function getSuitSuffix(suit: Suit): 'c' | 's' | 'd' | 'h' {
  switch (suit) {
    case 'clubs':
      return 'c';
    case 'spades':
      return 's';
    case 'diamonds':
      return 'd';
    case 'hearts':
      return 'h';
  }
}

export function getSvgFolderForTheme(theme: CardTheme = 'night'): string {
  return theme === 'day' ? '/assets/cards/svg_d' : '/assets/cards/svg_n';
}

/**
 * Returns ordered candidate image URLs for a card in the active art mode and card theme.
 * - 'svg': always uses /assets/cards/svg_n/<stem>.svg (night) or /assets/cards/svg_d/<stem>.svg (day)
 * - 'ilustra': tries ilustra PNGs (_c/_s or potion_<val> -> generic), then falls back to svg_n / svg_d
 * - 'foto': tries foto images (.png/.jpg/.webp), falls back to ilustra PNGs, then svg_n / svg_d
 */
export function getCardArtCandidates(
  imagePath: string,
  mode: CardArtMode,
  options?: { suit?: Suit; isMonster?: boolean; cardValue?: number; theme?: CardTheme }
): string[] {
  const stem = getCardArtStem(imagePath);
  const svgFallback = `${getSvgFolderForTheme(options?.theme)}/${stem}.svg`;

  if (mode === 'svg') {
    return [svgFallback];
  }

  const isSuitedMonster =
    Boolean(options?.isMonster) &&
    Boolean(options?.suit) &&
    (options?.suit === 'clubs' || options?.suit === 'spades');
  const suffix = isSuitedMonster && options?.suit ? getSuitSuffix(options.suit) : null;

  const isValuedPotion =
    options?.suit === 'hearts' &&
    typeof options?.cardValue === 'number' &&
    Number.isFinite(options.cardValue);

  const forFolder = (folder: string, extensions: readonly string[] = ['.png']): string[] => {
    const expand = (baseName: string) => extensions.map((ext) => `${folder}/${baseName}${ext}`);

    if (suffix) {
      return [...expand(`${stem}_${suffix}`), ...expand(stem)];
    }
    if (isValuedPotion && options?.cardValue !== undefined) {
      const val = options.cardValue;
      const list = [...expand(`potion_${val}`)];
      if (val < 10) {
        list.push(...expand(`potion_0${val}`));
      }
      list.push(...expand(stem));
      return list;
    }
    return expand(stem);
  };

  if (mode === 'foto') {
    return [
      ...forFolder('/assets/cards/foto', ['.png', '.jpg', '.jpeg', '.webp']),
      ...forFolder('/assets/cards/ilustra', ['.png']),
      svgFallback,
    ];
  }

  return [...forFolder('/assets/cards/ilustra', ['.png']), svgFallback];
}

/**
 * Returns ONLY raster candidates (no SVG fallback) for expanded room backgrounds
 * in 'ilustra' or 'foto' mode. Supports both suited monsters and valued potion cards (e.g. prisoners 6♥–10♥).
 */
export function getCardBackdropCandidates(
  card: ScoundrelCard,
  mode: CardArtMode = 'ilustra'
): string[] {
  const stem = getCardArtStem(card.imagePath);

  const forFolder = (folder: string, extensions: readonly string[]): string[] => {
    const expand = (baseName: string) => extensions.map((ext) => `${folder}/${baseName}${ext}`);

    if (card.category === 'monster') {
      const suffix = getSuitSuffix(card.suit);
      return [...expand(`${stem}_${suffix}`), ...expand(stem)];
    }

    if (card.suit === 'hearts') {
      const val = card.value;
      const list = [...expand(`potion_${val}`)];
      if (val < 10) {
        list.push(...expand(`potion_0${val}`));
      }
      list.push(...expand(stem));
      return list;
    }

    return expand(stem);
  };

  const ilustraCandidates = forFolder('/assets/cards/ilustra', ['.png']);

  if (mode === 'foto') {
    return [
      ...forFolder('/assets/cards/foto', ['.png', '.jpg', '.jpeg', '.webp']),
      ...ilustraCandidates,
    ];
  }

  return ilustraCandidates;
}

export function getMonsterBackdropCandidates(
  card: ScoundrelCard,
  mode: CardArtMode = 'ilustra'
): string[] {
  return getCardBackdropCandidates(card, mode);
}

/**
 * Picks up to `limit` most important (highest-value) monsters from the room.
 * Ties prefer Spades (♠) after or before Clubs (♣) deterministically:
 * highest value first; on equal value, Clubs (♣) left / Spades (♠) right.
 */
export function findTopMonsters(cards: readonly ScoundrelCard[], limit = 2): ScoundrelCard[] {
  return cards
    .filter((c) => c.category === 'monster')
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      if (a.suit === b.suit) return 0;
      return a.suit === 'spades' ? -1 : 1;
    })
    .slice(0, limit);
}

/**
 * Helper to resolve card art candidates directly from a ScoundrelCard instance.
 */
export function getCandidatesForCard(
  card: ScoundrelCard,
  mode: CardArtMode,
  theme: CardTheme = 'night'
): string[] {
  return getCardArtCandidates(card.imagePath, mode, {
    suit: card.suit,
    isMonster: card.category === 'monster',
    cardValue: card.value,
    theme,
  });
}

// Lightweight runtime image existence cache so dynamic backgrounds & fallbacks never flicker
const imageCheckCache = new Map<string, Promise<boolean>>();

export function checkImageExists(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  const existing = imageCheckCache.get(url);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = url;
  });

  imageCheckCache.set(url, promise);
  return promise;
}

export async function resolveFirstExistingImage(candidates: readonly string[]): Promise<string | null> {
  for (const url of candidates) {
    const ok = await checkImageExists(url);
    if (ok) return url;
  }
  return null;
}

const BG_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;
const BG_VIDEO_EXTENSIONS = ['.mp4', '.webm'] as const;
const OPENING_VIDEO_RE = /^(?:open_bg|bg_open)(?:_\d+)?\.(?:mp4|webm|mov)$/i;
const OPENING_IMAGE_RE = /^(?:open_bg|bg_open)(?:_\d+)?\.(?:jpe?g|png|webp)$/i;
const DUNGEON_BG_IMAGE_RE = /^bg_\d+\.(?:jpe?g|png|webp)$/i;

let cachedBgIndex: Promise<string[] | null> | null = null;
let cachedOpeningMedia: Promise<{ videos: string[]; images: string[] }> | null = null;
let cachedFallbackBgs: Promise<string[]> | null = null;

function encodeBgUrl(relPath: string): string {
  return `/assets/bg/${relPath
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')}`;
}

/**
 * Fetches /assets/bg/_index.json generated by Vite (dev & build) for zero-404 background discovery.
 */
function fetchBgAutoIndex(): Promise<string[] | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedBgIndex) return cachedBgIndex;

  cachedBgIndex = (async () => {
    try {
      const response = await fetch('/assets/bg/_index.json', { cache: 'no-cache' });
      if (!response.ok) return null;
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) return null;
      const data = (await response.json()) as { files?: unknown };
      if (!Array.isArray(data?.files)) return null;
      return data.files.filter((f): f is string => typeof f === 'string');
    } catch {
      return null;
    }
  })();

  return cachedBgIndex;
}

async function checkVideoExists(url: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const response = await fetch(url, {
      headers: { Range: 'bytes=0-31' },
    });
    if (!response.ok) return false;
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (
      contentType.includes('text/html') ||
      contentType.includes('application/json') ||
      contentType.includes('javascript')
    ) {
      return false;
    }
    return contentType.includes('video') || contentType.includes('octet-stream');
  } catch {
    return false;
  }
}

/**
 * Discovers all available opening screen videos (open_bg.mp4, open_bg_01.mp4, open_bg_02.mp4, ...)
 * and fallback opening images (open_bg_01.jpg, open_bg_02.jpg, bg_open.jpg, ...) in /assets/bg/.
 */
export function discoverOpeningBackgrounds(
  maxSlots = 12
): Promise<{ videos: string[]; images: string[] }> {
  if (cachedOpeningMedia) return cachedOpeningMedia;

  cachedOpeningMedia = (async () => {
    const indexedFiles = await fetchBgAutoIndex();
    if (indexedFiles !== null) {
      const videos: string[] = [];
      const images: string[] = [];
      for (const relPath of indexedFiles) {
        const baseName = relPath.split('/').pop() ?? relPath;
        if (OPENING_VIDEO_RE.test(baseName)) {
          videos.push(encodeBgUrl(relPath));
        } else if (OPENING_IMAGE_RE.test(baseName)) {
          images.push(encodeBgUrl(relPath));
        }
      }
      return { videos, images };
    }

    // Fallback probing when _index.json is unavailable (e.g. static host without Vite plugin)
    const videos: string[] = [];
    for (const ext of BG_VIDEO_EXTENSIONS) {
      const baseUrl = `/assets/bg/open_bg${ext}`;
      if (await checkVideoExists(baseUrl)) {
        videos.push(baseUrl);
      }
    }
    let consecutiveVideoMisses = 0;
    for (let i = 1; i <= maxSlots; i++) {
      const padded = String(i).padStart(2, '0');
      let foundInSlot = false;
      for (const ext of BG_VIDEO_EXTENSIONS) {
        const url = `/assets/bg/open_bg_${padded}${ext}`;
        if (await checkVideoExists(url)) {
          videos.push(url);
          foundInSlot = true;
          break;
        }
      }
      if (foundInSlot) {
        consecutiveVideoMisses = 0;
      } else {
        consecutiveVideoMisses += 1;
        if (consecutiveVideoMisses >= 2 && i >= 2) break;
      }
    }

    const images: string[] = [];
    for (const prefix of ['open_bg', 'bg_open']) {
      const hit = await resolveFirstExistingImage(
        BG_IMAGE_EXTENSIONS.map((ext) => `/assets/bg/${prefix}${ext}`)
      );
      if (hit) images.push(hit);
    }
    let consecutiveImageMisses = 0;
    for (let i = 1; i <= maxSlots; i++) {
      const padded = String(i).padStart(2, '0');
      const candidates = [
        ...BG_IMAGE_EXTENSIONS.map((ext) => `/assets/bg/open_bg_${padded}${ext}`),
        ...BG_IMAGE_EXTENSIONS.map((ext) => `/assets/bg/bg_open_${padded}${ext}`),
      ];
      const hit = await resolveFirstExistingImage(candidates);
      if (hit) {
        images.push(hit);
        consecutiveImageMisses = 0;
      } else {
        consecutiveImageMisses += 1;
        if (consecutiveImageMisses >= 2 && i >= 2) break;
      }
    }

    return { videos, images };
  })();

  return cachedOpeningMedia;
}

/**
 * Discovers numbered dungeon fallback background images in /assets/bg/:
 * bg_01.{jpg,jpeg,png,webp}, bg_02.*, ...
 */
export function discoverDungeonFallbackBgs(maxSlots = 16): Promise<string[]> {
  if (cachedFallbackBgs) return cachedFallbackBgs;

  cachedFallbackBgs = (async () => {
    const indexedFiles = await fetchBgAutoIndex();
    if (indexedFiles !== null) {
      return indexedFiles
        .filter((relPath) => {
          const baseName = relPath.split('/').pop() ?? relPath;
          return DUNGEON_BG_IMAGE_RE.test(baseName);
        })
        .map((relPath) => encodeBgUrl(relPath));
    }

    const found: string[] = [];
    let consecutiveMisses = 0;

    for (let i = 1; i <= maxSlots; i++) {
      const padded = String(i).padStart(2, '0');
      const candidates = BG_IMAGE_EXTENSIONS.map((ext) => `/assets/bg/bg_${padded}${ext}`);
      const hit = await resolveFirstExistingImage(candidates);
      if (hit) {
        found.push(hit);
        consecutiveMisses = 0;
      } else {
        consecutiveMisses += 1;
        if (consecutiveMisses >= 2 && i >= 2) {
          break;
        }
      }
    }

    return found;
  })();

  return cachedFallbackBgs;
}
