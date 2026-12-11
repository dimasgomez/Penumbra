import { useEffect, useState } from 'react';
import { useCardTheme } from '../context/CardThemeContext';
import { getCardArtCandidates } from '../engine/cardArt';
import { CardArtMode, Suit } from '../engine/types';

interface CardArtworkProps {
  imagePath: string;
  artMode: CardArtMode;
  alt: string;
  suit?: Suit;
  isMonster?: boolean;
  cardValue?: number;
  className?: string;
  fallback?: React.ReactNode;
}

/**
 * Renders a card illustration with automatic mode resolution (svg | ilustra)
 * and theme-aware vector selection (svg_n for Night Mode, svg_d for Day Mode).
 */
export function CardArtwork({
  imagePath,
  artMode,
  alt,
  suit,
  isMonster,
  cardValue,
  className,
  fallback = null,
}: CardArtworkProps) {
  const cardTheme = useCardTheme();
  const candidates = getCardArtCandidates(imagePath, artMode, {
    suit,
    isMonster,
    cardValue,
    theme: cardTheme,
  });
  const candidatesKey = candidates.join('|');
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidatesKey]);

  const activeSrc = candidates[candidateIdx];

  if (!activeSrc) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setCandidateIdx((prev) => prev + 1)}
      className={className}
    />
  );
}
