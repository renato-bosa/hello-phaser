const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../mobile/native.js'), 'utf8');

function nativeGame({ native = true, activeScene = true, view = 'gameplay', won = false } = {}) {
    const listeners = new Map();
    const calls = { reset: 0, keyboard: 0, suspend: 0, resume: 0, refresh: 0, pause: 0 };
    const scene = {
        scene: { isActive: () => activeScene }, currentView: view, hasWon: won,
        input: { keyboard: { resetKeys: () => calls.keyboard++ } },
        pauseMenu: { show() { calls.pause++; scene.currentView = 'paused'; } }
    };
    const context = {
        window: {
            Capacitor: { isNativePlatform: () => native, registerPlugin: () => ({
                addListener: (name, listener) => listeners.set(name, listener)
            }) },
            virtualControls: { backJustPressed: false }, resetVirtualControls: () => calls.reset++
        },
        game: {
            scene: { getScene: () => scene, getScenes: () => [scene] },
            scale: { refresh: () => calls.refresh++ },
            sound: { locked: false, context: {
                suspend: () => calls.suspend++, resume: () => calls.resume++
            } }
        }
    };
    vm.runInNewContext(source, context);
    return { listeners, calls, scene, context };
}

test('sair pausa a fase e limpa entradas; retornar mantém a pausa para o jogador continuar', () => {
    const h = nativeGame();
    h.listeners.get('appStateChange')({ isActive: false });
    assert.equal(h.scene.currentView, 'paused');
    assert.equal(h.calls.suspend, 1);
    h.listeners.get('appStateChange')({ isActive: true });
    assert.equal(h.scene.currentView, 'paused');
    assert.equal(h.calls.pause, 1);
    assert.equal(h.calls.reset, 2);
    assert.equal(h.calls.keyboard, 2);
    assert.equal(h.calls.refresh, 1);
});

test('sair em menu, resgate ou vitória não abre pausa de uma fase inativa', () => {
    for (const options of [{ activeScene: false }, { view: 'rescuing' }, { won: true }, { view: 'paused' }]) {
        const h = nativeGame(options);
        h.listeners.get('appStateChange')({ isActive: false });
        assert.equal(h.calls.pause, 0);
        assert.equal(h.calls.suspend, 1);
    }
});

test('Voltar nativo usa o comando X; a versão web não registra callbacks nativos', () => {
    const h = nativeGame();
    h.listeners.get('backButton')();
    assert.equal(h.context.window.virtualControls.backJustPressed, true);
    assert.equal(nativeGame({ native: false }).listeners.size, 0);
});
