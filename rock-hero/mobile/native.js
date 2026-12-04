/* O bridge é injetado pelo Capacitor. Este arquivo só entra no pacote Android. */
(function initNativeGame() {
    if (!window.Capacitor?.isNativePlatform()) return;
    const app = window.Capacitor.registerPlugin('App');

    function resetControls() {
        window.resetVirtualControls?.();
        for (const scene of game.scene.getScenes(true)) {
            scene.input.keyboard?.resetKeys();
        }
    }

    app.addListener('backButton', () => {
        // Usa a mesma navegação do botão X, inclusive nos menus e na pausa.
        if (window.virtualControls) window.virtualControls.backJustPressed = true;
    });

    app.addListener('appStateChange', ({ isActive }) => {
        resetControls();
        if (!isActive) {
            const scene = game.scene.getScene('GameScene');
            if (scene?.scene.isActive() && scene.currentView === 'gameplay' && !scene.hasWon) {
                scene.pauseMenu.show();
            }
            // Phaser também trata visibilitychange; preserva a pausa explícita da fase.
            game.sound.context?.suspend();
        } else {
            game.scale.refresh();
            if (!game.sound.locked) game.sound.context?.resume();
        }
    });
})();
