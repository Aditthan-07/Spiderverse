/**
 * Web Slinger: City Rush - UI Manager
 * Features interactive on-screen tutorial hints, clear mission tracker, and glassmorphism HUD.
 */
(function(window) {
    'use strict';

    /**
     * Manages DOM HUD updates, menu navigation, settings synchronization, and modals.
     * @constructor
     * @param {Object} game
     */
    function UIManager(game) {
        this.game = game;
        this.dom = {
            mainMenu: document.getElementById('main-menu'),
            hud: document.getElementById('hud'),
            modalOverlay: document.getElementById('modal-overlay'),
            pauseModal: document.getElementById('modal-pause'),
            gameoverModal: document.getElementById('modal-gameover'),
            howToPlayModal: document.getElementById('modal-how-to-play'),
            settingsModal: document.getElementById('modal-settings'),
            confirmResetModal: document.getElementById('modal-confirm-reset'),
            
            scoreDisplay: document.getElementById('hud-score'),
            highScoreDisplay: document.getElementById('hud-highscore'),
            healthContainer: document.getElementById('hud-health'),
            webBarFill: document.getElementById('hud-web-fill'),
            webText: document.getElementById('hud-web-text'),
            comboBadge: document.getElementById('hud-combo-badge'),
            comboText: document.getElementById('hud-combo-text'),
            boostBadge: document.getElementById('hud-boost-badge'),
            boostTimer: document.getElementById('hud-boost-timer'),

            missionText: document.getElementById('hud-level-text'),
            tutorialPrompt: document.getElementById('hud-tutorial-prompt'),

            finalScore: document.getElementById('go-final-score'),
            bestScore: document.getElementById('go-best-score'),
            goEnemies: document.getElementById('go-enemies'),
            goDistance: document.getElementById('go-distance'),
            goMaxCombo: document.getElementById('go-max-combo'),
            goNewRecord: document.getElementById('go-new-record'),
            goCause: document.getElementById('go-cause'),

            menuHighScore: document.getElementById('menu-high-score'),
            hudMuteToggle: document.getElementById('hud-mute-toggle'),

            settingMusicToggle: document.getElementById('setting-music-toggle'),
            settingSoundtrack: document.getElementById('setting-soundtrack'),
            settingSoundToggle: document.getElementById('setting-sound-toggle'),
            settingMusicVol: document.getElementById('setting-music-vol'),
            settingSoundVol: document.getElementById('setting-sound-vol'),
            settingDifficulty: document.getElementById('setting-difficulty'),
            settingShake: document.getElementById('setting-shake'),
            settingParticles: document.getElementById('setting-particles'),
            settingResetStats: document.getElementById('setting-reset-stats'),
            resetStatusMsg: document.getElementById('reset-status-msg'),
            btnConfirmReset: document.getElementById('btn-confirm-reset'),
            btnCancelReset: document.getElementById('btn-cancel-reset')
        };

        this._hudCache = {};
        this._levelFlashTimer = null;

        this.initEventListeners();
        this.syncSettingsUI();
        this.updateMenuStats();
    }

    UIManager.prototype.initEventListeners = function() {
        var self = this;
        var audio = window.WebSlingerAudio;

        function clickSound() {
            if (audio) audio.playSfx('click');
        }

        var btnPlay = document.getElementById('btn-play');
        if (btnPlay) {
            btnPlay.addEventListener('click', function() {
                clickSound();
                self.game.start();
            });
        }

        var btnHowToPlay = document.getElementById('btn-how-to-play');
        if (btnHowToPlay) {
            btnHowToPlay.addEventListener('click', function() {
                clickSound();
                self.showModal('how-to-play');
            });
        }

        var btnSettings = document.getElementById('btn-settings');
        if (btnSettings) {
            btnSettings.addEventListener('click', function() {
                clickSound();
                self.showModal('settings');
            });
        }

        var btnResume = document.getElementById('btn-resume');
        if (btnResume) {
            btnResume.addEventListener('click', function() {
                clickSound();
                self.game.resume();
            });
        }

        var btnRestartPause = document.getElementById('btn-restart-pause');
        if (btnRestartPause) {
            btnRestartPause.addEventListener('click', function() {
                clickSound();
                self.game.restart();
            });
        }

        var btnMenuPause = document.getElementById('btn-menu-pause');
        if (btnMenuPause) {
            btnMenuPause.addEventListener('click', function() {
                clickSound();
                self.game.goToMenu();
            });
        }

        var btnRetry = document.getElementById('btn-retry');
        if (btnRetry) {
            btnRetry.addEventListener('click', function() {
                clickSound();
                self.game.restart();
            });
        }

        var btnMenuGo = document.getElementById('btn-menu-gameover');
        if (btnMenuGo) {
            btnMenuGo.addEventListener('click', function() {
                clickSound();
                self.game.goToMenu();
            });
        }

        var closeButtons = document.querySelectorAll('.modal-close');
        closeButtons.forEach(function(btn) {
            btn.addEventListener('click', function() {
                clickSound();
                self.hideModals();
            });
        });

        var hudMute = this.dom.hudMuteToggle;
        if (hudMute) {
            hudMute.addEventListener('click', function() {
                var s = (window.WebSlingerStorage && window.WebSlingerStorage.getSettings()) || {};
                var newState = !(s.musicEnabled || s.soundEnabled);
                if (audio) {
                    audio.setMusicEnabled(newState);
                    audio.setSoundEnabled(newState);
                } else if (window.WebSlingerStorage) {
                    window.WebSlingerStorage.updateSettings({ musicEnabled: newState, soundEnabled: newState });
                }
                self.syncSettingsUI();
                if (newState) clickSound();
            });
        }

        if (this.dom.settingMusicToggle) {
            this.dom.settingMusicToggle.addEventListener('change', function(e) {
                if (audio) audio.setMusicEnabled(e.target.checked);
                self.syncSettingsUI();
            });
        }

        if (this.dom.settingSoundtrack) {
            this.dom.settingSoundtrack.addEventListener('change', function(e) {
                var idx = parseInt(e.target.value, 10);
                if (audio) audio.setTrack(idx);
            });
        }

        if (this.dom.settingSoundToggle) {
            this.dom.settingSoundToggle.addEventListener('change', function(e) {
                if (audio) audio.setSoundEnabled(e.target.checked);
                self.syncSettingsUI();
            });
        }

        if (this.dom.settingMusicVol) {
            this.dom.settingMusicVol.addEventListener('input', function(e) {
                if (audio) audio.setMusicVolume(parseFloat(e.target.value));
            });
        }

        if (this.dom.settingSoundVol) {
            this.dom.settingSoundVol.addEventListener('input', function(e) {
                if (audio) audio.setSoundVolume(parseFloat(e.target.value));
            });
        }

        if (this.dom.settingDifficulty) {
            this.dom.settingDifficulty.addEventListener('change', function(e) {
                window.WebSlingerStorage.updateSettings({ difficulty: e.target.value });
                self.game.applyDifficulty();
            });
        }

        if (this.dom.settingShake) {
            this.dom.settingShake.addEventListener('change', function(e) {
                window.WebSlingerStorage.updateSettings({ screenShake: e.target.checked });
            });
        }

        if (this.dom.settingParticles) {
            this.dom.settingParticles.addEventListener('change', function(e) {
                window.WebSlingerStorage.updateSettings({ particles: e.target.checked });
            });
        }

        if (this.dom.settingResetStats) {
            this.dom.settingResetStats.addEventListener('click', function() {
                clickSound();
                self.showModal('confirm-reset');
            });
        }

        if (this.dom.btnConfirmReset) {
            this.dom.btnConfirmReset.addEventListener('click', function() {
                if (window.WebSlingerStorage) {
                    window.WebSlingerStorage.resetStats();
                }
                self.updateMenuStats();
                clickSound();
                self.showModal('settings');
                if (self.dom.resetStatusMsg) {
                    self.dom.resetStatusMsg.textContent = 'Records cleared!';
                    setTimeout(function() {
                        if (self.dom.resetStatusMsg) self.dom.resetStatusMsg.textContent = '';
                    }, 2500);
                }
            });
        }

        if (this.dom.btnCancelReset) {
            this.dom.btnCancelReset.addEventListener('click', function() {
                clickSound();
                self.showModal('settings');
            });
        }
    };

    /**
     * Synchronizes Settings modal controls with values stored in `WebSlingerStorage`.
     */
    UIManager.prototype.syncSettingsUI = function() {
        var s = (window.WebSlingerStorage && window.WebSlingerStorage.getSettings()) || {};
        if (this.dom.settingMusicToggle) this.dom.settingMusicToggle.checked = !!s.musicEnabled;
        if (this.dom.settingSoundtrack) this.dom.settingSoundtrack.value = s.soundtrackIndex !== undefined ? s.soundtrackIndex : 0;
        if (this.dom.settingSoundToggle) this.dom.settingSoundToggle.checked = !!s.soundEnabled;
        if (this.dom.settingMusicVol) this.dom.settingMusicVol.value = s.musicVolume !== undefined ? s.musicVolume : 0.6;
        if (this.dom.settingSoundVol) this.dom.settingSoundVol.value = s.soundVolume !== undefined ? s.soundVolume : 0.8;
        if (this.dom.settingDifficulty) this.dom.settingDifficulty.value = s.difficulty || 'normal';
        if (this.dom.settingShake) this.dom.settingShake.checked = s.screenShake !== false;
        if (this.dom.settingParticles) this.dom.settingParticles.checked = s.particles !== false;
        if (this.dom.hudMuteToggle) {
            var isAudible = (s.musicEnabled !== false) || (s.soundEnabled !== false);
            this.dom.hudMuteToggle.textContent = isAudible ? '🔊' : '🔇';
        }
    };

    UIManager.prototype.updateMenuStats = function() {
        var high = (window.WebSlingerStorage && window.WebSlingerStorage.getHighScore()) || 0;
        if (this.dom.menuHighScore) this.dom.menuHighScore.textContent = high.toLocaleString();
        if (this.dom.highScoreDisplay) this.dom.highScoreDisplay.textContent = high.toLocaleString();
    };

    UIManager.prototype.showMainMenu = function() {
        if (this.dom.mainMenu) this.dom.mainMenu.style.display = 'flex';
        if (this.dom.hud) this.dom.hud.style.display = 'none';
        this.hideModals();
        this.updateMenuStats();
    };

    UIManager.prototype.showGameHUD = function() {
        if (this.dom.mainMenu) this.dom.mainMenu.style.display = 'none';
        if (this.dom.hud) this.dom.hud.style.display = 'flex';
        this.hideModals();
    };

    UIManager.prototype.showModal = function(name) {
        if (this.dom.modalOverlay) this.dom.modalOverlay.style.display = 'flex';
        var modals = [
            this.dom.pauseModal,
            this.dom.gameoverModal,
            this.dom.howToPlayModal,
            this.dom.settingsModal,
            this.dom.confirmResetModal
        ];
        modals.forEach(function(m) { if (m) m.style.display = 'none'; });

        if (name === 'pause' && this.dom.pauseModal) this.dom.pauseModal.style.display = 'block';
        if (name === 'gameover' && this.dom.gameoverModal) this.dom.gameoverModal.style.display = 'block';
        if (name === 'how-to-play' && this.dom.howToPlayModal) this.dom.howToPlayModal.style.display = 'block';
        if (name === 'settings' && this.dom.settingsModal) this.dom.settingsModal.style.display = 'block';
        if (name === 'confirm-reset' && this.dom.confirmResetModal) this.dom.confirmResetModal.style.display = 'block';
    };

    UIManager.prototype.hideModals = function() {
        if (this.dom.modalOverlay) this.dom.modalOverlay.style.display = 'none';
    };

    /**
     * Populates and displays the Game Over summary modal.
     * @param {{score?: number, highScore?: number, enemiesDefeated?: number, distance?: number, maxCombo?: number, isNewHigh?: boolean, cause?: string}} stats
     */
    UIManager.prototype.showGameOver = function(stats) {
        this.showModal('gameover');
        if (this.dom.finalScore) this.dom.finalScore.textContent = (stats.score || 0).toLocaleString();
        if (this.dom.bestScore) this.dom.bestScore.textContent = (stats.highScore || 0).toLocaleString();
        if (this.dom.goEnemies) this.dom.goEnemies.textContent = stats.enemiesDefeated || 0;
        if (this.dom.goDistance) this.dom.goDistance.textContent = (Math.floor(stats.distance || 0)) + ' m';
        if (this.dom.goMaxCombo) this.dom.goMaxCombo.textContent = 'x' + (stats.maxCombo || 1);
        if (this.dom.goCause) this.dom.goCause.textContent = stats.cause || 'MISSION FAILED';

        if (this.dom.goNewRecord) {
            this.dom.goNewRecord.style.display = stats.isNewHigh ? 'inline-block' : 'none';
        }
    };

    /**
     * Updates HUD health hearts, web gauge, mission label, combo/boost badges, and tutorial prompts.
     * @param {Object} player
     * @param {number} score
     * @param {number} highScore
     * @param {number} distance
     * @param {number} combo
     */
    UIManager.prototype.updateHUD = function(player, score, highScore, distance, combo) {
        if (!player) return;

        var cache = this._hudCache;
        var scoreInt = Math.floor(score);
        if (this.dom.scoreDisplay && cache.score !== scoreInt) {
            cache.score = scoreInt;
            this.dom.scoreDisplay.textContent = scoreInt.toLocaleString();
        }

        var highInt = Math.floor(highScore);
        if (this.dom.highScoreDisplay && cache.highScore !== highInt) {
            cache.highScore = highInt;
            this.dom.highScoreDisplay.textContent = highInt.toLocaleString();
        }

        if (this.dom.healthContainer && (cache.health !== player.health || cache.maxHealth !== player.maxHealth)) {
            cache.health = player.health;
            cache.maxHealth = player.maxHealth;
            var heartsHtml = '';
            for (var i = 0; i < player.maxHealth; i++) {
                if (i < player.health) {
                    heartsHtml += '<span class="hud-heart full">♥</span>';
                } else {
                    heartsHtml += '<span class="hud-heart empty">♡</span>';
                }
            }
            this.dom.healthContainer.innerHTML = heartsHtml;
        }

        if (this.dom.webBarFill && this.dom.webText && (cache.web !== player.web || cache.maxWeb !== player.maxWeb)) {
            cache.web = player.web;
            cache.maxWeb = player.maxWeb;
            var webPercent = Math.max(0, Math.min(100, (player.web / player.maxWeb) * 100));
            this.dom.webBarFill.style.width = webPercent + '%';
            this.dom.webText.textContent = player.web + ' / ' + player.maxWeb;
            if (player.web <= 10) {
                this.dom.webBarFill.classList.add('low-ammo');
            } else {
                this.dom.webBarFill.classList.remove('low-ammo');
            }
        }

        var lvl = this.game.levelManager;
        if (lvl && this.dom.missionText) {
            var missionStr = 'LEVEL ' + lvl.currentLevel + ' — ' + lvl.currentConfig.name + ' (' + lvl.villainsDefeatedInLevel + '/' + lvl.currentConfig.villainsRequired + ' DEFEATED)';
            if (cache.mission !== missionStr) {
                cache.mission = missionStr;
                this.dom.missionText.textContent = missionStr;
            }
        }

        if (this.dom.tutorialPrompt) {
            var promptKey = 'none';
            var promptHtml = '';
            if (!player.isSwinging && player.y > 220) {
                promptKey = 'swing';
                promptHtml = '🕸️ <strong>HOLD [W / ↑ / CLICK] TO SWING</strong> ➔ <strong>RELEASE TO LAUNCH!</strong>';
            } else if (player.isSwinging) {
                promptKey = 'release';
                promptHtml = '🚀 <strong>RELEASE [SWING] AT APEX TO CATAPULT ACROSS SKYLINE!</strong>';
            } else if (this.game.enemies.length > 0) {
                promptKey = 'combat';
                promptHtml = '🎯 <strong>PRESS [J] OR RIGHT-CLICK TO SHOOT WEBS &bull; SWING/SPRINT TO SLAM!</strong>';
            }

            if (cache.promptKey !== promptKey) {
                cache.promptKey = promptKey;
                if (promptKey === 'none') {
                    this.dom.tutorialPrompt.style.display = 'none';
                } else {
                    this.dom.tutorialPrompt.innerHTML = promptHtml;
                    this.dom.tutorialPrompt.style.display = 'block';
                }
            }
        }

        if (this.dom.comboBadge && this.dom.comboText && cache.combo !== combo) {
            cache.combo = combo;
            if (combo > 1) {
                this.dom.comboBadge.style.display = 'flex';
                this.dom.comboText.textContent = 'COMBO x' + combo;
            } else {
                this.dom.comboBadge.style.display = 'none';
            }
        }

        if (this.dom.boostBadge && this.dom.boostTimer) {
            var boostText = player.spiderSenseTimer > 0 ? player.spiderSenseTimer.toFixed(1) + 's' : '';
            if (cache.boostText !== boostText) {
                cache.boostText = boostText;
                if (boostText) {
                    this.dom.boostBadge.style.display = 'flex';
                    this.dom.boostTimer.textContent = boostText;
                } else {
                    this.dom.boostBadge.style.display = 'none';
                }
            }
        }
    };

    /**
     * Highlights the HUD level badge briefly when advancing to a new stage.
     */
    UIManager.prototype.triggerLevelUpFlash = function() {
        var badge = this.dom.missionText && this.dom.missionText.parentElement;
        if (!badge) return;
        badge.classList.add('level-up-flash');
        if (this._levelFlashTimer) {
            clearTimeout(this._levelFlashTimer);
        }
        this._levelFlashTimer = setTimeout(function() {
            badge.classList.remove('level-up-flash');
        }, 2500);
    };

    window.WebSlingerUI = UIManager;
})(window);
