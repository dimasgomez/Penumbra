import { getSuitSymbol } from '../engine/bestiary';
import { CardArtMode, Language, ScoundrelCard } from '../engine/types';
import { Translations } from '../i18n/translations';
import { CardArtwork } from './CardArtwork';

interface EquipmentZoneProps {
  equippedWeapon: ScoundrelCard | null;
  slainStack: ScoundrelCard[];
  artMode: CardArtMode;
  lang: Language;
  t: Translations;
}

export function EquipmentZone({
  equippedWeapon,
  slainStack,
  artMode,
  lang,
  t,
}: EquipmentZoneProps) {
  const lastSlain = slainStack.length > 0 ? slainStack[slainStack.length - 1] : null;

  return (
    <section className="flex min-w-[220px] flex-1 items-center gap-2.5 px-0.5">
      {/* Compact Equipped Weapon or Unarmed Fist card */}
      <div className="shrink-0">
        {equippedWeapon ? (
          <div className="parchment-card engraved-frame relative flex h-[104px] w-[76px] flex-col justify-between rounded-[4px] p-1.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0.5 rounded-[3px] border border-[var(--card-inner-border-weapon)]"
            />
            <div className="relative z-10 flex items-center justify-between text-[var(--card-suit-red)]">
              <span className="font-display text-sm font-bold leading-none">
                {equippedWeapon.rankLabel}
              </span>
              <span className="text-xs leading-none">♦</span>
            </div>
            <CardArtwork
              imagePath={equippedWeapon.imagePath}
              artMode={artMode}
              suit={equippedWeapon.suit}
              alt={equippedWeapon.name[lang]}
              className={`relative z-10 mx-auto h-11 w-11 ${
                artMode === 'svg' ? 'object-contain' : 'rounded-[2px] object-cover'
              }`}
            />
            <div className="relative z-10 border-t border-[var(--card-divider)] pt-0.5">
              <p className="font-display truncate text-[8px] font-bold text-[var(--card-ink-strong)]">
                {equippedWeapon.name[lang]}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex h-[104px] w-[76px] flex-col justify-between rounded-[4px] border border-[var(--card-unarmed-border)] bg-[var(--card-unarmed-bg)] p-1.5 text-[var(--card-ink-strong)] shadow-md">
            <div className="flex items-center justify-between">
              <span className="font-mono-num text-sm font-bold leading-none">0</span>
              <span className="text-[10px] text-[var(--card-ink-muted)]">—</span>
            </div>
            <CardArtwork
              imagePath="/assets/cards/svg_n/unarmed_fist.svg"
              artMode={artMode}
              alt={t.weaponUnarmed}
              className="mx-auto h-11 w-11 object-contain opacity-90"
            />
            <div className="border-t border-[var(--card-divider)] pt-0.5">
              <p className="font-display truncate text-[8px] font-bold">
                {t.weaponUnarmed}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Weapon Ceiling Metadata + Horizontal Staggered Slain Stack */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-[11px]">
          <div className="flex min-w-0 items-baseline gap-1.5 truncate">
            <span className="font-display font-bold tracking-wider text-[#ebe3d2] shrink-0">
              {equippedWeapon ? t.weaponEquipped : t.weaponUnarmed}
            </span>
            <span aria-hidden="true" className="text-[#6f6659]">·</span>
            <span className="font-mono-num truncate text-[#c89b3c]">
              {!equippedWeapon
                ? '0'
                : lastSlain
                  ? `${t.weaponCeilingBelow} ${lastSlain.value}`
                  : t.weaponCeilingAny}
            </span>
          </div>
          <span className="font-mono-num shrink-0 text-[#a89e8c]">
            {t.slainByWeapon}: <strong className="text-[#ebe3d2]">{slainStack.length}</strong>
          </span>
        </div>

        {slainStack.length === 0 ? (
          <div className="flex h-[78px] items-center justify-center rounded-[4px] border border-dashed border-[#eae2d0]/14 px-3 text-center text-[11px] italic text-[#8a8070]">
            {equippedWeapon ? t.noSlainYet : t.weaponUnarmed}
          </div>
        ) : (
          <div className="flex h-[78px] items-center overflow-x-auto py-0.5">
            <div className="flex items-center">
              {slainStack.map((monster, idx) => {
                const isNewest = idx === slainStack.length - 1;
                return (
                  <div
                    key={monster.id}
                    style={{ marginLeft: idx === 0 ? 0 : '-20px' }}
                    title={`${monster.rankLabel}${getSuitSymbol(monster.suit)} ${monster.name[lang]}`}
                    className={`parchment-card relative flex h-[74px] w-[54px] shrink-0 flex-col justify-between rounded-[3px] border p-1 text-[var(--card-ink-strong)] shadow-md ${
                      isNewest
                        ? 'z-20 border-[#c89b3c] ring-1 ring-[#c89b3c]/70'
                        : 'border-[var(--card-slain-border)] opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between leading-none">
                      <span className="font-display text-[11px] font-bold">
                        {monster.rankLabel}
                      </span>
                      <span className="text-[10px]">{getSuitSymbol(monster.suit)}</span>
                    </div>
                    <CardArtwork
                      imagePath={monster.imagePath}
                      artMode={artMode}
                      suit={monster.suit}
                      isMonster
                      alt={monster.name[lang]}
                      className={`mx-auto h-7 w-7 ${
                        artMode === 'svg' ? 'object-contain' : 'rounded-[2px] object-cover'
                      }`}
                    />
                    <p className="font-display truncate text-[7px] font-bold leading-tight">
                      {monster.name[lang]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
