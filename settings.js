class SettingsPage {
    constructor() {
        this.elements = {
            nav: document.getElementById('settingsNav'),
            content: document.querySelector('.settings-content'),
            darkModeToggle: document.getElementById('darkModeToggle'),
            appLanguage: document.getElementById('appLanguage'),
            contentLocation: document.getElementById('contentLocation'),
            displayNameInput: document.getElementById('displayNameInput'),
            saveButtons: document.querySelectorAll('.btn-save'),
            clearHistoryBtn: document.getElementById('clearHistoryBtn'),
            pauseHistoryBtn: document.getElementById('pauseHistoryBtn')
        };
        this.currentTab = 'account';
        this.init();
    }

    init() {
        this.loadInitialSettings();
        this.setupEventListeners();
        this.switchTab(this.currentTab);
        this.checkLogin();
    }
    
    checkLogin() {
        if (!localStorage.getItem('mystage_user')) {
             if (window.confirm('You must be logged in to view settings. Go to Login page?')) {
                window.location.href = 'login.html';
            } else {
                window.location.href = 'home.html';
            }
        }
    }

    loadInitialSettings() {
        // Load settings from localStorage (mocking database retrieval)
        const settings = JSON.parse(localStorage.getItem('mystage_settings') || '{}');
        const user = JSON.parse(localStorage.getItem('mystage_user') || '{"displayName": "Demo User", "email": "demo@mystage.com"}');

        // Apply general settings
        const isDarkMode = settings.darkMode === true || window.matchMedia('(prefers-color-scheme: dark)').matches;
        this.elements.darkModeToggle.checked = isDarkMode;
        document.body.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');

        this.elements.appLanguage.value = settings.appLanguage || 'en';
        this.elements.contentLocation.value = settings.contentLocation || 'in';
        
        // Apply account settings
        this.elements.displayNameInput.value = user.displayName;
        document.getElementById('emailInput').value = user.email;
        
        // Apply privacy settings (example)
        document.getElementById('privateSubsToggle').checked = settings.privateSubs !== false; // Default true
    }

    setupEventListeners() {
        // Tab switching
        this.elements.nav.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = item.dataset.tab;
                this.switchTab(tab);
            });
        });
        
        // Save buttons for specific settings
        this.elements.saveButtons.forEach(btn => {
            btn.addEventListener('click', () => this.saveSetting(btn.dataset.setting));
        });

        // Clear history button
        this.elements.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        
        // Pause history button
        this.elements.pauseHistoryBtn.addEventListener('click', () => this.togglePauseHistory());
        
        // Language/Location dropdowns (save immediately on change for simplicity)
        this.elements.appLanguage.addEventListener('change', () => this.saveGeneralSettings());
        this.elements.contentLocation.addEventListener('change', () => this.saveGeneralSettings());
    }

    switchTab(tabName) {
        // Deactivate all nav items and content tabs
        this.elements.nav.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        this.elements.content.querySelectorAll('.settings-tab').forEach(tab => {
            tab.classList.remove('active');
        });

        // Activate selected nav item and content tab
        this.elements.nav.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}Tab`).classList.add('active');
        
        this.currentTab = tabName;
    }

    saveSetting(settingKey) {
        let settings = JSON.parse(localStorage.getItem('mystage_settings') || '{}');
        let user = JSON.parse(localStorage.getItem('mystage_user') || '{}');
        
        try {
            switch (settingKey) {
                case 'displayName':
                    const newName = this.elements.displayNameInput.value.trim();
                    if (newName) {
                        user.displayName = newName;
                        localStorage.setItem('mystage_user', JSON.stringify(user));
                        this.showToast('Display Name updated successfully!', 'success');
                    }
                    break;
                case 'playback':
                    // Example: Save Playback setting
                    settings.defaultQuality = document.getElementById('defaultQuality').value;
                    settings.hdOnWifi = document.getElementById('hdOnWifiToggle').checked;
                    settings.autoplay = document.getElementById('autoplayToggle').checked;
                    localStorage.setItem('mystage_settings', JSON.stringify(settings));
                    this.showToast('Playback settings saved.', 'success');
                    break;
                case 'privacy':
                    // Example: Save Privacy setting
                    settings.privateSubs = document.getElementById('privateSubsToggle').checked;
                    localStorage.setItem('mystage_settings', JSON.stringify(settings));
                    this.showToast('Privacy settings saved.', 'success');
                    break;
            }
        } catch (error) {
            this.showToast('Could not save setting.', 'error');
        }
    }
    
    saveGeneralSettings() {
        let settings = JSON.parse(localStorage.getItem('mystage_settings') || '{}');
        
        settings.appLanguage = this.elements.appLanguage.value;
        settings.contentLocation = this.elements.contentLocation.value;
        
        localStorage.setItem('mystage_settings', JSON.stringify(settings));
        this.showToast('General settings updated.', 'success');
    }
    
    clearHistory() {
        if (confirm('Are you sure you want to clear your entire watch and search history? This cannot be undone.')) {
            // Mock API call to clear history
            localStorage.removeItem('mystage_history');
            localStorage.removeItem('mystage_search_history');
            this.showToast('History cleared successfully!', 'success');
        }
    }

    togglePauseHistory() {
        const btn = this.elements.pauseHistoryBtn;
        const isPaused = btn.classList.toggle('active');
        
        if (isPaused) {
            btn.innerHTML = '<i class="fas fa-play"></i> Resume History';
            this.showToast('Watch and search history paused.', 'info');
        } else {
            btn.innerHTML = '<i class="fas fa-pause"></i> Pause History';
            this.showToast('Watch and search history resumed.', 'info');
        }
    }

    showToast(message, type = 'info') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
        }
    }
}

// Global function required for the Dark Mode toggle in index.js
function toggleDarkMode() {
    if (window.myStageApp) {
        window.myStageApp.toggleDarkMode();
    }
    // Also save the preference in settings
    let settings = JSON.parse(localStorage.getItem('mystage_settings') || '{}');
    settings.darkMode = document.getElementById('darkModeToggle').checked;
    localStorage.setItem('mystage_settings', JSON.stringify(settings));
}


document.addEventListener('DOMContentLoaded', () => {
    // We assume index.js is loaded first to provide window.myStageApp
    window.settingsPage = new SettingsPage();
});