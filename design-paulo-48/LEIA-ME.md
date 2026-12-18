# Arte — Paulo Willemann #48 (F4 Brasil)

Pôster 1080×1350 (feed do Instagram) no estilo da referência `assets/referencia-season.png`:
piloto grande no alto, nome gigante em itálico com rastro de velocidade e o carro passando na pista embaixo.

- Fotos usadas: `assets/foto-piloto.jpg` (retrato) e `assets/foto-perfil.jpg` (carro na pista real → `camadas/faixa-carro.jpg`; há também um recorte só do carro em `camadas/carro-recorte.png`).
- Fundo atual: a própria foto de perfil (`camadas/foto-baixo.jpg`, carro perto do limite de baixo) e, no alto, a parte de cima dela ampliada e desfocada (`camadas/fundo-alto.jpg`).
- Versão anterior (não usada agora): céu com nuvens e pista borrada gerado por IA (ElevenLabs, gpt-image-2.5) → `assets/fundo-ceu-ia.png`, ampliado 4x com `../design-ze-neto/upscale_ia.py` → `camadas/fundo-ceu-4x.jpg`.
- Texto: "SEASON / COMPLETED", como na referência.
- `recortar.py`: remove o fundo do retrato (rembg, isnet-general-use) → `camadas/piloto-recorte.png`.
- `arte.html`: layout e textos. `node render.mjs arte.html PAULO-WILLEMANN-48 1350 2` exporta PNG/JPG em 2160×2700.

## Ajustes (logos, borda e fonte da Race Week)
- `limpar_fios.py`: tira o fundo rosa preso entre os fios do rádio perto da mão (não é idempotente: rode sobre o recorte original do `recortar.py`).
- `logos.py`: faixa de patrocinadores recortada de `assets/referencia-race-week.jpg`, ampliada 4x com Real-ESRGAN (`../design-ze-neto/upscale_ia.py`) e com o fundo verde removido → `camadas/logos.png`. A Solução ficou de fora: no print ela está coberta pelo ícone de som.
- Borda lateral repetida "SEASON COMPLETED - F4 BRASIL #48 |", como na Race Week.
- Fontes: Unbounded 900/700 (título e borda) e Michroma (textos pequenos).

## Ajustes conforme a Race Week de Interlagos
- `logos.py` agora usa `assets/referencia-race-week-2.jpg` (tem as 7 logos, Solução incluída), numa barra verde-escura sólida no rodapé.
- "48" gigante vazado (contorno duplo verde/amarelo, SVG com máscara) atrás do piloto.
- Bordas laterais com faixa verde mais visível.

## Logo F4 no lugar dos textos e fonte da Race Week
- Saíram "F4 BRAZILIAN CHAMPIONSHIP" e "F4 BRASIL #48". No lugar entrou a logo F4 Brazilian Championship (`logo_f4.py` → `camadas/logo-f4.png`, recortada da arte de Interlagos e ampliada 4x), do tamanho das logos de baixo.
- Título e borda em Tomorrow 900 itálico alargada (scaleX 1.22), fonte escolhida pelo cliente por ser a mais parecida com a do "RACE WEEK".
- Texto da borda mais apagado.
- "48" vazado também em Tomorrow 900 itálico, menor; borda lateral mais fina (26 px), com o texto rente ao limite da arte.
- Céu nublado acima do guardrail: `assets/ceu-nublado-ia.png` (gerado por IA no ElevenLabs, nenhuma foto tinha céu nublado); do guardrail para baixo continua a foto do carro de perfil.
- Sem barra no rodapé: logos direto no asfalto. `asfalto.py` estende o asfalto da foto até a borda (troca a faixa branca e a grama do fim por asfalto espelhado) → `camadas/foto-baixo-asfalto.jpg`.
- Piloto (e o 48 vazado) atrás do guardrail: a camada da foto de baixo fica por cima do recorte do piloto.
- Guardrail cortado mais baixo (máscara inclinada a 183°, ~y 750 à esquerda e ~y 785 à direita); céu estendido até ali.
- Céu mais claro com as altas luzes seguradas (`ceu.py` → `camadas/ceu-nublado.jpg`) e granulado de filme leve (os raios de sol foram retirados a pedido).

## Foto nova do piloto (capacete EIKO)
- `assets/foto-piloto-2.jpg`: recorte (240,0,1000,860) ampliado 4x com Real-ESRGAN; máscara do rembg `birefnet-portrait` (`camadas/piloto2-mascara-birefnet.png`), que separa melhor o macacão do fundo que o isnet.
- `python3 recortar2.py piloto2-4x.png` → `camadas/piloto2-recorte.png` (3040x3440). Na arte: largura 700, topo 20, centralizado.
- O recorte antigo (`camadas/piloto-recorte.png`, `recortar.py`, `limpar_fios.py`) ficou guardado mas não é mais usado.
- Céu trocado pelo céu azul limpo (parte de cima de `assets/fundo-ceu-ia.png`), desfocado para a arte ficar em destaque: `ceu.py` → `camadas/ceu-limpo.jpg`.
- Degradê no céu: o azul escurece para azul-marinho em direção ao topo (camada `.ceu-degrade`, modo multiply).
- Sombreado azul-escuro desfocado atrás de SEASON COMPLETED (`.sombra-titulo`) e sombras mais fortes nas letras.
- Título duplicado só no contorno (SEASON em amarelo, COMPLETED em branco), deslocado para cima e para a direita, atrás das letras.
- "48" vazado com as 3 linhas (contorno duplo 32/14 + cópia deslocada de 5 px), todas mais grossas que antes.
- "48" vazado: o 4 em verde (#2fd16b) e o 8 em amarelo (#ffd21f).
- Faixas laterais com fundo verde-escuro quase opaco (85%).

## Formato 3:4 para o feed (alta qualidade)
- Mesmo `arte.html`, escolhido pelo #hash: `arte.html#3x4` (1080x1440). O céu e o piloto crescem; do guardrail para baixo tudo desce junto.
- Exportar em 3x: `node render.mjs "arte.html#3x4" PAULO-WILLEMANN-48-3x4 1440 3` → 3240x4320 (PNG e JPG).
- Também existe `arte.html#9x16` (1080x1920, story), sem arquivo exportado.
- Profundidade no título (como no exemplo de kart): perspectiva 3D (rotateY -22°), as letras crescem da esquerda para a direita.
