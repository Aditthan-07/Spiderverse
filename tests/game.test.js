'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function loadModule(relPath, sandbox) {
    const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    vm.runInContext(code, sandbox, { filename: relPath });
}

function createBaseSandbox() {
    const store = new Map();
    const noop = () => {};
    const mockCanvas = {
        width: 960,
        height: 540,
        style: {},
        addEventListener: noop,
        getContext: () => ({
            save: noop,
            restore: noop,
            translate: noop,
            rotate: noop,
            scale: noop,
            clearRect: noop,
            fillRect: noop,
            strokeRect: noop,
            beginPath: noop,
            closePath: noop,
            moveTo: noop,
            lineTo: noop,
            arc: noop,
            ellipse: noop,
            fill: noop,
            stroke: noop,
            fillText: noop,
            strokeText: noop,
            drawImage: noop,
            createLinearGradient: () => ({ addColorStop: noop }),
            createRadialGradient: () => ({ addColorStop: noop })
        })
    };

    const windowObj = {
        addEventListener: noop,
        removeEventListener: noop,
        innerWidth: 1280,
        innerHeight: 720,
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k)
        }
    };
    windowObj.window = windowObj;

    const sandbox = vm.createContext({
        window: windowObj,
        localStorage: windowObj.localStorage,
        document: {
            getElementById: (id) => (id === 'game-canvas' ? mockCanvas : null),
            querySelectorAll: () => []
        },
        Image: function MockImage() {
            this.complete = false;
            this.naturalWidth = 0;
            this.naturalHeight = 0;
        },
        Audio: function MockAudio() {
            this.loop = false;
            this.volume = 1;
            this.paused = true;
            this.addEventListener = noop;
            this.play = () => Promise.resolve();
            this.pause = noop;
        },
        performance: { now: () => 0 },
        requestAnimationFrame: noop,
        console,
        Math,
        Object,
        JSON,
        parseInt,
        parseFloat,
        setTimeout
    });

    return { sandbox, windowObj, mockCanvas, store };
}

test('all JS files parse without syntax errors', () => {
    const jsDir = path.join(ROOT, 'js');
    const files = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js'));
    assert.ok(files.length >= 13);
    for (const file of files) {
        const src = fs.readFileSync(path.join(jsDir, file), 'utf8');
        assert.doesNotThrow(() => new vm.Script(src, { filename: file }));
    }
});

test('referenced scripts, styles, sprites, and audio assets exist on disk', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const assetMatches = [
        ...html.matchAll(/(?:src|href)="(js\/[^"]+|css\/[^"]+|images\/[^"]+)"/g)
    ].map((m) => m[1]);

    assert.ok(assetMatches.length > 0);
    for (const rel of assetMatches) {
        assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing asset referenced in index.html: ${rel}`);
    }

    for (const jsFile of ['js/audio.js', 'js/enemy.js', 'js/player.js']) {
        const src = fs.readFileSync(path.join(ROOT, jsFile), 'utf8');
        const refs = [...src.matchAll(/['"]((?:audio|images)\/[^'"]+)['"]/g)].map((m) => m[1]);
        for (const rel of refs) {
            assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing asset referenced in ${jsFile}: ${rel}`);
        }
    }
});

test('WebSlingerStorage tracks high scores, stats, settings, and resets cleanly', () => {
    const { sandbox, windowObj, store } = createBaseSandbox();
    loadModule('js/storage.js', sandbox);
    const storage = windowObj.WebSlingerStorage;

    assert.equal(storage.getHighScore(), 0);
    assert.equal(storage.setHighScore(1500), true);
    assert.equal(storage.setHighScore(1200), false);
    assert.equal(storage.getHighScore(), 1500);
    assert.ok(store.has('webslinger_game_save_v2'));

    const isNew = storage.recordGameStats({
        score: 2500,
        distance: 420,
        combo: 6,
        enemiesDefeated: 9
    });
    assert.equal(isNew, true);
    assert.equal(storage.getHighScore(), 2500);

    storage.updateSettings({ difficulty: 'hard' });
    assert.equal(storage.getSettings().difficulty, 'hard');

    storage.resetStats();
    assert.equal(storage.getHighScore(), 0);
    assert.equal(storage.getSettings().difficulty, 'hard');
});

test('WebSlingerCamera handles lookahead clamping and screen-shake trauma', () => {
    const { sandbox, windowObj, mockCanvas } = createBaseSandbox();
    loadModule('js/storage.js', sandbox);
    loadModule('js/camera.js', sandbox);

    const camera = new windowObj.WebSlingerCamera(mockCanvas);
    camera.update(100, 1);
    assert.equal(camera.x, 0);

    camera.update(680, 1);
    assert.equal(camera.x, 500);

    camera.addTrauma(0.6);
    camera.addTrauma(0.8);
    assert.equal(camera.trauma, 1.0);

    camera.reset();
    assert.equal(camera.x, 0);
    assert.equal(camera.trauma, 0);

    windowObj.WebSlingerStorage.updateSettings({ screenShake: false });
    camera.addTrauma(0.5);
    assert.equal(camera.trauma, 0);
});

test('WebSlingerCity finds valid forward/overhead web anchors', () => {
    const { sandbox, windowObj, mockCanvas } = createBaseSandbox();
    loadModule('js/city.js', sandbox);

    const city = new windowObj.WebSlingerCity({ canvas: mockCanvas, ctx: mockCanvas.getContext('2d') });
    assert.ok(city.buildings.length >= 6);

    const anchor = city.findBestAnchor(120, 260);
    assert.ok(anchor !== null);
    assert.equal(typeof anchor.x, 'number');
    assert.equal(typeof anchor.y, 'number');
});

test('WebSlingerGame.prototype.rectIntersect evaluates AABB overlaps accurately', () => {
    const { sandbox, windowObj } = createBaseSandbox();
    loadModule('js/game.js', sandbox);

    const rectIntersect = windowObj.WebSlingerGame.prototype.rectIntersect;
    assert.equal(
        rectIntersect({ x: 0, y: 0, width: 20, height: 20 }, { x: 10, y: 10, width: 20, height: 20 }),
        true
    );
    assert.equal(
        rectIntersect({ x: 0, y: 0, width: 20, height: 20 }, { x: 30, y: 0, width: 20, height: 20 }),
        false
    );
    assert.equal(
        rectIntersect({ x: 0, y: 0, width: 20, height: 20 }, { x: 0, y: 30, width: 20, height: 20 }),
        false
    );
});

test('Enemy and LevelManager scale speed and cooldowns with difficultyMultiplier', () => {
    const { sandbox, windowObj, mockCanvas } = createBaseSandbox();
    loadModule('js/enemy.js', sandbox);
    loadModule('js/level.js', sandbox);

    const normalGame = { canvas: mockCanvas, ctx: mockCanvas.getContext('2d'), difficultyMultiplier: 1.0, enemies: [] };
    const hardGame = { canvas: mockCanvas, ctx: mockCanvas.getContext('2d'), difficultyMultiplier: 1.35, enemies: [] };
    const easyGame = { canvas: mockCanvas, ctx: mockCanvas.getContext('2d'), difficultyMultiplier: 0.8, enemies: [] };

    const normalDrone = new windowObj.WebSlingerEnemy(normalGame, { type: 'DRONE' });
    const hardDrone = new windowObj.WebSlingerEnemy(hardGame, { type: 'DRONE' });
    const easyDrone = new windowObj.WebSlingerEnemy(easyGame, { type: 'DRONE' });

    assert.equal(normalDrone.speed, 55);
    assert.ok(hardDrone.speed > normalDrone.speed);
    assert.ok(easyDrone.speed < normalDrone.speed);
    assert.ok(hardDrone.shootCooldown < normalDrone.shootCooldown);
    assert.ok(easyDrone.shootCooldown > normalDrone.shootCooldown);

    const normalLevel = new windowObj.WebSlingerLevelManager(normalGame);
    const hardLevel = new windowObj.WebSlingerLevelManager(hardGame);
    normalLevel.onEnemyDefeated();
    hardLevel.onEnemyDefeated();
    assert.ok(hardLevel.spawnTimer < normalLevel.spawnTimer);
});

test('SpiderMan street bounce releases active swing cleanly', () => {
    const { sandbox, windowObj, mockCanvas } = createBaseSandbox();
    loadModule('js/player.js', sandbox);

    const game = {
        canvas: mockCanvas,
        ctx: mockCanvas.getContext('2d'),
        camera: { x: 0, addTrauma: () => {} },
        enemyProjectiles: [],
        gameover: () => {}
    };
    const player = new windowObj.WebSlingerPlayer(game);
    player.isSwinging = true;
    player.anchor = { x: 200, y: 10 };
    player.webLength = 600;
    player.swingAngle = 0;

    player.update(0.016, { swing: true, left: false, right: false, down: false, jumpPressed: false, swingPressed: false, sprint: false });
    assert.equal(player.isSwinging, false);
    assert.equal(player.anchor, null);
    assert.equal(player.vy, -540);
});

test('LevelManager.levelUp delegates HUD flash animation to UIManager', () => {
    const { sandbox, windowObj, mockCanvas } = createBaseSandbox();
    loadModule('js/level.js', sandbox);

    let flashed = 0;
    const game = {
        canvas: mockCanvas,
        ctx: mockCanvas.getContext('2d'),
        enemies: [],
        player: { x: 0, y: 0, width: 38, addWeb: () => {}, heal: () => {} },
        ui: { triggerLevelUpFlash: () => { flashed++; } }
    };
    const lvl = new windowObj.WebSlingerLevelManager(game);
    lvl.levelUp();
    assert.equal(lvl.currentLevel, 2);
    assert.equal(flashed, 1);
});

test('UIManager.updateHUD caches DOM writes across unchanged frames', () => {
    const { sandbox, windowObj } = createBaseSandbox();
    loadModule('js/storage.js', sandbox);

    let healthWrites = 0;
    let scoreWrites = 0;
    const makeNode = (onSet) => ({
        style: {},
        classList: { add: () => {}, remove: () => {} },
        set innerHTML(v) { this._html = v; if (onSet) onSet(); },
        get innerHTML() { return this._html || ''; },
        set textContent(v) { this._txt = v; if (onSet) onSet(); },
        get textContent() { return this._txt || ''; }
    });

    const elements = {
        'hud-score': makeNode(() => { scoreWrites++; }),
        'hud-highscore': makeNode(),
        'hud-health': makeNode(() => { healthWrites++; }),
        'hud-web-fill': makeNode(),
        'hud-web-text': makeNode(),
        'hud-level-text': makeNode(),
        'hud-tutorial-prompt': makeNode(),
        'hud-combo-badge': makeNode(),
        'hud-combo-text': makeNode(),
        'hud-boost-badge': makeNode(),
        'hud-boost-timer': makeNode()
    };
    sandbox.document.getElementById = (id) => elements[id] || null;

    loadModule('js/ui.js', sandbox);
    const ui = new windowObj.WebSlingerUI({
        enemies: [],
        levelManager: { currentLevel: 1, villainsDefeatedInLevel: 0, currentConfig: { name: 'PATROL', villainsRequired: 3 } }
    });

    const player = { health: 5, maxHealth: 5, web: 35, maxWeb: 50, isSwinging: false, y: 100, spiderSenseTimer: 0 };
    ui.updateHUD(player, 100, 500, 10, 1);
    ui.updateHUD(player, 100, 500, 10, 1);

    assert.equal(healthWrites, 1);
    assert.equal(scoreWrites, 1);
});
