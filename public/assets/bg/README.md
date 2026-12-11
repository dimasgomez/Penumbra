# Fundos — Penumbra (`/public/assets/bg/`)

Coloque aqui os fundos locais da tela inicial e das salas da masmorra. Todos os arquivos adicionados são detectados automaticamente:

- **Tela inicial (Opening):**
  - **Vídeos (prioridade máxima, sorteados aleatoriamente):** `open_bg_01.mp4`, `open_bg_02.mp4`, `open_bg_03.mp4`, ... (também aceita `open_bg.mp4` ou `.webm`)
  - **Imagens (fallback automático se não houver vídeo ou falhar, também sorteadas aleatoriamente):** `open_bg_01.jpg`, `open_bg_02.jpg`, ... (também aceita `bg_open.jpg`, `.png` ou `.webp`)
  - Se nenhum existir, o jogo exibe o fundo escuro padrão da mesa.
- **Fallback das salas (modo Ilustração):**
  - `bg_01.jpg`, `bg_02.jpg`, `bg_03.jpg`, ... (também aceita `.png` ou `.webp`, sorteados aleatoriamente)
  - Exibidos automaticamente quando a sala não tiver monstros com arte `.png` disponível para dividir o fundo.
