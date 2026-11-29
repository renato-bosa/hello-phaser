/**
 * EnemyManager - Gerencia inimigos (sapos, seahorse, dragao-marinho, boneco, toupeira)
 * Responsável por: criação, patrulha, pulo, colisão e morte de inimigos
 * Sapos: tomate (patrulha larga), roxo (patrulha curta + salto médio), verde (parado + salto alto),
 *        amarelo (patrulha curta + língua)
 */
class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = null;
        this.bubbles = null;
    }

    create(enemyData) {
        this.enemies = this.scene.physics.add.group();
        this.bubbles = this.scene.physics.add.group();

        enemyData.forEach(e => {
            if (e.type === 'sapo-verde') {
                this._createSapoVerde(e.x, e.y);
            } else if (e.type === 'sapo-roxo') {
                this._createSapoRoxo(e.x, e.y);
            } else if (e.type === 'sapo-amarelo') {
                this._createSapoAmarelo(e.x, e.y);
            } else if (e.type === 'sapo-chefe-laranja') {
                this._createSapoChefeLaranja(e.x, e.y);
            } else if (e.type === 'sapo') {
                this._createSapo(e.x, e.y);
            } else if (e.type === 'seahorse') {
                this._createSeahorse(e.x, e.y);
            } else if (e.type === 'cavalo-marinho-chefe') {
                this._createCavaloMarinhoChefe(e.x, e.y);
            } else if (e.type === 'dragao-marinho') {
                this._createDragaoMarinho(e);
            } else if (e.type === 'boneco') {
                this._createBoneco(e);
            } else if (e.type === 'toupeira') {
                this._createToupeira(e);
            } else if (e.type === 'toupeira-chefe') {
                this._createToupeiraChefe(e);
            }
        });
    }

    _createToupeira(data) {
        const scene = this.scene;
        const cfg = GC.ENEMY.TOUPEIRA;
        const mole = scene.physics.add.sprite(data.x, data.y, data.holeTexture, 0);

        mole.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        mole.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);
        mole.body.allowGravity = false;
        mole.body.setCollideWorldBounds(true);
        mole.body.checkCollision.none = true;
        mole.body.moves = false;
        mole.body.enable = false;

        if (data.transform) {
            mole.setFlipX(!!data.transform.flipX);
            mole.setFlipY(!!data.transform.flipY);
            if (data.transform.rotation) mole.setAngle(data.transform.rotation);
        }

        mole.patrolData = {
            type: 'toupeira',
            state: 'hidden',
            holeTexture: data.holeTexture,
            holeTransform: data.transform || null,
            activationDistanceSq: cfg.ACTIVATION_DISTANCE * cfg.ACTIVATION_DISTANCE,
            emergeAt: 0,
            speed: cfg.SPEED,
            direction: 1,
            lastStepJumpAt: 0
        };

        this.enemies.add(mole);
    }

    _activateToupeira(mole, data, currentTime) {
        if (data.state !== 'hidden') return;
        data.state = 'emerging';
        data.emergeAt = currentTime + GC.ENEMY.TOUPEIRA.EMERGE_DELAY_MS;
        mole.setFrame(1);
    }

    _startToupeiraChase(mole, data, player) {
        const scene = this.scene;
        const cfg = GC.ENEMY.TOUPEIRA;
        data.state = 'chasing';

        // O marcador do Tiled representa tamb?m o buraco permanente. Quando a
        // toupeira come?a a andar, recria o frame 0 atr?s dela para n?o levar
        // o buraco junto ao trocar a textura do inimigo.
        const hole = scene.add.sprite(mole.x, mole.y, data.holeTexture, 0);
        // Mant?m o buraco acima do mapa, mas atr?s da toupeira e do jogador.
        hole.setDepth(GC.DEPTH.PLAYER - 2);
        if (data.holeTransform) {
            hole.setFlipX(!!data.holeTransform.flipX);
            hole.setFlipY(!!data.holeTransform.flipY);
            if (data.holeTransform.rotation) hole.setAngle(data.holeTransform.rotation);
        }
        data.hole = hole;

        mole.setTexture('toupeira-walk', 0);
        // Escala a partir dos p?s, como o boneco, sem enterrar o sprite.
        mole.y += mole.height / 2;
        mole.setOrigin(0.5, 1);
        mole.setScale(cfg.SCALE);
        mole.setDepth(GC.DEPTH.PLAYER - 1);
        mole.body.enable = true;
        mole.body.moves = true;
        mole.body.allowGravity = true;
        mole.body.checkCollision.none = false;
        mole.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        mole.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);

        if (!scene.anims.exists('toupeira-walk')) {
            scene.anims.create({
                key: 'toupeira-walk',
                frames: scene.anims.generateFrameNumbers('toupeira-walk', { start: 0, end: 3 }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        mole.anims.play('toupeira-walk', true);

        data.direction = player && player.x < mole.x ? -1 : 1;
        mole.setFlipX(data.direction === -1);
        mole.setVelocityX(data.speed * data.direction);
    }

    _updateToupeira(mole, data, player, currentTime, onGround) {
        if (!player || !player.active) return;

        if (data.state === 'hidden') {
            const dx = player.x - mole.x;
            const dy = player.y - mole.y;
            if (dx * dx + dy * dy < data.activationDistanceSq) {
                this._activateToupeira(mole, data, currentTime);
            }
            return;
        }

        if (data.state === 'emerging') {
            if (currentTime >= data.emergeAt) {
                this._startToupeiraChase(mole, data, player);
            }
            return;
        }

        this._updateGroundChase(mole, data, player, currentTime, onGround);
    }

    /** Persegue o jogador pelo chão (toupeira e boneco do chefe do Mundo 4). */
    _updateGroundChase(enemy, data, player, currentTime, onGround) {
        const desiredDirection = player.x < enemy.x ? -1 : 1;
        data.direction = desiredDirection;
        enemy.setFlipX(desiredDirection === -1);

        if (onGround) {
            const blockedAhead = desiredDirection > 0
                ? enemy.body.blocked.right
                : enemy.body.blocked.left;
            const terrainCfg = GC.ENEMY.TOUPEIRA;
            const terrain = this._analyzeToupeiraTerrainAhead(enemy, desiredDirection, blockedAhead, terrainCfg);

            if (terrain.kind === 'deep_hole') {
                enemy.setVelocityX(0);
                return;
            }

            if (terrain.kind === 'step_up') {
                const tileSize = this._getTileSize();
                const jumpHeight = terrain.jumpHeightPx
                    ?? (tileSize * terrain.stepTiles + terrainCfg.STEP_JUMP_MARGIN_PX);
                const cooldown = terrainCfg.STEP_JUMP_COOLDOWN_MS;
                if (currentTime - data.lastStepJumpAt >= cooldown) {
                    enemy.setVelocityY(this._computeStepJumpForce(jumpHeight));
                    data.lastStepJumpAt = currentTime;
                }
            } else if (data.type === 'puppet') {
                this._tryPuppetChaseJump(enemy, data, player, currentTime);
            }
            // Mantém a perseguição horizontal durante o salto ou a caminhada.
        }

        enemy.setVelocityX(data.speed * desiredDirection);
    }

    /**
     * Boneco do chefe do Mundo 4: sai da mão em queda livre e, ao tocar o
     * chão, persegue e salta para alcançar o jogador. `gravityY` soma-se à gravidade do mundo.
     */
    spawnPuppet(x, y, vx, vy, speed, gravityY = 0, red = false) {
        const scene = this.scene;
        const cfg = GC.PUPPETEER_BOSS;
        // Lançamento mirado (flash vermelho) usa red-puppet; o aleatório, puppet.
        const sheetKey = red ? 'red-puppet-sheet' : 'puppet-sheet';
        const animKey = red ? 'red-puppet-dance' : 'puppet-dance';
        if (!scene.anims.exists(animKey)) {
            scene.anims.create({
                key: animKey,
                frames: scene.anims.generateFrameNumbers(sheetKey, { start: 0, end: 6 }),
                frameRate: cfg.PUPPET_ANIM_FPS,
                repeat: -1
            });
        }

        const puppet = scene.physics.add.sprite(x, y, sheetKey, 0);
        // O grupo reaplica seus defaults (velocidade, gravidade, bounds) no add;
        // por isso a configuração do corpo vem depois.
        this.enemies.add(puppet);
        puppet.setDepth(GC.DEPTH.PLAYER - 1);
        puppet.body.setSize(cfg.PUPPET_BODY_WIDTH, cfg.PUPPET_BODY_HEIGHT);
        puppet.body.setOffset(cfg.PUPPET_BODY_OFFSET_X, cfg.PUPPET_BODY_OFFSET_Y);
        puppet.body.setCollideWorldBounds(true);
        puppet.body.setGravityY(gravityY);
        puppet.setVelocity(vx, vy);
        puppet.anims.play(animKey);

        this._puppetSeq = (this._puppetSeq || 0) + 1;
        puppet.patrolData = {
            type: 'puppet',
            id: this._puppetSeq,
            hp: cfg.PUPPET_HEALTH,
            state: 'falling',
            speed,
            direction: vx < 0 ? -1 : 1,
            lastStepJumpAt: 0,
            lastChaseJumpAt: -Infinity
        };
        return puppet;
    }

    vanishPuppet(puppet) {
        if (!puppet?.active || !puppet.body.enable) return;
        puppet.body.enable = false;
        puppet.patrolData.state = 'vanishing';
        this.scene.effectsManager.createEnemyPopBurst(puppet.x, puppet.y, 0.6);
        this.scene.tweens.add({
            targets: puppet,
            scaleX: puppet.scaleX * 1.4,
            scaleY: puppet.scaleY * 1.4,
            alpha: 0,
            duration: GC.PUPPETEER_BOSS.PUPPET_VANISH_MS,
            ease: 'Cubic.easeOut',
            onComplete: () => puppet.destroy()
        });
    }

    countAlivePuppets() {
        if (!this.enemies) return 0;
        return this.enemies.getChildren().filter(e =>
            e.active && e.body?.enable && e.patrolData?.type === 'puppet'
        ).length;
    }

    vanishAllPuppets() {
        if (!this.enemies) return;
        this.enemies.getChildren()
            .filter(e => e.patrolData?.type === 'puppet')
            .forEach(e => this.vanishPuppet(e));
    }

    _updatePuppet(puppet, data, player, currentTime, onGround) {
        if (!puppet.body.enable) return;
        if (data.state === 'falling') {
            if (!onGround) return;
            data.state = 'chasing';
            this.scene.puppeteerBoss?.onPuppetLanded(puppet);
            if (!puppet.body.enable) return;
        }
        if (!player || !player.active) return;

        // Fila: quem vem atrás espera o da frente abrir espaço. Colisão física
        // entre eles deixaria um boneco pousar na cabeça do outro.
        if (onGround) {
            const cfg = GC.PUPPETEER_BOSS;
            const dir = player.x < puppet.x ? -1 : 1;
            const gap = this._puppetGapAhead(puppet, data, dir);
            if (gap < cfg.PUPPET_MIN_GAP_PX) {
                puppet.setFlipX(dir === -1);
                const backOff = gap < cfg.PUPPET_MIN_GAP_PX / 2;
                puppet.setVelocityX(backOff ? -dir * data.speed * cfg.PUPPET_BACK_OFF_FACTOR : 0);
                return;
            }
        }

        this._updateGroundChase(puppet, data, player, currentTime, onGround);
    }

    /** Salto de aproximação após pousar; mantém a perseguição horizontal. */
    _tryPuppetChaseJump(puppet, data, player, currentTime) {
        if (this.scene.puppeteerBoss?.isBobPhase()) return;
        const cfg = GC.PUPPETEER_BOSS;
        if (currentTime - (data.lastChaseJumpAt ?? -Infinity) < cfg.PUPPET_CHASE_JUMP_COOLDOWN_MS) return;
        const dx = player.body.center.x - puppet.body.center.x;
        if (Math.abs(dx) > cfg.PUPPET_CHASE_JUMP_RANGE_PX) return;
        // Se o alvo está abaixo dos pés, é melhor continuar descendo até ele.
        if (player.body.center.y > puppet.body.bottom) return;

        const rise = puppet.body.center.y - player.body.center.y;
        const height = Math.min(cfg.PUPPET_CHASE_JUMP_MAX_HEIGHT_PX,
            Math.max(cfg.PUPPET_CHASE_JUMP_MIN_HEIGHT_PX,
                rise + GC.ENEMY.TOUPEIRA.STEP_JUMP_MARGIN_PX));
        puppet.setVelocityY(this._computeStepJumpForce(height));
        data.lastChaseJumpAt = currentTime;
    }

    /** Distância (centro a centro) até o boneco mais próximo à frente, no chão. */
    _puppetGapAhead(puppet, data, dir) {
        let gap = Infinity;
        this.enemies.getChildren().forEach(other => {
            if (other === puppet || !other.active || !other.body?.enable) return;
            const otherData = other.patrolData;
            if (otherData?.type !== 'puppet' || otherData.state !== 'chasing') return;
            if (Math.abs(other.y - puppet.y) > GC.PUPPETEER_BOSS.PUPPET_SAME_ROW_PX) return;
            const dx = (other.x - puppet.x) * dir;
            // Empate exato: o mais antigo lidera, para os dois não pararem juntos.
            const ahead = dx > 0 || (dx === 0 && otherData.id < data.id);
            if (ahead && dx < gap) gap = dx;
        });
        return gap;
    }

    _createToupeiraChefe(spawn) {
        const scene = this.scene;
        const cfg = GC.ENEMY.TOUPEIRA_CHEFE;
        const holes = (spawn.holes && spawn.holes.length)
            ? spawn.holes.slice()
            : [{ x: spawn.x, y: spawn.y }];

        let startHole = holes[0];
        let bestDist = Infinity;
        holes.forEach(h => {
            const d = (h.x - spawn.x) ** 2 + (h.y - spawn.y) ** 2;
            if (d < bestDist) {
                bestDist = d;
                startHole = h;
            }
        });

        const mole = scene.physics.add.sprite(startHole.x, startHole.y, cfg.WALK_TEXTURE, 0);
        mole.setOrigin(0.5, 1);
        mole.setScale(cfg.SCALE);
        mole.setAlpha(0);
        mole.setDepth(GC.DEPTH.PLAYER - 1);
        mole.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        mole.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);
        mole.body.allowGravity = false;
        mole.body.setCollideWorldBounds(true);
        mole.body.checkCollision.none = true;
        mole.body.moves = false;
        mole.body.enable = false;

        mole.patrolData = {
            type: 'toupeira-chefe',
            state: 'hidden',
            bossCfg: cfg,
            holes,
            currentHole: startHole,
            activationDistanceSq: cfg.ACTIVATION_DISTANCE * cfg.ACTIVATION_DISTANCE,
            emergeAt: 0,
            speed: cfg.SPEED * cfg.CHASE_SPEED_MULTIPLIER,
            baseSpeed: cfg.SPEED * cfg.CHASE_SPEED_MULTIPLIER,
            direction: 1,
            health: cfg.MAX_HEALTH,
            hitsTaken: 0,
            stateUntil: 0,
            nextFlashAt: 0,
            flashOn: false,
            lastStepJumpAt: 0,
            electricGraphics: null
        };

        this.enemies.add(mole);
    }

    _updateToupeiraChefe(mole, data, player, currentTime, onGround) {
        if (!player || !player.active) return;
        if (data.state === 'dying') return;

        if (data.state === 'hidden') {
            const dx = player.x - mole.x;
            const dy = player.y - mole.y;
            if (dx * dx + dy * dy < data.activationDistanceSq) {
                this._scheduleToupeiraChefeEmerge(mole, data, currentTime, 'chasing');
            }
            return;
        }

        if (data.state === 'emerging') {
            if (currentTime >= data.emergeAt) {
                this._emergeToupeiraChefe(mole, data, player, data.emergeInto || 'chasing');
            }
            return;
        }

        if (data.state === 'burrowing') {
            mole.setVelocity(0, 0);
            if (currentTime >= data.emergeAt) {
                const nextHole = this._pickOtherHole(data);
                data.currentHole = nextHole;
                mole.setPosition(nextHole.x, nextHole.y);
                this._scheduleToupeiraChefeEmerge(mole, data, currentTime, 'attack');
            }
            return;
        }

        if (data.state === 'crushed') {
            mole.setVelocityX(0);
            this._flashBoss(mole, data, currentTime, 0xffffff, 0xcc8844);
            if (currentTime >= data.stateUntil) {
                const cfg = data.bossCfg;
                data.state = 'fleeing';
                data.fleeHole = this._nearestHole(data, mole.x, mole.y);
                data.speed = cfg.SPEED * cfg.FLEE_SPEED_MULTIPLIER;
                data.direction = data.fleeHole.x < mole.x ? -1 : 1;
                mole.setFlipX(data.direction === -1);
                mole.clearTint();
                mole.anims.resume();
                mole.setScale(cfg.SCALE);
                mole.setVelocityX(data.speed * data.direction);
            }
            return;
        }

        if (data.state === 'fleeing') {
            this._updateToupeiraChefeFlee(mole, data, currentTime);
            return;
        }

        if (data.state === 'attack') {
            this._flashBoss(mole, data, currentTime, 0xd8ffff, 0xffffd8, false);
            this._updateBossElectricEffect(mole, data);
            this._chaseLikeToupeira(mole, data, player, onGround);
            if (currentTime >= data.stateUntil) {
                data.state = 'chasing';
                data.stateUntil = 0;
                data.speed = data.baseSpeed;
                data.flashOn = false;
                mole.clearTint();
                this._stopBossElectricEffect(data);
                mole.setScale(data.bossCfg.SCALE);
            }
            return;
        }

        // chasing
        this._chaseLikeToupeira(mole, data, player, onGround);
    }

    _chaseLikeToupeira(mole, data, player, onGround) {
        const desiredDirection = player.x < mole.x ? -1 : 1;
        data.direction = desiredDirection;
        mole.setFlipX(desiredDirection === -1);

        if (onGround) {
            const blockedAhead = desiredDirection > 0
                ? mole.body.blocked.right
                : mole.body.blocked.left;
            // Chefe usa os próprios limites de degrau/queda; toupeira comum cai no default.
            const terrainCfg = data.bossCfg || GC.ENEMY.TOUPEIRA;
            const terrain = this._analyzeToupeiraTerrainAhead(mole, desiredDirection, blockedAhead, terrainCfg);

            if (terrain.kind === 'deep_hole') {
                mole.setVelocityX(0);
                return;
            }

            if (terrain.kind === 'step_up') {
                const tileSize = this._getTileSize();
                const jumpHeight = terrain.jumpHeightPx
                    ?? (tileSize * terrain.stepTiles
                        + (terrainCfg.STEP_JUMP_MARGIN_PX ?? GC.ENEMY.TOUPEIRA.STEP_JUMP_MARGIN_PX));
                const cooldown = terrainCfg.STEP_JUMP_COOLDOWN_MS ?? GC.ENEMY.TOUPEIRA.STEP_JUMP_COOLDOWN_MS;
                const now = this.scene.time.now;
                if (now - data.lastStepJumpAt >= cooldown) {
                    mole.setVelocityY(this._computeStepJumpForce(jumpHeight));
                    data.lastStepJumpAt = now;
                }
            }
        }

        mole.setVelocityX(data.speed * desiredDirection);
    }

    _updateToupeiraChefeFlee(mole, data, currentTime) {
        const target = data.fleeHole || data.currentHole;
        if (!target) {
            this._enterToupeiraChefeBurrow(mole, data, currentTime);
            return;
        }

        const dx = target.x - mole.x;
        data.direction = dx < 0 ? -1 : 1;
        mole.setFlipX(data.direction === -1);

        const onGround = mole.body.blocked.down;
        if (onGround) {
            const blockedAhead = data.direction > 0
                ? mole.body.blocked.right
                : mole.body.blocked.left;
            const terrainCfg = data.bossCfg;
            const terrain = this._analyzeToupeiraTerrainAhead(mole, data.direction, blockedAhead, terrainCfg);
            if (terrain.kind === 'step_up') {
                const tileSize = this._getTileSize();
                const jumpHeight = terrain.jumpHeightPx
                    ?? (tileSize * terrain.stepTiles + terrainCfg.STEP_JUMP_MARGIN_PX);
                if (currentTime - data.lastStepJumpAt >= terrainCfg.STEP_JUMP_COOLDOWN_MS) {
                    mole.setVelocityY(this._computeStepJumpForce(jumpHeight));
                    data.lastStepJumpAt = currentTime;
                }
            }
        }

        mole.setVelocityX(data.speed * data.direction);

        if (Math.abs(dx) <= data.bossCfg.HOLE_REACH_DISTANCE) {
            this._enterToupeiraChefeBurrow(mole, data, currentTime);
        }
    }

    _enterToupeiraChefeBurrow(mole, data, currentTime) {
        const cfg = data.bossCfg;
        const hole = data.fleeHole || data.currentHole;
        data.currentHole = hole;
        data.state = 'burrowing';
        data.emergeAt = currentTime + cfg.REAPPEAR_DELAY_MS;
        this._stopBossElectricEffect(data);
        mole.clearTint();
        mole.anims.stop();
        mole.setVelocity(0, 0);
        mole.setAlpha(0);
        mole.body.enable = false;
        mole.body.moves = false;
        mole.body.allowGravity = false;
        mole.body.checkCollision.none = true;
        if (hole) mole.setPosition(hole.x, hole.y);
    }

    _scheduleToupeiraChefeEmerge(mole, data, currentTime, nextState) {
        const cfg = data.bossCfg;
        data.state = 'emerging';
        data.emergeAt = currentTime + cfg.EMERGE_SHAKE_MS;
        data.emergeInto = nextState;
        this.scene.cameras.main.shake(cfg.EMERGE_SHAKE_MS, cfg.EMERGE_SHAKE_INTENSITY);
    }

    _emergeToupeiraChefe(mole, data, player, nextState) {
        const cfg = data.bossCfg;
        const hole = data.currentHole || { x: mole.x, y: mole.y };

        mole.setPosition(hole.x, hole.y);
        mole.setOrigin(0.5, 1);
        mole.setTexture(cfg.WALK_TEXTURE, 0);
        mole.setScale(cfg.SCALE * 0.45);
        mole.setAlpha(0);
        mole.setDepth(GC.DEPTH.PLAYER - 1);

        mole.body.enable = true;
        mole.body.moves = true;
        mole.body.allowGravity = true;
        mole.body.checkCollision.none = false;
        mole.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        mole.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);

        if (!this.scene.anims.exists(cfg.WALK_ANIM)) {
            this.scene.anims.create({
                key: cfg.WALK_ANIM,
                frames: this.scene.anims.generateFrameNumbers(cfg.WALK_TEXTURE, {
                    start: 0,
                    end: cfg.FRAME_END
                }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        mole.anims.play(cfg.WALK_ANIM, true);

        data.direction = player && player.x < mole.x ? -1 : 1;
        mole.setFlipX(data.direction === -1);

        this.scene.tweens.add({
            targets: mole,
            alpha: 1,
            scaleX: nextState === 'attack' ? cfg.ATTACK_SCALE_X : cfg.SCALE,
            scaleY: nextState === 'attack' ? cfg.ATTACK_SCALE_Y : cfg.SCALE,
            duration: cfg.EMERGE_PROCEDURAL_MS,
            ease: 'Back.easeOut'
        });

        if (nextState === 'attack') {
            data.state = 'attack';
            const attackDuration = cfg.ATTACK_BASE_DURATION_MS *
                Math.pow(cfg.ATTACK_DURATION_GROWTH, Math.max(0, data.hitsTaken - 1));
            data.stateUntil = this.scene.time.now + attackDuration;
            data.speed = cfg.SPEED * cfg.ATTACK_SPEED_MULTIPLIER;
            this._startBossElectricEffect(mole, data);
        } else {
            data.state = 'chasing';
            data.speed = data.baseSpeed;
        }

        mole.setVelocityX(data.speed * data.direction);
        data.emergeInto = null;
    }

    _pickOtherHole(data) {
        const holes = data.holes || [];
        if (holes.length <= 1) return data.currentHole || holes[0];
        const others = holes.filter(h => h !== data.currentHole &&
            !(data.currentHole && h.x === data.currentHole.x && h.y === data.currentHole.y));
        const pool = others.length ? others : holes;
        return Phaser.Utils.Array.GetRandom(pool);
    }

    _nearestHole(data, x, y) {
        const holes = data.holes || [];
        if (!holes.length) return { x, y };
        let best = holes[0];
        let bestDist = Infinity;
        holes.forEach(h => {
            const d = (h.x - x) ** 2 + (h.y - y) ** 2;
            if (d < bestDist) {
                bestDist = d;
                best = h;
            }
        });
        return best;
    }

    _createSapo(x, y) {
        this._createSapoPatrol(x, y, {
            texture: 'sapo-tomate',
            animKey: 'sapo-walk',
            cfg: GC.ENEMY.SAPO
        });
    }

    _createSapoRoxo(x, y) {
        this._createSapoPatrol(x, y, {
            texture: 'sapo-roxo',
            animKey: 'sapo-roxo-walk',
            cfg: GC.ENEMY.SAPO_ROXO,
            type: 'sapo-roxo'
        });
    }

    _createSapoAmarelo(x, y) {
        // Criada antes do sprite para ficar atrás dele na mesma profundidade.
        const tongue = this.scene.add.graphics();
        const sapo = this._createSapoPatrol(x, y, {
            texture: 'sapo-amarelo',
            animKey: 'sapo-amarelo-walk',
            cfg: GC.ENEMY.SAPO_AMARELO,
            type: 'sapo-amarelo'
        });
        tongue.setDepth(sapo.depth);
        Object.assign(sapo.patrolData, {
            state: 'patrol',
            stateStartedAt: 0,
            cooldownUntil: 0,
            nextFlashAt: 0,
            flashOn: false,
            tongueDir: 1,
            tongueReach: 0,
            tongueLength: 0,
            tongue
        });
        sapo.once('destroy', () => tongue.destroy());
    }

    _createSapoChefeLaranja(x, y) {
        const cfg = GC.ENEMY.SAPO_CHEFE_LARANJA;
        const boss = this._createSapoPatrol(x, y, {
            texture: 'sapo-chefe-laranja',
            animKey: 'sapo-chefe-laranja-walk',
            cfg,
            type: 'sapo-chefe-laranja',
            body: cfg
        });
        boss.patrolData.health = cfg.MAX_HEALTH;
        boss.patrolData.hitsTaken = 0;
        boss.patrolData.state = 'normal';
        boss.patrolData.stateUntil = 0;
        boss.patrolData.baseSpeed = cfg.SPEED;
        boss.patrolData.nextFlashAt = 0;
        boss.patrolData.flashOn = false;
        boss.patrolData.bossCfg = cfg;
    }

    /** Sapo com patrulha horizontal + pulos (tomate / roxo). */
    _createSapoPatrol(x, y, { texture, animKey, cfg, type, body = GC.ENEMY }) {
        const scene = this.scene;
        const sapo = scene.physics.add.sprite(x, y, texture);

        sapo.body.setSize(body.BODY_WIDTH, body.BODY_HEIGHT);
        sapo.body.setOffset(body.BODY_OFFSET_X, body.BODY_OFFSET_Y || 0);
        sapo.body.allowGravity = true;
        sapo.body.setCollideWorldBounds(true);

        sapo.patrolData = {
            type: type || undefined,
            startX: x,
            leftLimit: x - cfg.PATROL_DISTANCE,
            rightLimit: x + cfg.PATROL_DISTANCE,
            speed: cfg.SPEED,
            direction: 1,
            lastJumpX: x,
            jumpDistance: cfg.JUMP_DISTANCE,
            jumpForce: cfg.JUMP_FORCE
        };

        sapo.setVelocityX(cfg.SPEED);

        if (!scene.anims.exists(animKey)) {
            scene.anims.create({
                key: animKey,
                frames: scene.anims.generateFrameNumbers(texture, { start: 0, end: 5 }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        sapo.anims.play(animKey, true);
        this.enemies.add(sapo);
        return sapo;
    }

    _createSapoVerde(x, y) {
        const scene = this.scene;
        const sapo = scene.physics.add.sprite(x, y, 'sapo-verde');

        sapo.body.setSize(GC.ENEMY.BODY_WIDTH, GC.ENEMY.BODY_HEIGHT);
        sapo.body.setOffset(GC.ENEMY.BODY_OFFSET_X, 0);
        sapo.body.allowGravity = true;
        sapo.body.setCollideWorldBounds(true);

        const cfg = GC.ENEMY.SAPO_VERDE;
        sapo.patrolData = {
            type: 'sapo-verde',
            startX: x,
            startY: y,
            speed: 0,
            direction: 1,
            jumpForce: cfg.JUMP_FORCE,
            jumpInterval: cfg.JUMP_INTERVAL_MS,
            lastJumpTime: 0
        };

        if (!scene.anims.exists('sapo-verde-idle')) {
            scene.anims.create({
                key: 'sapo-verde-idle',
                frames: scene.anims.generateFrameNumbers('sapo-verde', { start: 0, end: 5 }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        sapo.anims.play('sapo-verde-idle', true);
        this.enemies.add(sapo);
    }

    _createSeahorse(x, y) {
        const scene = this.scene;
        const cfg = GC.ENEMY.SEAHORSE;
        const seahorse = scene.physics.add.sprite(x, y, 'seahorse');

        // Entra no grupo ANTES de configurar o corpo: Arcade.Group reaplica seus
        // `defaults` (allowGravity: true, immovable: false) em todo filho adicionado,
        // o que sobrescreveria os ajustes abaixo e faria o cavalo marinho afundar.
        this.enemies.add(seahorse);

        seahorse.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        seahorse.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);
        seahorse.body.allowGravity = false;
        seahorse.body.immovable = true;

        seahorse.patrolData = { type: 'seahorse' };

        if (!scene.anims.exists('seahorse-idle')) {
            scene.anims.create({
                key: 'seahorse-idle',
                frames: scene.anims.generateFrameNumbers('seahorse', { start: 0, end: 4 }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        seahorse.anims.play('seahorse-idle', true);

        seahorse.on('animationupdate', (anim, frame) => {
            if (anim.key !== 'seahorse-idle') return;
            if (frame.index === cfg.BUBBLE_FRAME_INDEX) {
                this._spawnSeahorseBubble(seahorse);
            }
        });
    }

    _createCavaloMarinhoChefe(x, y) {
        const scene = this.scene;
        const cfg = GC.ENEMY.CAVALO_MARINHO_CHEFE;
        const boss = scene.physics.add.sprite(x, y, 'cavalo-marinho-chefe');

        // O grupo reaplica allowGravity ao adicionar; configurar o corpo depois.
        this.enemies.add(boss);

        boss.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        boss.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);
        boss.body.allowGravity = false;
        boss.body.immovable = true;

        boss.patrolData = {
            type: 'cavalo-marinho-chefe',
            state: 'patrol',
            hitsTaken: 0,
            direction: -1,
            speed: cfg.VERTICAL_SPEED
        };
        boss.setVelocityY(-cfg.VERTICAL_SPEED);

        if (!scene.anims.exists('cavalo-marinho-chefe-idle')) {
            scene.anims.create({
                key: 'cavalo-marinho-chefe-idle',
                frames: scene.anims.generateFrameNumbers('cavalo-marinho-chefe', {
                    start: 0,
                    end: cfg.FRAME_END
                }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        boss.anims.play('cavalo-marinho-chefe-idle', true);

        boss.on('animationupdate', (anim, frame) => {
            if (anim.key !== 'cavalo-marinho-chefe-idle') return;
            if (boss.patrolData.state === 'dying') return;
            if (frame.index === cfg.BUBBLE_FRAME_INDEX) {
                this._spawnCavaloMarinhoChefeBubble(boss);
            }
        });
    }

    _createDragaoMarinho(data) {
        const scene = this.scene;
        const cfg = GC.ENEMY.DRAGAO_MARINHO;
        const dragon = scene.physics.add.sprite(data.x, data.y, 'dragao-marinho');
        const interval = data.bubbleIntervalSec > 0 ? data.bubbleIntervalSec : cfg.BUBBLE_INTERVAL_SEC;
        dragon.bubbleIntervalSec = interval;

        // Mesma ordem do cavalo-marinho: o grupo reaplica allowGravity ao adicionar.
        this.enemies.add(dragon);

        dragon.body.setSize(cfg.BODY_WIDTH, cfg.BODY_HEIGHT);
        dragon.body.setOffset(cfg.BODY_OFFSET_X, cfg.BODY_OFFSET_Y);
        dragon.body.allowGravity = false;
        dragon.body.immovable = true;

        dragon.patrolData = { type: 'dragao-marinho' };

        if (!scene.anims.exists('dragao-marinho-idle')) {
            scene.anims.create({
                key: 'dragao-marinho-idle',
                frames: scene.anims.generateFrameNumbers('dragao-marinho', { start: 0, end: cfg.FRAME_END }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        dragon.anims.play('dragao-marinho-idle', true);
        const baseCycle = (cfg.FRAME_END + 1) / cfg.ANIM_FPS;
        dragon.anims.timeScale = baseCycle / interval;

        dragon.on('animationupdate', (anim, frame) => {
            if (anim.key !== 'dragao-marinho-idle') return;
            if (frame.index === cfg.BUBBLE_FRAME_INDEX) {
                this._spawnDragaoMarinhoBubble(dragon);
            }
        });

        if (GameData.isFeatureEnabled('dragaoColunaInicial')) {
            this._prefillDragaoMarinhoColumn(dragon);
        }
    }

    /**
     * Boneco de posto: patrulha 1 bloco ± spawn; 2 stomps para matar
     * (1º → vulnerável 1s com frames 1–2 e patrulha pausada; 2º → morte).
     *
     * Escala a partir dos pés (origin bottom) para não enterrar no chão.
     * setSize usa medidas do frame; o Arcade multiplica pela scale do sprite.
     */
    _createBoneco(data) {
        const scene = this.scene;
        const cfg = GC.ENEMY.BONECO;
        const scale = cfg.SCALE;
        // Usa a altura real para converter o centro do objeto na posicao dos pes.
        const feetY = data.y + data.height / 2;
        const boneco = scene.physics.add.sprite(data.x, feetY, 'boneco');

        boneco.setOrigin(0.5, 1);
        boneco.setScale(scale);
        // NÃO multiplicar por scale: Phaser já aplica scaleX/scaleY no body.
        boneco.body.setSize(GC.ENEMY.BODY_WIDTH, GC.ENEMY.BODY_HEIGHT);
        boneco.body.setOffset(GC.ENEMY.BODY_OFFSET_X, 0);
        boneco.body.allowGravity = true;
        boneco.body.setCollideWorldBounds(true);

        boneco.patrolData = {
            type: 'boneco',
            state: 'normal',
            vulnerableUntil: 0,
            stompGraceUntil: 0,
            startX: data.x,
            leftLimit: data.x - cfg.PATROL_DISTANCE,
            rightLimit: data.x + cfg.PATROL_DISTANCE,
            speed: cfg.SPEED,
            direction: 1
        };

        boneco.setVelocityX(cfg.SPEED);

        if (!scene.anims.exists('boneco-idle')) {
            scene.anims.create({
                key: 'boneco-idle',
                frames: scene.anims.generateFrameNumbers('boneco', {
                    start: 0,
                    end: cfg.FRAME_END
                }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        if (!scene.anims.exists('boneco-vulnerable')) {
            scene.anims.create({
                key: 'boneco-vulnerable',
                frames: scene.anims.generateFrameNumbers('boneco', {
                    start: cfg.VULNERABLE_FRAMES.start,
                    end: cfg.VULNERABLE_FRAMES.end
                }),
                frameRate: cfg.ANIM_FPS,
                repeat: -1
            });
        }
        boneco.anims.play('boneco-idle', true);
        this.enemies.add(boneco);
    }

    _updateCavaloMarinhoChefe(enemy, data, player) {
        if (data.state === 'dying') return;
        if (player && player.active) {
            enemy.setFlipX(player.x > enemy.x);
        }
        if (enemy.body.blocked.up) data.direction = 1;
        else if (enemy.body.blocked.down) data.direction = -1;
        enemy.setVelocity(0, data.speed * data.direction);
    }

    hitCavaloMarinhoChefe(enemy) {
        const data = enemy.patrolData;
        const cfg = GC.ENEMY.CAVALO_MARINHO_CHEFE;
        if (!data || data.state === 'dying') return;

        data.hitsTaken += 1;
        SoundManager.play('damage');
        if (data.hitsTaken >= cfg.HITS_TO_DEFEAT) {
            this._killCavaloMarinhoChefe(enemy);
            return;
        }

        enemy.setTintFill(0xffffff);
        this.scene.time.delayedCall(90, () => {
            if (enemy.active && data.state !== 'dying') enemy.clearTint();
        });
    }

    _killCavaloMarinhoChefe(enemy) {
        const data = enemy.patrolData;
        const cfg = GC.ENEMY.CAVALO_MARINHO_CHEFE;
        if (!data || data.state === 'dying') return;

        data.state = 'dying';
        this.scene.slingshotManager?.onBossDefeated();
        enemy.body.enable = false;
        enemy.setVelocity(0, 0);
        enemy.anims.pause();
        enemy.clearTint();

        const dir = enemy.flipX ? 1 : -1;
        this.scene.spitPrisonKey(
            enemy.x + dir * cfg.MUZZLE_OFFSET_X,
            enemy.y + cfg.MUZZLE_OFFSET_Y,
            dir * GC.BUBBLE.SPEED,
            0
        );

        this.scene.tweens.add({
            targets: enemy,
            scaleX: { from: 1.05, to: 1.35 },
            scaleY: { from: 0.95, to: 0.7 },
            alpha: { from: 1, to: 0.65 },
            duration: 180,
            yoyo: true,
            repeat: 1,
            ease: 'Sine.easeInOut',
            onUpdate: tween => {
                enemy.setTintFill(tween.totalProgress > 0.45 ? 0xffffff : 0xffcc66);
            },
            onComplete: () => this._explodeCavaloMarinhoChefe(enemy)
        });
    }

    _explodeCavaloMarinhoChefe(enemy) {
        if (!enemy.active) return;
        const effects = this.scene.effectsManager;
        const x = enemy.x;
        const y = enemy.y;

        effects.createEnemyPopBurst(x, y, 2);
        effects.createEnemyPopBurst(x - 18, y - 12, 2);
        effects.createEnemyPopBurst(x + 18, y - 12, 2);
        effects.createEnemyPopBurst(x, y + 16, 2);
        SoundManager.play('enemyPop');
        this.scene.cameras.main.shake(520, 0.007);

        enemy.clearTint();
        this.scene.tweens.add({
            targets: enemy,
            scaleX: enemy.scaleX * 1.8,
            scaleY: enemy.scaleY * 1.8,
            alpha: 0,
            duration: 420,
            ease: 'Cubic.easeOut',
            onComplete: () => enemy.destroy()
        });
    }

    _spawnCavaloMarinhoChefeBubble(boss) {
        if (!boss.active) return;
        const cfg = GC.ENEMY.CAVALO_MARINHO_CHEFE;
        const dir = boss.flipX ? 1 : -1;
        this._spawnBubble(
            boss.x + dir * cfg.MUZZLE_OFFSET_X,
            boss.y + cfg.MUZZLE_OFFSET_Y,
            dir * GC.BUBBLE.SPEED,
            0,
            cfg.BUBBLE_LIFETIME_MS
        );
    }

    _spawnSeahorseBubble(seahorse) {
        if (!seahorse.active) return;
        const cfg = GC.ENEMY.SEAHORSE;
        const facingLeft = !seahorse.flipX;
        const dir = facingLeft ? -1 : 1;
        this._spawnBubble(
            seahorse.x + dir * cfg.MUZZLE_OFFSET_X,
            seahorse.y + cfg.MUZZLE_OFFSET_Y,
            dir * GC.BUBBLE.SPEED,
            0,
            GC.BUBBLE.LIFETIME_MS
        );
    }

    _dragaoMarinhoMuzzle(dragon) {
        const cfg = GC.ENEMY.DRAGAO_MARINHO;
        const dir = dragon.flipX ? 1 : -1;
        return {
            x: dragon.x + dir * cfg.MUZZLE_OFFSET_X,
            y: dragon.y + cfg.MUZZLE_OFFSET_Y
        };
    }

    _spawnDragaoMarinhoBubble(dragon) {
        if (!dragon.active) return;
        const cfg = GC.ENEMY.DRAGAO_MARINHO;
        const muzzle = this._dragaoMarinhoMuzzle(dragon);
        this._spawnBubble(muzzle.x, muzzle.y, 0, -GC.BUBBLE.SPEED, 0, cfg.BUBBLE_ALPHA, true);
    }

    /**
     * Coluna já no espaçamento do fluxo normal, da boca até o teto.
     * A mais baixa fica a meio ciclo acima da boca, para a primeira bolha
     * da animação encaixar no mesmo ritmo. Só roda com dragaoColunaInicial.
     */
    _prefillDragaoMarinhoColumn(dragon) {
        const cfg = GC.ENEMY.DRAGAO_MARINHO;
        const muzzle = this._dragaoMarinhoMuzzle(dragon);
        const period = dragon.bubbleIntervalSec;
        const spacing = GC.BUBBLE.SPEED * period;
        if (spacing <= 0) return;

        const firstEmitDelay = (cfg.BUBBLE_FRAME_INDEX / (cfg.FRAME_END + 1)) * period;
        const topLimit = this._bubbleCeilingY(muzzle.x, muzzle.y) + GC.BUBBLE.BODY_RADIUS + 2;
        const maxBubbles = 64;

        for (let i = 0; i < maxBubbles; i++) {
            const y = muzzle.y - (spacing - GC.BUBBLE.SPEED * firstEmitDelay) - i * spacing;
            if (y < topLimit) break;
            this._spawnBubble(muzzle.x, y, 0, -GC.BUBBLE.SPEED, 0, cfg.BUBBLE_ALPHA, true);
        }
    }

    _bubbleCeilingY(x, fromY) {
        const solids = this.scene.solidsLayer;
        const mapTop = this.scene.physics.world.bounds.y;
        if (!solids) return mapTop;

        for (let y = fromY; y >= mapTop; y -= 8) {
            const tile = solids.getTileAtWorldXY(x, y, true);
            if (tile && tile.index > 0 && tile.collides) {
                return solids.tileToWorldY(tile.y + 1);
            }
        }
        return mapTop;
    }

    _spawnBubble(x, y, velocityX, velocityY, lifetimeMs, alpha = 1, burstAtWaterEdge = false) {
        const bubble = this.bubbles.create(x, y, 'seahorse-bubble');
        bubble.setAlpha(alpha);
        bubble.burstAtWaterEdge = burstAtWaterEdge;
        bubble.body.allowGravity = false;
        bubble.body.setCircle(GC.BUBBLE.BODY_RADIUS,
            GC.BUBBLE.SIZE / 2 - GC.BUBBLE.BODY_RADIUS,
            GC.BUBBLE.SIZE / 2 - GC.BUBBLE.BODY_RADIUS);
        bubble.setVelocity(velocityX, velocityY);

        if (lifetimeMs > 0) {
            this.scene.time.delayedCall(lifetimeMs, () => {
                if (bubble && bubble.active) bubble.destroy();
            });
        }
    }

    /**
     * Bolha do dragão estoura só quando alguma parte dela toca fora d'água.
     * Emendas entre water-zones continuam água: a cobertura é a união delas.
     * Cavalo-marinho e chefe não usam essa regra.
     */
    _burstDragonBubblesAtWaterEdge() {
        const zones = this.scene.waterZones;
        if (!this.bubbles || !zones || zones.length === 0) return;

        const rects = [];
        for (let i = 0; i < zones.length; i++) {
            const rect = zones[i].getBounds();
            rects.push({ left: rect.x, top: rect.y, right: rect.right, bottom: rect.bottom });
        }

        this.bubbles.children.iterate(bubble => {
            if (!bubble?.active || !bubble.burstAtWaterEdge || !bubble.body) return;
            const body = bubble.body;
            const touchesDry = this._rectTouchesNonWater({
                left: body.left,
                top: body.top,
                right: body.right,
                bottom: body.bottom
            }, rects);
            if (touchesDry) this.handleBubbleHitTile(bubble);
        });
    }

    /** True se sobra algum pedaço do retângulo depois de recortar todas as zonas. */
    _rectTouchesNonWater(rect, zones) {
        let fragments = [rect];
        for (let i = 0; i < zones.length; i++) {
            const next = [];
            for (let f = 0; f < fragments.length; f++) {
                const parts = this._subtractRect(fragments[f], zones[i]);
                for (let p = 0; p < parts.length; p++) next.push(parts[p]);
            }
            fragments = next;
            if (fragments.length === 0) return false;
        }
        return true;
    }

    /** Retângulo `a` menos a interseção com `b`, em até 4 pedaços. */
    _subtractRect(a, b) {
        const ix = Math.max(a.left, b.left);
        const iy = Math.max(a.top, b.top);
        const ir = Math.min(a.right, b.right);
        const ib = Math.min(a.bottom, b.bottom);
        if (ix >= ir || iy >= ib) return [a];

        const parts = [];
        if (a.left < ix) parts.push({ left: a.left, top: a.top, right: ix, bottom: a.bottom });
        if (ir < a.right) parts.push({ left: ir, top: a.top, right: a.right, bottom: a.bottom });
        if (a.top < iy) parts.push({ left: ix, top: a.top, right: ir, bottom: iy });
        if (ib < a.bottom) parts.push({ left: ix, top: ib, right: ir, bottom: a.bottom });
        return parts;
    }

    _cullBubblesOutsideMap() {
        if (!this.bubbles) return;
        const bounds = this.scene.physics.world.bounds;
        this.bubbles.children.iterate(bubble => {
            if (!bubble || !bubble.active || !bubble.body) return;
            const body = bubble.body;
            const outside = body.right < bounds.x || body.left > bounds.right ||
                body.bottom < bounds.y || body.top > bounds.bottom;
            if (outside) bubble.destroy();
        });
    }

    handleBubbleHitTile(bubble) {
        if (bubble && bubble.active) bubble.destroy();
    }

    handleBubbleHitPlayer(player, bubble) {
        if (!bubble || !bubble.active) return;
        bubble.destroy();
        if (!this.scene.playerController.isRespawning) {
            this.scene.playerController.takeDamage();
        }
    }

    update(currentTime) {
        if (!this.enemies) return;

        this._burstDragonBubblesAtWaterEdge();
        this._cullBubblesOutsideMap();

        const player = this.scene.playerController.player;

        this.enemies.children.iterate(enemy => {
            if (!enemy || !enemy.active || !enemy.patrolData) return;

            const data = enemy.patrolData;
            const onGround = enemy.body.blocked.down;

            // Sapo verde: fica parado, só pula
            if (data.type === 'toupeira') {
                this._updateToupeira(enemy, data, player, currentTime, onGround);
                return;
            }

            if (data.type === 'toupeira-chefe') {
                this._updateToupeiraChefe(enemy, data, player, currentTime, onGround);
                return;
            }

            if (data.type === 'puppet') {
                this._updatePuppet(enemy, data, player, currentTime, onGround);
                return;
            }

            if (data.type === 'sapo-verde') {
                if (onGround && currentTime - data.lastJumpTime >= data.jumpInterval) {
                    enemy.setVelocityY(data.jumpForce);
                    data.lastJumpTime = currentTime;
                }
                enemy.setVelocityX(0);

                if (player && player.active) {
                    enemy.setFlipX(player.x < enemy.x);
                }
                return;
            }

            if (data.type === 'cavalo-marinho-chefe') {
                this._updateCavaloMarinhoChefe(enemy, data, player);
                return;
            }

            // Cavalo e dragão marinho: parados, viram para o player e cospem bolhas.
            if (data.type === 'seahorse' || data.type === 'dragao-marinho') {
                if (player && player.active) {
                    enemy.setFlipX(player.x > enemy.x);
                }
                return;
            }

            // Boneco: vulnerável pausa patrulha; timeout volta ao normal
            if (data.type === 'boneco') {
                if (data.state === 'vulnerable') {
                    enemy.setVelocityX(0);
                    if (currentTime >= data.vulnerableUntil) {
                        data.state = 'normal';
                        data.vulnerableUntil = 0;
                        enemy.anims.play('boneco-idle', true);
                        enemy.setVelocityX(data.speed * data.direction);
                        enemy.setFlipX(data.direction === -1);
                    }
                    return;
                }
                this._updatePatrol(enemy, data, onGround, { jump: false });
                return;
            }

            if (data.type === 'sapo-chefe-laranja') {
                this._updateSapoChefe(enemy, data, player, currentTime, onGround);
                return;
            }

            if (data.type === 'sapo-amarelo') {
                this._updateSapoAmarelo(enemy, data, player, currentTime, onGround);
                return;
            }

            // Sapo roxo: patrulha, pula e evita beiradas.
            if (data.type === 'sapo-roxo') {
                this._updatePatrol(enemy, data, onGround, {
                    jump: true,
                    avoidLedges: true
                });
                return;
            }

            // Sapo tomate: patrulha + pula (pode cair em buracos)
            this._updatePatrol(enemy, data, onGround, { jump: true });
        });
    }

    _updateSapoChefe(enemy, data, player, currentTime, onGround) {
        const cfg = GC.ENEMY.SAPO_CHEFE_LARANJA;

        if (data.state === 'dying') return;

        if (data.state === 'crushed') {
            enemy.setVelocityX(0);
            this._flashBoss(enemy, data, currentTime, 0xffffff, 0xffaa33);
            if (currentTime >= data.stateUntil) {
                data.state = 'attack';
                const attackDuration = cfg.ATTACK_BASE_DURATION_MS *
                    Math.pow(cfg.ATTACK_DURATION_GROWTH, data.hitsTaken - 1);
                data.stateUntil = currentTime + attackDuration;
                data.speed = data.baseSpeed * cfg.ATTACK_SPEED_MULTIPLIER;
                data.direction = player?.x < enemy.x ? -1 : 1;
                data.lastJumpX = enemy.x;
                enemy.setScale(cfg.ATTACK_SCALE_X, cfg.ATTACK_SCALE_Y);
                enemy.clearTint();
                enemy.anims.resume();
                this._startBossElectricEffect(enemy, data);
                enemy.setVelocityX(data.speed * data.direction);
            }
            return;
        }

        if (data.state === 'attack') {
            this._flashBoss(enemy, data, currentTime, 0xd8ffff, 0xffffd8, false);
            this._updateBossElectricEffect(enemy, data);
            this._updatePatrol(enemy, data, onGround, {
                jump: true,
                avoidLedges: true
            });
            if (currentTime >= data.stateUntil) {
                data.state = 'normal';
                data.stateUntil = 0;
                data.speed = data.baseSpeed;
                data.flashOn = false;
                enemy.clearTint();
                this._stopBossElectricEffect(data);
                enemy.setScale(1);
                enemy.setVelocityX(data.speed * data.direction);
            }
            return;
        }

        this._updatePatrol(enemy, data, onGround, {
            jump: true,
            avoidLedges: true
        });
    }

    _flashBoss(enemy, data, currentTime, colorA, colorB, fill = true) {
        const cfg = data.bossCfg || GC.ENEMY.SAPO_CHEFE_LARANJA;
        if (currentTime < data.nextFlashAt) return;
        data.nextFlashAt = currentTime + cfg.FLASH_INTERVAL_MS;
        data.flashOn = !data.flashOn;
        const color = data.flashOn ? colorA : colorB;
        if (fill) enemy.setTintFill(color);
        else enemy.setTint(color);

        if (data.electricGraphics) this._drawBossElectricBolts(enemy, data);
    }

    _startBossElectricEffect(enemy, data) {
        this._stopBossElectricEffect(data);
        const cfg = data.bossCfg || GC.ENEMY.SAPO_CHEFE_LARANJA;
        const graphics = this.scene.add.graphics()
            .setDepth(enemy.depth + 1)
            .setAlpha(cfg.ELECTRIC_EFFECT_ALPHA);
        data.electricGraphics = graphics;
        this._updateBossElectricEffect(enemy, data);
        this._drawBossElectricBolts(enemy, data);
    }

    _updateBossElectricEffect(enemy, data) {
        const graphics = data.electricGraphics;
        if (!graphics) return;
        // Centro visual do sprite (origem nos pés da toupeira-chefe ≠ centro).
        const centerX = enemy.x - enemy.displayWidth * (enemy.originX - 0.5);
        const centerY = enemy.y - enemy.displayHeight * (enemy.originY - 0.5);
        graphics.setPosition(centerX, centerY);
        graphics.setDepth(enemy.depth + 1);
    }

    _drawBossElectricBolts(enemy, data) {
        const graphics = data.electricGraphics;
        if (!graphics) return;
        const cfg = data.bossCfg || GC.ENEMY.SAPO_CHEFE_LARANJA;
        const halfW = enemy.displayWidth / 2 + 2;
        const halfH = enemy.displayHeight / 2 + 2;
        graphics.clear();

        for (let i = 0; i < cfg.ELECTRIC_BOLT_COUNT; i++) {
            const angle = (Math.PI * 2 * i / cfg.ELECTRIC_BOLT_COUNT) + Phaser.Math.FloatBetween(-0.18, 0.18);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const radius = 1 / Math.sqrt((cos * cos) / (halfW * halfW) + (sin * sin) / (halfH * halfH));
            const length = Phaser.Math.Between(8, 16);
            const startX = cos * radius;
            const startY = sin * radius;
            const endX = cos * (radius + length);
            const endY = sin * (radius + length);
            const jitter = Phaser.Math.Between(-5, 5);
            const midX = (startX + endX) / 2 + jitter * -sin;
            const midY = (startY + endY) / 2 + jitter * cos;

            graphics.lineStyle(3, cfg.ELECTRIC_GLOW_COLOR, 0.55);
            graphics.beginPath();
            graphics.moveTo(startX, startY);
            graphics.lineTo(midX, midY);
            graphics.lineTo(endX, endY);
            graphics.strokePath();

            graphics.lineStyle(1.5, cfg.ELECTRIC_CORE_COLOR, 0.95);
            graphics.beginPath();
            graphics.moveTo(startX, startY);
            graphics.lineTo(midX, midY);
            graphics.lineTo(endX, endY);
            graphics.strokePath();
        }
    }

    _strokeBossElectricShape(graphics, segments, halfW, halfH, width, color, alpha) {
        graphics.lineStyle(width, color, alpha);
        graphics.strokeEllipse(0, 0, halfW * 2, halfH * 2);
        segments.forEach(segment => {
            graphics.beginPath();
            graphics.moveTo(segment.startX, segment.startY);
            graphics.lineTo(segment.midX, segment.midY);
            graphics.lineTo(segment.endX, segment.endY);
            graphics.strokePath();
        });
    }

    _stopBossElectricEffect(data) {
        if (!data.electricGraphics) return;
        data.electricGraphics.destroy();
        data.electricGraphics = null;
    }

    /**
     * Sapo amarelo: patrol → windup (pisca, parado) → tongue (estica, segura,
     * recolhe) → patrol com cooldown. Depois do aviso o ataque segue mesmo que
     * o jogador saia do alcance.
     */
    _updateSapoAmarelo(enemy, data, player, currentTime, onGround) {
        const cfg = GC.ENEMY.SAPO_AMARELO;

        if (!enemy.body.enable) {
            data.tongue.clear();
            return;
        }

        if (data.state === 'patrol') {
            this._updatePatrol(enemy, data, onGround, { avoidLedges: true });
            if (!onGround || currentTime < data.cooldownUntil || !player?.active) return;

            const dir = player.x < enemy.x ? -1 : 1;
            const reach = this._getSapoTongueReach(enemy, dir);
            if (!this._isPlayerInTongueRange(enemy, player, dir, reach)) return;

            data.state = 'windup';
            data.stateStartedAt = currentTime;
            data.tongueDir = dir;
            data.tongueReach = reach;
            data.nextFlashAt = 0;
            data.flashOn = false;
            enemy.setVelocityX(0);
            enemy.setFlipX(dir === -1);
            enemy.anims.pause();
            return;
        }

        enemy.setVelocityX(0);
        const elapsed = currentTime - data.stateStartedAt;

        if (data.state === 'windup') {
            if (currentTime >= data.nextFlashAt) {
                data.flashOn = !data.flashOn;
                if (data.flashOn) enemy.setTintFill(cfg.WINDUP_TINT);
                else enemy.clearTint();
                data.nextFlashAt = currentTime + cfg.FLASH_INTERVAL_MS;
            }
            if (elapsed >= cfg.WINDUP_MS) {
                enemy.clearTint();
                data.flashOn = false;
                data.state = 'tongue';
                data.stateStartedAt = currentTime;
            }
            return;
        }

        const holdEnd = cfg.EXTEND_MS + cfg.HOLD_MS;
        if (elapsed >= holdEnd + cfg.RETRACT_MS) {
            data.tongue.clear();
            data.tongueLength = 0;
            data.state = 'patrol';
            data.cooldownUntil = currentTime + cfg.COOLDOWN_MS;
            enemy.anims.resume();
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(data.direction === -1);
            return;
        }

        let extension;
        if (elapsed < cfg.EXTEND_MS) extension = elapsed / cfg.EXTEND_MS;
        else if (elapsed < holdEnd) extension = 1;
        else extension = 1 - (elapsed - holdEnd) / cfg.RETRACT_MS;
        data.tongueLength = data.tongueReach * extension;

        this._drawSapoTongue(enemy, data);
        if (player?.active && this._tongueHitsPlayer(enemy, data, player)) {
            this._damagePlayer();
        }
    }

    _getSapoMouth(enemy, dir) {
        const cfg = GC.ENEMY.SAPO_AMARELO;
        return {
            x: enemy.x + dir * cfg.MOUTH_OFFSET_X,
            y: enemy.y + cfg.MOUTH_OFFSET_Y
        };
    }

    /** Alcance livre da língua (px a partir da boca), parando no primeiro sólido. */
    _getSapoTongueReach(enemy, dir) {
        const cfg = GC.ENEMY.SAPO_AMARELO;
        const mouth = this._getSapoMouth(enemy, dir);
        for (let d = cfg.LOS_STEP_PX; d <= cfg.TONGUE_RANGE; d += cfg.LOS_STEP_PX) {
            if (this._probeSolidAt(mouth.x + dir * d, mouth.y)) return d - cfg.LOS_STEP_PX;
        }
        return cfg.TONGUE_RANGE;
    }

    _isPlayerInTongueRange(enemy, player, dir, reach) {
        const cfg = GC.ENEMY.SAPO_AMARELO;
        const pb = player.body;
        if (Math.abs(pb.center.y - enemy.body.center.y) > cfg.TRIGGER_HEIGHT) return false;

        const mouth = this._getSapoMouth(enemy, dir);
        const gap = dir > 0 ? pb.left - mouth.x : mouth.x - pb.right;
        return gap >= 0 && gap <= reach;
    }

    _tongueHitsPlayer(enemy, data, player) {
        const r = GC.ENEMY.SAPO_AMARELO.TONGUE_TIP_RADIUS;
        const mouth = this._getSapoMouth(enemy, data.tongueDir);
        const tipX = mouth.x + data.tongueDir * data.tongueLength;
        const pb = player.body;
        return Math.max(mouth.x, tipX) + r >= pb.left &&
               Math.min(mouth.x, tipX) - r <= pb.right &&
               mouth.y + r >= pb.top &&
               mouth.y - r <= pb.bottom;
    }

    _drawSapoTongue(enemy, data) {
        const cfg = GC.ENEMY.SAPO_AMARELO;
        const g = data.tongue;
        g.clear();
        if (data.tongueLength <= 0) return;

        const mouth = this._getSapoMouth(enemy, data.tongueDir);
        const tipX = mouth.x + data.tongueDir * data.tongueLength;
        g.lineStyle(cfg.TONGUE_THICKNESS, cfg.TONGUE_COLOR, 1);
        g.lineBetween(mouth.x, mouth.y, tipX, mouth.y);
        g.fillStyle(cfg.TONGUE_TIP_COLOR, 1);
        g.fillCircle(tipX, mouth.y, cfg.TONGUE_TIP_RADIUS);
    }

    /**
     * Patrulha horizontal compartilhada (sapo / boneco).
     * @param {{ jump?: boolean, avoidLedges?: boolean }} opts
     *   jump=true → pulos periódicos do sapo
     *   avoidLedges=true → vira na beirada (só sapo roxo)
     */
    _updatePatrol(enemy, data, onGround, opts = {}) {
        // Beirada antes do pulo: evita saltar em direção ao buraco.
        if (opts.avoidLedges && onGround && this._isLedgeAhead(enemy, data.direction)) {
            data.direction *= -1;
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(data.direction === -1);
        }

        if (opts.jump) {
            const distanceFromLastJump = Math.abs(enemy.x - data.lastJumpX);
            if (distanceFromLastJump >= data.jumpDistance && onGround) {
                enemy.setVelocityY(data.jumpForce);
                data.lastJumpX = enemy.x;
            }
        }

        const margin = GC.ENEMY.MAP_EDGE_MARGIN;
        const mapRightEdge = this.scene.map ? this.scene.map.widthInPixels - margin : 9999;

        const hitRightWall = enemy.body.blocked.right || enemy.x >= mapRightEdge;
        const hitLeftWall = enemy.body.blocked.left || enemy.x <= margin;

        if (hitRightWall && data.direction === 1) {
            data.direction = -1;
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(true);
            data.rightLimit = Math.min(data.rightLimit, enemy.x - margin);
        } else if (hitLeftWall && data.direction === -1) {
            data.direction = 1;
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(false);
            data.leftLimit = Math.max(data.leftLimit, enemy.x + margin);
        } else if (enemy.x >= data.rightLimit && data.direction === 1) {
            data.direction = -1;
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(true);
        } else if (enemy.x <= data.leftLimit && data.direction === -1) {
            data.direction = 1;
            enemy.setVelocityX(data.speed * data.direction);
            enemy.setFlipX(false);
        }

        if (Math.abs(enemy.body.velocity.x) < data.speed * 0.5 && onGround) {
            enemy.setVelocityX(data.speed * data.direction);
        }
    }

    _getTileSize() {
        return this.scene.map?.tileWidth || 32;
    }

    /** Há colisor sólido na camada `solids` neste ponto do mundo? */
    _probeSolidAt(worldX, worldY) {
        const solids = this.scene.solidsLayer;
        if (!solids) return false;

        const tile = solids.getTileAtWorldXY(worldX, worldY, true);
        if (!tile || tile.index === -1) return false;
        return tile.collides;
    }

    /**
     * Impulso vertical mínimo para subir exatamente `heightPx` com a gravidade atual.
     * v = sqrt(2 * g * h)
     */
    _computeStepJumpForce(heightPx) {
        const gravity = Math.abs(this.scene.physics.world.gravity.y);
        return -Math.sqrt(2 * gravity * heightPx);
    }

    /**
     * Altura de pulo (px) para superar a prisão à frente, ou 0.
     * A prisão é um staticSprite — não aparece na sonda de tiles `solids`.
     */
    _getPrisonJumpHeightPx(enemy, direction, terrainCfg) {
        if (!terrainCfg?.CAN_JUMP_PRISON) return 0;
        const prison = this.scene.prison;
        if (!prison?.active || !prison.body?.enable) return 0;
        if (this.scene.prisonState !== 'locked' && this.scene.prisonState !== 'opening') return 0;

        const body = enemy.body;
        const pb = prison.body;
        const lookAhead = terrainCfg.PRISON_LOOK_AHEAD_PX || 56;

        const ahead = direction > 0
            ? pb.left <= body.right + lookAhead && pb.right >= body.right - 4
            : pb.right >= body.left - lookAhead && pb.left <= body.left + 4;
        if (!ahead) return 0;

        // Mesmo chão aproximado (não pula prisão em outro patamar)
        if (Math.abs(pb.bottom - body.bottom) > 48) return 0;

        const clearance = (body.bottom - pb.top) + (terrainCfg.PRISON_JUMP_MARGIN_PX || 12);
        return Math.max(clearance, prison.displayHeight + (terrainCfg.PRISON_JUMP_MARGIN_PX || 12));
    }

    /**
     * Menor altura de degrau (em tiles) com pouso à frente, ou 0 se não houver
     * dentro de MAX_STEP_TILES. Varre em X porque a face vertical ocupa a coluna
     * imediata — o chão de cima fica nas colunas seguintes.
     */
    _findStepUpTiles(enemy, direction, terrainCfg) {
        const cfg = terrainCfg || GC.ENEMY.TOUPEIRA;
        const tileSize = this._getTileSize();
        const body = enemy.body;
        const startX = direction > 0
            ? body.right + cfg.LOOK_AHEAD_EDGE_PX
            : body.left - cfg.LOOK_AHEAD_EDGE_PX;
        const endX = direction > 0
            ? body.right + cfg.LOOK_AHEAD_STEP_PX
            : body.left - cfg.LOOK_AHEAD_STEP_PX;
        const stepPx = 8;
        const maxTiles = cfg.MAX_STEP_TILES || 1;

        for (let tiles = 1; tiles <= maxTiles; tiles++) {
            const landingY = body.bottom + 2 - tileSize * tiles;
            for (let x = startX; direction > 0 ? x <= endX : x >= endX; x += direction * stepPx) {
                if (this._probeSolidAt(x, landingY)) return tiles;
            }
        }
        return 0;
    }

    /**
     * Terreno à frente da toupeira:
     * - clear        → chão contínuo no mesmo nível
     * - shallow_hole → queda de até MAX_DROP_TILES (continua andando)
     * - step_up      → degrau / prisão (pula o necessário)
     * - deep_hole    → buraco mais profundo (para)
     */
    _analyzeToupeiraTerrainAhead(enemy, direction, blockedAhead = false, terrainCfg = null) {
        const cfg = terrainCfg || GC.ENEMY.TOUPEIRA;
        const tileSize = this._getTileSize();
        const body = enemy.body;
        const feetY = body.bottom + 2;
        const edgeProbeX = direction > 0
            ? body.right + cfg.LOOK_AHEAD_EDGE_PX
            : body.left - cfg.LOOK_AHEAD_EDGE_PX;
        const floorAheadSameLevel = this._probeSolidAt(edgeProbeX, feetY);
        const stepTiles = this._findStepUpTiles(enemy, direction, cfg);
        const prisonJumpPx = this._getPrisonJumpHeightPx(enemy, direction, cfg);

        // Prisão: obstáculo de física (não aparece em `solids`). Pula ao aproximar.
        if (prisonJumpPx > 0) {
            return { kind: 'step_up', stepTiles: 0, jumpHeightPx: prisonJumpPx };
        }

        // Degrau de tile: pouso acima. A face do bloco conta como "chão" na sonda
        // horizontal — por isso também disparamos ao encostar (blockedAhead).
        if (stepTiles > 0 && (!floorAheadSameLevel || blockedAhead)) {
            return { kind: 'step_up', stepTiles };
        }

        if (floorAheadSameLevel) {
            return { kind: 'clear' };
        }

        const maxDrop = cfg.MAX_DROP_TILES || 1;
        for (let tiles = 1; tiles <= maxDrop; tiles++) {
            if (this._probeSolidAt(edgeProbeX, feetY + tileSize * tiles)) {
                return { kind: 'shallow_hole' };
            }
        }

        return { kind: 'deep_hole' };
    }

    /**
     * True se não há tile sólido colidível logo à frente dos pés (buraco/beirada).
     */
    _isLedgeAhead(enemy, direction) {
        const solids = this.scene.solidsLayer;
        if (!solids) return false;

        const body = enemy.body;
        const lookAhead = 4;
        const probeX = direction > 0
            ? body.right + lookAhead
            : body.left - lookAhead;
        const probeY = body.bottom + 2;

        const tile = solids.getTileAtWorldXY(probeX, probeY, true);
        if (!tile || tile.index === -1) return true;
        return !tile.collides;
    }

    handleCollision(player, enemy) {
        if (!enemy || !enemy.active) return;

        const enemyType = enemy.patrolData?.type;
        if (enemyType === 'toupeira' && enemy.patrolData.state !== 'chasing') return;

        // Na nave do Bob não há pisão: qualquer contato com boneco machuca.
        if (enemyType === 'puppet' && this.scene.puppeteerBoss?.isBobPhase()) {
            this._damagePlayer();
            return;
        }

        if (enemyType === 'toupeira-chefe') {
            const bossState = enemy.patrolData.state;
            // Fuga / buraco / emergência: invulnerável e inofensivo.
            if (bossState === 'hidden' || bossState === 'emerging' ||
                bossState === 'fleeing' || bossState === 'burrowing' || bossState === 'dying' ||
                bossState === 'crushed') {
                return;
            }
            if (bossState === 'attack') {
                this._damagePlayer();
                return;
            }
        }

        if (enemyType === 'sapo-chefe-laranja') {
            const bossState = enemy.patrolData.state;
            if (bossState === 'attack') {
                this._damagePlayer();
                return;
            }
            if (bossState === 'crushed') return;
        }

        if (enemyType === 'boneco' && this.scene.time.now < enemy.patrolData.stompGraceUntil) return;

        const isStompable = enemyType !== 'seahorse' &&
            enemyType !== 'dragao-marinho' &&
            enemyType !== 'cavalo-marinho-chefe';

        if (isStompable) {
            const playerBottom = player.body.bottom;
            const enemyCenter = enemy.body.center.y;
            // Velocidade relativa: um sapo pulando contra os pés do jogador no
            // ápice do pulo também é pisada, mesmo sem o jogador estar caindo.
            const isStomping = player.body.velocity.y > enemy.body.velocity.y &&
                               playerBottom <= enemyCenter + GC.PLAYER.STOMP_TOLERANCE;

            if (isStomping) {
                if (enemyType === 'sapo-chefe-laranja') {
                    this._hitSapoChefe(enemy);
                } else if (enemyType === 'toupeira-chefe') {
                    this._hitToupeiraChefe(enemy);
                } else if (enemy.patrolData?.type === 'boneco') {
                    if (enemy.patrolData.state === 'vulnerable') {
                        this._killBoneco(enemy);
                    } else {
                        this._stunBoneco(enemy);
                    }
                } else {
                    this._killEnemy(enemy);
                }
                player.setVelocityY(GC.PLAYER.STOMP_BOUNCE);
                return;
            }
        }

        this._damagePlayer();
    }

    _damagePlayer() {
        if (!this.scene.playerController.isRespawning) {
            this.scene.playerController.takeDamage();
        }
    }

    _hitToupeiraChefe(enemy) {
        const data = enemy.patrolData;
        const cfg = data?.bossCfg || GC.ENEMY.TOUPEIRA_CHEFE;
        if (!data || data.state !== 'chasing') return;

        data.health -= 1;
        data.hitsTaken += 1;
        SoundManager.play('damage');

        if (data.health <= 0) {
            this._killToupeiraChefe(enemy);
            return;
        }

        data.state = 'crushed';
        data.stateUntil = this.scene.time.now + cfg.CRUSHED_DURATION_MS;
        data.nextFlashAt = 0;
        data.flashOn = false;
        enemy.setVelocity(0, 0);
        enemy.anims.pause();
        enemy.setScale(cfg.CRUSHED_SCALE_X, cfg.CRUSHED_SCALE_Y);
        enemy.setTintFill(0xffffff);
        this._stopBossElectricEffect(data);
    }

    _killToupeiraChefe(enemy) {
        const cfg = enemy.patrolData?.bossCfg || GC.ENEMY.TOUPEIRA_CHEFE;
        const data = enemy.patrolData;
        if (!data || data.state === 'dying') return;

        data.state = 'dying';
        this._stopBossElectricEffect(data);
        enemy.body.enable = false;
        enemy.setVelocity(0, 0);
        enemy.anims.pause();
        enemy.clearTint();
        SoundManager.play('damage');

        this.scene.tweens.add({
            targets: enemy,
            scaleX: { from: 1.05, to: 1.35 },
            scaleY: { from: 0.95, to: 0.7 },
            alpha: { from: 1, to: 0.65 },
            duration: cfg.DEATH_CHARGE_MS / 4,
            yoyo: true,
            repeat: 1,
            ease: 'Sine.easeInOut',
            onUpdate: tween => {
                enemy.setTintFill(tween.totalProgress > 0.45 ? 0xffffff : 0xffcc66);
            },
            onComplete: () => this._explodeToupeiraChefe(enemy)
        });
    }

    _explodeToupeiraChefe(enemy) {
        if (!enemy.active) return;
        const cfg = enemy.patrolData?.bossCfg || GC.ENEMY.TOUPEIRA_CHEFE;
        const effects = this.scene.effectsManager;
        const x = enemy.x;
        const y = enemy.y - enemy.displayHeight / 2;

        const durationScale = cfg.DEATH_EFFECT_DURATION_SCALE;
        effects.createEnemyPopBurst(x, y, durationScale);
        effects.createEnemyPopBurst(x - 18, y - 12, durationScale);
        effects.createEnemyPopBurst(x + 18, y - 12, durationScale);
        effects.createEnemyPopBurst(x, y + 16, durationScale);
        SoundManager.play('enemyPop', {
            frequency: cfg.DEATH_SOUND_FREQUENCY,
            duration: cfg.DEATH_SOUND_DURATION,
            decay: cfg.DEATH_SOUND_DECAY,
            slide: cfg.DEATH_SOUND_SLIDE,
            filterQ: 1.1
        });
        this.scene.cameras.main.shake(520, 0.007);

        enemy.clearTint();
        this.scene.tweens.add({
            targets: enemy,
            scaleX: enemy.scaleX * 1.8,
            scaleY: enemy.scaleY * 1.8,
            alpha: 0,
            duration: cfg.DEATH_POP_MS,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                enemy.destroy();
                this.scene.spawnPrisonKey(x, y);
            }
        });
    }

    _hitSapoChefe(enemy) {
        const data = enemy.patrolData;
        const cfg = GC.ENEMY.SAPO_CHEFE_LARANJA;
        if (!data || data.state !== 'normal') return;

        data.health -= 1;
        data.hitsTaken += 1;
        SoundManager.play('damage');

        if (data.health <= 0) {
            this._killSapoChefe(enemy);
            return;
        }

        data.state = 'crushed';
        data.stateUntil = this.scene.time.now + cfg.CRUSHED_DURATION_MS;
        data.nextFlashAt = 0;
        data.flashOn = false;
        enemy.setVelocity(0, 0);
        enemy.anims.pause();
        enemy.setScale(cfg.CRUSHED_SCALE_X, cfg.CRUSHED_SCALE_Y);
        enemy.setTintFill(0xffffff);
    }

    _killSapoChefe(enemy) {
        const cfg = GC.ENEMY.SAPO_CHEFE_LARANJA;
        const data = enemy.patrolData;
        if (!data || data.state === 'dying') return;

        data.state = 'dying';
        this._stopBossElectricEffect(data);
        enemy.body.enable = false;
        enemy.setVelocity(0, 0);
        enemy.anims.pause();
        enemy.clearTint();
        SoundManager.play('damage');

        // Curta carga branca e pulsante antes do estouro, para dar peso ? derrota.
        this.scene.tweens.add({
            targets: enemy,
            scaleX: { from: 1.05, to: 1.35 },
            scaleY: { from: 0.95, to: 0.7 },
            alpha: { from: 1, to: 0.65 },
            duration: cfg.DEATH_CHARGE_MS / 4,
            yoyo: true,
            repeat: 1,
            ease: 'Sine.easeInOut',
            onUpdate: tween => {
                enemy.setTintFill(tween.totalProgress > 0.45 ? 0xffffff : 0xffcc66);
            },
            onComplete: () => this._explodeSapoChefe(enemy)
        });
    }

    _explodeSapoChefe(enemy) {
        if (!enemy.active) return;
        const cfg = GC.ENEMY.SAPO_CHEFE_LARANJA;
        const effects = this.scene.effectsManager;
        const x = enemy.x;
        const y = enemy.y;

        // Reaproveita o estouro do boneco em camadas para preencher o chefe 64x64.
        const durationScale = cfg.DEATH_EFFECT_DURATION_SCALE;
        effects.createEnemyPopBurst(x, y, durationScale);
        effects.createEnemyPopBurst(x - 18, y - 12, durationScale);
        effects.createEnemyPopBurst(x + 18, y - 12, durationScale);
        effects.createEnemyPopBurst(x, y + 16, durationScale);
        SoundManager.play('enemyPop', {
            frequency: cfg.DEATH_SOUND_FREQUENCY,
            duration: cfg.DEATH_SOUND_DURATION,
            decay: cfg.DEATH_SOUND_DECAY,
            slide: cfg.DEATH_SOUND_SLIDE,
            filterQ: 1.1
        });
        this.scene.cameras.main.shake(520, 0.007);

        enemy.clearTint();
        this.scene.tweens.add({
            targets: enemy,
            scaleX: enemy.scaleX * 1.8,
            scaleY: enemy.scaleY * 1.8,
            alpha: 0,
            duration: cfg.DEATH_POP_MS,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                enemy.destroy();
                this.scene.spawnPrisonKey(x, y);
            }
        });
    }

    _stunBoneco(enemy) {
        const data = enemy.patrolData;
        if (!data || data.state === 'vulnerable') return;

        data.state = 'vulnerable';
        data.vulnerableUntil = this.scene.time.now + GC.ENEMY.BONECO.VULNERABLE_MS;
        data.stompGraceUntil = this.scene.time.now + GC.ENEMY.BONECO.STOMP_GRACE_MS;
        enemy.setVelocityX(0);
        enemy.anims.play('boneco-vulnerable', true);
        SoundManager.play('damage');
    }

    /**
     * Morte do boneco (2ª pisada): estouro sonoro + visual, some rápido.
     * Origin nos pés → centro do sprite em y - displayHeight/2.
     */
    _killBoneco(enemy) {
        const cfg = GC.ENEMY.BONECO;
        const cx = enemy.x;
        const cy = enemy.y - enemy.displayHeight / 2;

        this.scene.effectsManager.createEnemyPopBurst(cx, cy);
        SoundManager.play('enemyPop');

        enemy.body.enable = false;
        this.scene.tweens.add({
            targets: enemy,
            scaleX: enemy.scaleX * 1.5,
            scaleY: enemy.scaleY * 1.5,
            alpha: 0,
            duration: cfg.POP_DURATION_MS,
            ease: 'Cubic.easeOut',
            onComplete: () => enemy.destroy()
        });
    }

    _killEnemy(enemy) {
        if (enemy.patrolData) this._stopBossElectricEffect(enemy.patrolData);
        this.scene.tweens.add({
            targets: enemy,
            scaleY: enemy.scaleY * 0.2,
            scaleX: enemy.scaleX * 1.3,
            alpha: 0,
            y: enemy.y + 16,
            duration: GC.ENEMY.KILL_DURATION_MS,
            ease: 'Power2',
            onComplete: () => enemy.destroy()
        });

        enemy.body.enable = false;
        SoundManager.play('damage');

        if (enemy.patrolData?.type === 'puppet') {
            enemy.patrolData.state = 'vanishing';
            this.scene.puppeteerBoss?.onPuppetStomped();
        }
    }
}
