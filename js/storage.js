/**
 * Web Slinger: City Rush - Storage Manager
 * Handles persistent game settings, statistics, and high scores using localStorage.
 */
(function(window) {
    'use strict';

    var STORAGE_KEY = 'webslinger_game_save_v2';

    var defaultData = {
        highScore: 0,
        bestDistance: 0,
        bestCombo: 0,
        enemiesDefeatedTotal: 0,
        gamesPlayed: 0,
        settings: {
            musicEnabled: true,
            soundEnabled: true,
            musicVolume: 0.6,
            soundVolume: 0.8,
            soundtrackIndex: 0,
            difficulty: 'normal', // 'easy', 'normal', 'hard'
            screenShake: true,
            particles: true
        }
    };

    /**
     * Persistent storage wrapper backed by `localStorage` with an in-memory fallback.
     * @namespace WebSlingerStorage
     */
    var Storage = {
        data: null,

        /**
         * Initializes storage by loading saved state or persisting defaults.
         * @returns {Object} The Storage instance.
         */
        init: function() {
            try {
                var stored = localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    this.data = JSON.parse(stored);
                    this.data.settings = Object.assign({}, defaultData.settings, this.data.settings || {});
                } else {
                    this.data = JSON.parse(JSON.stringify(defaultData));
                    this.save();
                }
            } catch (e) {
                console.warn('LocalStorage not accessible, using memory state:', e);
                this.data = JSON.parse(JSON.stringify(defaultData));
            }
            return this;
        },

        /**
         * Persists the current data object to `localStorage`.
         */
        save: function() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
            } catch (e) {
                console.warn('Could not save to localStorage:', e);
            }
        },

        /**
         * Returns the all-time highest recorded score.
         * @returns {number}
         */
        getHighScore: function() {
            if (!this.data) this.init();
            return (this.data && this.data.highScore) || 0;
        },

        /**
         * Updates the stored high score if `score` exceeds the previous record.
         * @param {number} score - Score achieved in the completed run.
         * @returns {boolean} True if a new high score was set.
         */
        setHighScore: function(score) {
            if (!this.data) this.init();
            if (score > (this.data.highScore || 0)) {
                this.data.highScore = score;
                this.save();
                return true; // New record
            }
            return false;
        },

        /**
         * Records end-of-run statistics and returns whether a new high score was reached.
         * @param {{score?: number, distance?: number, combo?: number, enemiesDefeated?: number}} stats
         * @returns {boolean} True if a new high score was set.
         */
        recordGameStats: function(stats) {
            if (!this.data) this.init();
            this.data.gamesPlayed = (this.data.gamesPlayed || 0) + 1;
            if (stats.distance > (this.data.bestDistance || 0)) {
                this.data.bestDistance = stats.distance;
            }
            if (stats.combo > (this.data.bestCombo || 0)) {
                this.data.bestCombo = stats.combo;
            }
            if (stats.enemiesDefeated) {
                this.data.enemiesDefeatedTotal = (this.data.enemiesDefeatedTotal || 0) + stats.enemiesDefeated;
            }
            var isNewHigh = this.setHighScore(stats.score || 0);
            this.save();
            return isNewHigh;
        },

        /**
         * Returns the active user settings object.
         * @returns {Object}
         */
        getSettings: function() {
            if (!this.data) this.init();
            return this.data.settings;
        },

        /**
         * Merges partial settings updates and persists them.
         * @param {Object} newSettings - Key/value pairs to merge into settings.
         * @returns {Object} Updated settings object.
         */
        updateSettings: function(newSettings) {
            if (!this.data) this.init();
            this.data.settings = Object.assign(this.data.settings, newSettings);
            this.save();
            return this.data.settings;
        },

        /**
         * Resets lifetime score, distance, combo, and defeat records while keeping settings.
         */
        resetStats: function() {
            if (!this.data) this.init();
            this.data.highScore = 0;
            this.data.bestDistance = 0;
            this.data.bestCombo = 0;
            this.data.enemiesDefeatedTotal = 0;
            this.save();
        }
    };

    Storage.init();
    window.WebSlingerStorage = Storage;
})(window);
