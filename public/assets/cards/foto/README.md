# Cartas — Modo Fotografia (`.png`, `.jpg`, `.jpeg`, `.webp`)

Coloque aqui as fotografias seguindo os nomes dos arquivos em `/public/assets/cards/svg_n/` (ou `svg_d/`):

- Monstros aceitam distinção por naipe: `monster_<nome>_c.png` (Paus ♣ · fêmea, exceto Rei de Paus) e `monster_<nome>_s.png` (Espadas ♠ · macho, exceto Rainha de Espadas), ou `monster_<nome>.png` compartilhado (também aceita `.jpg`, `.jpeg` e `.webp`).
  Exemplos: `monster_vampire_queen_s.png`, `monster_dragon_c.jpg`.
- Poções aceitam arte individual por valor (`potion_2.png` até `potion_10.png`, ou `potion_02.png`..`potion_09.png`) com fallback para `potion_minor.png`, `potion_greater.png`, `potion_elixir.png`.
- Armas e cartas de apoio usam o mesmo nome dos SVGs (ex.: `weapon_runeblade.png`, `card_back.png`, `unarmed_fist.png`).
- Cartas sem fotografia correspondente recuam automaticamente para o Modo Ilustração (`ilustra/`) e, se ausentes, para o `.svg` do tema ativo (`svg_n/` no Modo Noturno ou `svg_d/` no Modo Diurno).
