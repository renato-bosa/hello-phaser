/**
 * GAME CONFIG - Constantes estáticas e dados imutáveis
 *
 * Centraliza dados de configuração que NÃO mudam em runtime:
 * - Lista de personagens (CHARACTERS)
 * - Lista de mundos (WORLDS)
 * - Lista de fases (LEVELS)
 * - Valores padrão (DEFAULTS)
 * - Limites do sistema (MAX_SLOTS)
 * - Chaves de localStorage (STORAGE_KEYS)
 * - Defaults de feature flags (FEATURES_DEFAULTS)
 *
 * Sem lógica, sem state mutável. É a "fonte da verdade" estática do jogo.
 */

const GameConfig = {
    // ==================== SLOTS ====================
    MAX_SLOTS: 4,
    STORAGE_KEYS: {
        SLOTS: 'rockHero_slots',
        ACTIVE: 'rockHero_activeSlot',
        // Preferências globais (não por slot) — ver js/data/Settings.js
        SETTINGS: 'rockHero_settings'
    },

    // ==================== UI HI-RES (menus) ====================
    // Resolução lógica base do jogo (game.js). Cenas de menu podem subir
    // temporariamente para BASE*SCALE e devem restaurar no shutdown.
    UI_RESOLUTION: {
        BASE_WIDTH: 640,
        BASE_HEIGHT: 352,
        SCALE: 2,

        /** Aplica resolução hi-res e sincroniza câmera (evita “zoom cortado”). */
        apply(scene) {
            const s = this.SCALE;
            const w = this.BASE_WIDTH * s;
            const h = this.BASE_HEIGHT * s;
            scene.uiScale = s;
            scene.scale.setGameSize(w, h);
            scene.scale.refresh();
            const cam = scene.cameras?.main;
            if (cam) {
                cam.setZoom(1);
                cam.setSize(w, h);
                cam.setScroll(0, 0);
            }
        },

        /** Restaura 640×352. Idempotente — seguro chamar mesmo se já estiver na base. */
        restore(scene) {
            const w = this.BASE_WIDTH;
            const h = this.BASE_HEIGHT;
            scene.uiScale = 1;
            scene.scale.setGameSize(w, h);
            scene.scale.refresh();
            const cam = scene.cameras?.main;
            if (cam) {
                cam.setZoom(1);
                cam.setSize(w, h);
                cam.setScroll(0, 0);
            }
        }
    },

    // ==================== FEATURE FLAGS DEFAULTS ====================
    // Valores iniciais das feature flags. FeatureFlags (Fase 4) usa
    // este objeto como ponto de partida e permite override via URL/menu.
    FEATURES_DEFAULTS: {
        // ===== EFEITOS VISUAIS =====
        playerTrail: true,
        starParticles: true,
        dustEffect: false,
        jumpNeonBurst: false,
        landNeonBurst: false,
        neonLineTrail: false,
        victoryCelebration: true,
        screenShake: false,
        victorySlowMo: false,

        // ===== MECÂNICAS DE FÍSICA =====
        doubleJump: false,
        waterPhysics: true,
        autoScroll: false,
        upsideDown: false,
        // Vento: default off. Ative por fase com features: { wind: true }
        // em GameConfig.LEVELS (mesmo padrão do doubleJump). Também via
        // ?wind=true / DEV OPTIONS (liga em todas as fases elegíveis).
        // Sempre bloqueado em fases com water-zone ou auto-scroll.
        wind: false,
    },

    // ==================== PERSONAGENS ====================
    // Definição centralizada de sprites - todas as cenas usam isso
    CHARACTERS: [
        {
            id: 'vocalista',
            name: 'Vocalista',
            instrument: 'Voz',
            unlockedByDefault: true,
            sprites: {
                idle: {
                    key: 'hero-idle',
                    file: 'assets/spritesheets/still-hero.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                walk: {
                    key: 'hero-walk',
                    file: 'assets/spritesheets/walking-hero2.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 14
                },
                jump: {
                    key: 'hero-jump',
                    file: 'assets/spritesheets/jumping-hero.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6,
                    // Frames estáticos usados no ar (PlayerController): 1 = subindo, 2 = caindo.
                    upFrame: 1, downFrame: 2
                }
                // Vocalista não tem walk-left separado, usa flip
            }
        },
        {
            id: 'baterista',
            name: 'Baterista',
            instrument: 'Bateria',
            unlockedByDefault: false,
            unlockedByWorld: 1,
            sprites: {
                idle: {
                    key: 'baterista-idle',
                    file: 'assets/spritesheets/baterista-parado-animado-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                walk: {
                    key: 'baterista-walk',
                    file: 'assets/spritesheets/baterista-andando-pra-direita-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                'walk-left': {
                    key: 'baterista-walk-left',
                    file: 'assets/spritesheets/baterista-andando-pra-esq-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                jump: null // TODO: criar sprite de pulo (usa idle por enquanto)
            }
        },
        {
            id: 'baixista',
            name: 'Baixista',
            instrument: 'Baixo',
            unlockedByDefault: false,
            unlockedByWorld: 2,
            sprites: {
                idle: {
                    key: 'baixista-idle',
                    file: 'assets/spritesheets/baixista-parado-animado-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                walk: {
                    key: 'baixista-walk',
                    file: 'assets/spritesheets/baixista-andando2-dir-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                'walk-left': {
                    key: 'baixista-walk-left',
                    file: 'assets/spritesheets/baixista-andando-esq-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                jump: null // TODO: criar sprite de pulo (usa idle por enquanto)
            }
        },
        {
            id: 'guitarrista',
            name: 'Guitarrista',
            instrument: 'Guitarra',
            unlockedByDefault: false,
            unlockedByWorld: 3,
            sprites: {
                idle: {
                    key: 'guitarrista-idle',
                    file: 'assets/spritesheets/Guitarrista-idle-animado-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 10, // O spritesheet tem 9 frames, então o correto seria o intervalo 0-9, mas fiz um hack colocando dois frames extras no final. Ele prossegue repetindo os dois primeiros antes de reiniciar o ciclo completo.
                    frameRate: 6
                },
                // Pose de vitrine — usada em telas onde o personagem é o centro
                // das atenções (WorldComplete, CharacterSelect, WorldMap). Cai
                // no fallback do idle quando um personagem não define showcase.
                showcase: {
                    key: 'guitarrista-showcase',
                    file: 'assets/spritesheets/Guitarrista-parado-2-animado3-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 12, // 13 frames; as três últimas células do grid estão vazias.
                    frameRate: 6
                },
                walk: {
                    key: 'guitarrista-walk',
                    file: 'assets/spritesheets/Guitarrista-andando-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                'walk-left': {
                    key: 'guitarrista-walk-left',
                    file: 'assets/spritesheets/Guitarrista-andando-6fps.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6
                },
                jump: {
                    key: 'guitarrista-jump',
                    file: 'assets/spritesheets/Guitarrista-pulando.png',
                    frameWidth: 32, frameHeight: 32,
                    startFrame: 0, endFrame: 3,
                    frameRate: 6,
                    // Frames estáticos usados no ar (PlayerController): 1 = subindo, 2 = caindo.
                    upFrame: 1, downFrame: 2
                }
            }
        }
        // Futuros personagens: tecladista...
    ],

    // Familiares são resgatáveis, mas não entram na seleção de personagens.
    BOB_FAMILY: [
        { id: 'brother-1', name: 'Irmão do Bob 1', texture: 'irmao do bob 1', world: 5 },
        { id: 'brother-2', name: 'Irmão do Bob 2', texture: 'irmao do bob 2', world: 5 },
        { id: 'sister', name: 'Irmã do Bob', texture: 'irma do bob', world: 5 },
        { id: 'little-brother', name: 'Irmãozinho do Bob', texture: 'irmauzinho do bob', world: 5 }
    ],

    // ==================== MUNDOS ====================
    // Ordem alinhada a rock-hero-mundos-proposta2.json
    WORLDS: [
        {
            id: 1,
            name: 'Mundo 1',
            subtitle: 'O Resgate do Baterista',
            levels: [0, 1, 2, 3, 4, 20], // mapas existentes + chefe do Mundo 1
            rescuedCharacter: 'baterista',
            celebrationMessage: 'Você resgatou o Baterista!',
            // Visual no WorldMap
            theme: 'grass',
            bgColor: 0x87CEEB, // Azul céu (fallback caso bgImage não carregue)
            pathColor: 0x8B4513, // Marrom terra
            bgImage: 'assets/spritesheets/worldmap-backgrounds/world1.png'
        },
        {
            id: 2,
            name: 'Mundo 2',
            subtitle: 'O Resgate do Baixista',
            levels: [5, 6, 7, 8, 9, 21], // + chefe do Mundo 2
            rescuedCharacter: 'baixista',
            celebrationMessage: 'Você resgatou o Baixista!',
            // Visual no WorldMap (tema caverna/noturno)
            theme: 'cave',
            bgColor: 0x1a1a2e, // Azul escuro noturno
            pathColor: 0x4a4a6a, // Cinza arroxeado
            bgImage: 'assets/spritesheets/worldmap-backgrounds/world2.png'
        },
        {
            id: 3,
            name: 'Mundo 3',
            subtitle: 'O Resgate do Guitarrista',
            levels: [10, 11, 12, 13, 14, 25], // map10 … map17 + chefe do Mundo 3
            rescuedCharacter: 'guitarrista',
            celebrationMessage: 'Você resgatou o Guitarrista!',
            // Visual no WorldMap (tema aquático)
            theme: 'water',
            bgColor: 0x0a2a4a, // Azul profundo
            pathColor: 0x2288aa, // Azul água
            bgImage: 'assets/spritesheets/worldmap-backgrounds/world3.png'
        },
        {
            id: 4,
            name: 'Mundo 4',
            subtitle: 'A Chave do Portal',
            levels: [15, 16, 17, 18, 19, 27], // map18 … map22 + chefe
            completionType: 'portalKey',
            celebrationMessage: 'A chave do portal está com a banda!',
            theme: 'special',
            bgColor: 0x1a0a2e,
            pathColor: 0x8844aa,
            bgImage: 'assets/spritesheets/worldmap-backgrounds/world4.png'
        },
        {
            id: 5,
            name: 'Mundo 5',
            subtitle: 'O Reencontro da Família do Bob',
            levels: [22, 23, 24, 26], // Catedral do Eco … Mapa 23
            completionType: 'family',
            celebrationMessage: 'A família do Bob está reunida!',
            theme: 'special',
            bgColor: 0x0a0618,
            pathColor: 0xaa66cc,
            bgImage: 'assets/spritesheets/worldmap-backgrounds/world5.png'
        }
    ],

    // ==================== TRILHA SONORA ====================
    //
    // Pool global de faixas disponíveis. Cada faixa vira uma entrada no cache
    // de áudio do Phaser (via `MusicManager.preload`). Para adicionar uma nova
    // faixa, basta colocar o arquivo em `assets/mp3/` e adicionar aqui.
    MUSIC_TRACKS: [
        { key: 'rock-theme1', file: 'assets/mp3/rock-theme1.mp3', title: 'Rock Theme 1' },
        { key: 'theme2', file: 'assets/mp3/theme2.mp3', title: 'Theme 2' },
        { key: 'theme3', file: 'assets/mp3/theme3.mp3', title: 'Theme 3' },
        { key: 'theme4', file: 'assets/mp3/theme4.mp3', title: 'Theme 4' },
        { key: 'theme5', file: 'assets/mp3/theme5.mp3', title: 'Theme 5' },
        { key: 'theme6', file: 'assets/mp3/theme6.mp3', title: 'Theme 6' },
        { key: 'theme7', file: 'assets/mp3/theme7.mp3', title: 'Theme 7' },
        { key: 'theme8', file: 'assets/mp3/theme8.mp3', title: 'Theme 8' },
        { key: 'theme9', file: 'assets/mp3/theme9.mp3', title: 'Theme 9' },
        { key: 'theme10', file: 'assets/mp3/theme10.mp3', title: 'Theme 10' },
        { key: 'boss-fight', file: 'assets/mp3/boss-fight.mp3', title: 'Boss Fight' },
        { key: 'music', file: 'assets/mp3/music.mp3', title: 'Menu' }
    ],

    // Roteamento de trilha por contexto. Chefes usam a faixa exclusiva;
    // demais fases sorteiam apenas as faixas da pool padrão abaixo.
    // Cada valor pode ser uma string (uma faixa) ou array de strings (pool).
    // Resolução: byLevel > byWorld > default > global.
    // Os índices dos chefes são os mesmos nas duas ordens de fases atuais.
    // `ui` toca no menu e no mapa de fases (fora da pool de gameplay).
    MUSIC: {
        gameplay: {
            byLevel: {
                20: 'boss-fight', // map-1-6_chefe
                21: 'boss-fight', // map-2-6_chefe
                25: 'boss-fight', // map-3-6_boss
                27: 'boss-fight'  // map-4-6_chefe
            },
            byWorld: {},
            default: [
                'rock-theme1', 'theme2', 'theme3', 'theme4', 'theme5',
                'theme6', 'theme7', 'theme8', 'theme9', 'theme10'
            ]
        },
        ui: {
            default: 'music'
        }
    },

    // ==================== FASES ====================
    // Ordem alinhada a rock-hero-mundos-proposta2.json
    LEVELS: [
        // ==================== MUNDO 1 ====================
        // map-1-1 … map-1-5 (chefe map-1-6 mais abaixo)
        {
            key: 'map0-1',
            file: 'assets/map-1-1.json',
            name: 'Descobrindo o mundo',
            zoom: 1.0,
            roundPixels: true,
            world: 1,
            mapPosition: { x: 55, y: 200 },
            connectsTo: [1]
        },
        {
            key: 'map2-0',
            file: 'assets/map-1-2.json',
            name: 'Seguindo em frente',
            zoom: 0.9,
            roundPixels: false,
            world: 1,
            mapPosition: { x: 145, y: 170 },
            connectsTo: [2]
        },
        {
            key: 'map3',
            file: 'assets/map-1-3_desafio do luigi.json',
            name: 'Sapos e lava',
            zoom: 0.9,
            roundPixels: false,
            world: 1,
            mapPosition: { x: 235, y: 220 },
            connectsTo: [3]
        },
        {
            key: 'map-ultima-mundo1',
            file: 'assets/map-1-4_ultima.json',
            name: 'O Último Desafio',
            zoom: 0.9,
            roundPixels: false,
            world: 1,
            mapPosition: { x: 325, y: 180 },
            connectsTo: [4]
        },
        {
            key: 'map4',
            file: 'assets/map-1-5_big-jumps.json',
            name: 'Os Pulos Maiores',
            zoom: 0.9,
            roundPixels: false,
            world: 1,
            mapPosition: { x: 415, y: 200 },
            connectsTo: [20]
        },
        // ==================== MUNDO 2 ====================
        // map-2-1 … map-2-5 (chefe map-2-6 mais abaixo)
        {
            key: 'map5',
            file: 'assets/map-2-1_caverna.json',
            name: 'Cristais Fascinantes',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 95, y: 200 },
            connectsTo: [6]
        },
        {
            key: 'map6',
            file: 'assets/map-2-2_caverna2.json',
            name: 'Ative o turbo!',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 180, y: 160 },
            connectsTo: [7]
        },
        {
            key: 'map2',
            file: 'assets/map-2-3_expansion and speed.json',
            name: 'Pulos decisivos',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 265, y: 210 },
            connectsTo: [8]
        },
        {
            key: 'map8',
            file: 'assets/map-2-4.json',
            name: 'Simples',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 355, y: 180 },
            connectsTo: [9]
        },
        {
            key: 'map7',
            file: 'assets/map-2-5_planicie.json',
            name: 'Caos de anfíbios',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 440, y: 220 },
            connectsTo: [21]
        },
        // ==================== MUNDO 3 ====================
        // map-3-1 … map-3-5 (chefe map-3-6 mais abaixo)
        {
            key: 'map10',
            file: 'assets/map-3-1.json',
            name: 'Ruínas Submersas',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 95, y: 200 },
            connectsTo: [11]
        },
        {
            key: 'map11',
            file: 'assets/map-3-2.json',
            name: 'Labirinto de Lava',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 180, y: 185 },
            connectsTo: [12]
        },
        {
            key: 'map12',
            file: 'assets/map-3-3.json',
            name: 'Abismo Submerso',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 265, y: 215 },
            connectsTo: [13]
        },
        {
            key: 'map16',
            file: 'assets/map-3-4.json',
            name: 'Ascensão Abissal',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 355, y: 185 },
            connectsTo: [14]
        },
        {
            key: 'map17',
            file: 'assets/map-3-5.json',
            name: 'Areia e Profundezas',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 440, y: 210 },
            connectsTo: [25]
        },
        // ==================== MUNDO 4 — Mecânicas Experimentais ====================
        // map-4-1 … map-4-5 (o chefe, map-4-6, fica no fim da lista)
        {
            key: 'map18',
            file: 'assets/map-4-1.json',
            name: 'Abismo Final',
            zoom: 0.9,
            roundPixels: false,
            world: 4,
            mapPosition: { x: 95, y: 205 },
            connectsTo: [16]
        },
        {
            key: 'map19',
            file: 'assets/map-4-2.json',
            name: 'Ponta-Cabeça',
            zoom: 1.0,
            roundPixels: true,
            world: 4,
            mapPosition: { x: 180, y: 170 },
            connectsTo: [17],
            features: { upsideDown: true, wind: true }
        },
        {
            key: 'map20',
            file: 'assets/map-4-3_auto-rolagem.json',
            name: 'Sem Parar!',
            zoom: 1.0,
            roundPixels: true,
            world: 4,
            mapPosition: { x: 265, y: 215 },
            connectsTo: [18],
            features: { autoScroll: true }
        },
        {
            key: 'map21',
            file: 'assets/map-4-4_nuvens.json',
            name: 'Entre Nuvens',
            zoom: 1.0,
            roundPixels: true,
            world: 4,
            mapPosition: { x: 355, y: 165 },
            connectsTo: [19],
            features: { wind: true }
        },
        {
            key: 'map22',
            file: 'assets/map-4-5_octopus.json',
            name: 'Mar do Polvo',
            zoom: 0.9,
            roundPixels: false,
            world: 4,
            mapPosition: { x: 440, y: 210 },
            connectsTo: [27]
        },
        {
            key: 'map-chefe-mundo1',
            file: 'assets/map-1-6_chefe.json',
            name: 'Chefe do Mundo 1',
            zoom: 0.9,
            roundPixels: false,
            world: 1,
            mapPosition: { x: 520, y: 170 },
            connectsTo: []
        },
        {
            key: 'map-chefe-mundo2',
            file: 'assets/map-2-6_chefe.json',
            name: 'Chefe do Mundo 2',
            zoom: 0.9,
            roundPixels: false,
            world: 2,
            mapPosition: { x: 525, y: 180 },
            connectsTo: []
        },
        {
            key: 'map23',
            file: 'assets/map-5-1_catedral-do-eco.json',
            name: 'Catedral do Eco',
            zoom: 0.9,
            roundPixels: false,
            world: 5,
            mapPosition: { x: 100, y: 220 },
            connectsTo: [23]
        },
        {
            key: 'map24',
            file: 'assets/map-5-2_cisternas.json',
            name: 'Cisternas do Órgão',
            zoom: 0.9,
            roundPixels: false,
            world: 5,
            mapPosition: { x: 230, y: 175 },
            connectsTo: [24]
        },
        {
            key: 'map25',
            file: 'assets/map-5-3_carrilhao.json',
            name: 'Carrilhão de Ferro',
            zoom: 0.9,
            roundPixels: false,
            world: 5,
            mapPosition: { x: 370, y: 230 },
            connectsTo: [26]
        },
        {
            key: 'map-chefe-mundo3',
            file: 'assets/map-3-6_boss.json',
            name: 'Chefe do Mundo 3',
            zoom: 0.9,
            roundPixels: false,
            world: 3,
            mapPosition: { x: 525, y: 180 },
            connectsTo: [],
            // Coluna do dragão e estilingue só nesta fase.
            features: { dragaoColunaInicial: true, estilingue: true }
        },
        {
            key: 'map-23',
            file: 'assets/map-5-4.json',
            name: 'Mapa 23',
            zoom: 0.9,
            roundPixels: false,
            world: 5,
            mapPosition: { x: 510, y: 185 },
            connectsTo: []
        },
        {
            key: 'map-chefe-mundo4',
            file: 'assets/map-4-6_chefe.json',
            name: 'Chefe Final',
            zoom: 0.8, // 640 / 800: largura da arena preenche a tela; a altura rola
            roundPixels: false,
            world: 4,
            mapPosition: { x: 525, y: 175 },
            connectsTo: [],
            features: { puppeteerBoss: true }
        }
    ],

    // ==================== CUTSCENES ====================
    // Sequências de imagens pré-renderizadas exibidas via CutsceneScene.
    //
    // Cada cutscene tem:
    // - frames: array de { file } — caminho da imagem pré-renderizada
    // - unlockMs: ms mínimos antes de liberar avanço manual em cada frame
    // - fadeMs: duração do crossfade entre frames
    // - bgColor: cor de fundo (letterbox se imagem não cobrir o canvas)
    // - music: key (ou array de keys) de MUSIC_TRACKS — BGM durante a cutscene
    //
    // Para adicionar uma nova cutscene: criar nova entrada + chamar
    //   scene.start('CutsceneScene', { cutsceneId: 'X', next: { scene: 'Y', data: {} } })
    CUTSCENES: {
        opening: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-1-6.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-2-6.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-3-6.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-4-6.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-5-6.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene1-abertura-6-6.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        },
        world1Complete: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/cut-scene2-1-5.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene2-2-5.png' },
                { file: 'assets/spritesheets/cutscenes/cutscene2-3-5.png' },
                { file: 'assets/spritesheets/cutscenes/cutscene2-4-5.png' },
                { file: 'assets/spritesheets/cutscenes/cutscene2-5-5.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        },
        world2Complete: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/cut-scene3-1-5.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene3-2-5.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene3-3-5.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene3-4-5.png' },
                { file: 'assets/spritesheets/cutscenes/cut-scene3-5-5.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        },
        world3Complete: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/cut-scene4-1-de-5.png', updateCounter: true },
                { file: 'assets/spritesheets/cutscenes/cut-scene4-2-de-5.png', updateCounter: true },
                { file: 'assets/spritesheets/cutscenes/cut-scene4-3-de-5.png', updateCounter: true },
                { file: 'assets/spritesheets/cutscenes/cut-scene4-4-de-5.png', updateCounter: true },
                { file: 'assets/spritesheets/cutscenes/world3-return-5.png' },
                { file: 'assets/spritesheets/cutscenes/world3-return-6.png' },
                { file: 'assets/spritesheets/cutscenes/world3-return-7.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        },
        world4Complete: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/world4-key-1.png' },
                { file: 'assets/spritesheets/cutscenes/world4-key-2.png' },
                { file: 'assets/spritesheets/cutscenes/world4-key-3.png' },
                { file: 'assets/spritesheets/cutscenes/world4-key-4.png' },
                { file: 'assets/spritesheets/cutscenes/world4-key-5.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        },
        world5Complete: {
            frames: [
                { file: 'assets/spritesheets/cutscenes/world5-home-1.png' },
                { file: 'assets/spritesheets/cutscenes/world5-home-2.png' },
                { file: 'assets/spritesheets/cutscenes/world5-home-3.png' },
                { file: 'assets/spritesheets/cutscenes/world5-home-4.png' },
                { file: 'assets/spritesheets/cutscenes/world5-home-5.png' },
                { file: 'assets/spritesheets/cutscenes/world5-home-6.png' }
            ],
            unlockMs: 1000,
            fadeMs: 600,
            bgColor: 0x000000,
            music: 'rock-theme1'
        }
    },

    // ==================== VALORES PADRÃO ====================
    DEFAULTS: {
        zoom: 1.0,
        roundPixels: true,
        gravity: 800,
        playerSpeed: { min: 160, max: 260 },
        jumpForce: -480
    },

    // ==================== ORDEM DE FASES ====================
    // Variantes em `window.GameConfigVariants` (default = proposta2;
    // GameConfig.mundos-proposta.js espelha a mesma ordem por enquanto).
    LEVEL_ORDER: {
        DEFAULT: 'default',
        PROPOSTA: 'proposta',

        /** Troca GameConfig.WORLDS / LEVELS pela variante pedida. */
        apply(orderId) {
            const variants = window.GameConfigVariants;
            const key = orderId === this.PROPOSTA ? this.PROPOSTA : this.DEFAULT;
            const variant = variants && variants[key];
            if (!variant) {
                console.warn('GameConfig.LEVEL_ORDER: variante não encontrada:', key);
                return;
            }
            GameConfig.WORLDS = variant.WORLDS;
            GameConfig.LEVELS = variant.LEVELS;
        }
    }
};

// Snapshot da ordem padrão antes de qualquer override em runtime.
window.GameConfigVariants = window.GameConfigVariants || {};
GameConfigVariants.default = {
    WORLDS: GameConfig.WORLDS,
    LEVELS: GameConfig.LEVELS
};

window.GameConfig = GameConfig;
