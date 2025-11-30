class MyStageApp {
    constructor() {
        this.isSidebarOpen = true;
        this.currentTheme = this.getPreferredTheme();
        this.currentLanguage = 'en';
        this.userData = null;
        this.init();
    }

    async init() {
        await this.loadUserData();
        this.setupEventListeners();
        this.setupTheme();
        this.setupSearch();
        this.setupMobileNavigation();
        this.setupSmoothAnimations();
        this.loadFeaturedVideos();
        this.updateStats();
        this.setupModals();
        this.setupNavigation();
    }

    setupNavigation() {
        // Setup all navigation links
        this.setupSidebarNavigation();
        this.setupHeaderNavigation();
        this.setupMobileNavigation();
    }

    setupSidebarNavigation() {
        // Sidebar navigation items
        const navItems = {
            'home.html': 'Home',
            'trending.html': 'Trending', 
            'explore.html': 'Explore',
            'subscriptions.html': 'Subscriptions',
            'history.html': 'History',
            'watch_later.html': 'Watch Later',
            'liked_videos.html': 'Liked Videos',
            'downloads.html': 'Downloads',
            'settings.html': 'Settings'
        };

        // Add click listeners to all sidebar items
        document.querySelectorAll('.sidebar-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const href = item.getAttribute('href');
                if (href && href !== '#') {
                    window.location.href = href;
                }
            });
        });
    }

    setupHeaderNavigation() {
        // Header navigation setup
        document.getElementById('createBtn')?.addEventListener('click', () => {
            window.location.href = 'upload.html';
        });

        document.getElementById('notificationsBtn')?.addEventListener('click', () => {
            window.location.href = 'notifications.html';
        });
    }

    // ... (rest of your existing code remains exactly the same)
    async loadUserData() {
        try {
            const user = localStorage.getItem('mystage_user');
            if (user) {
                this.userData = JSON.parse(user);
                this.updateUserUI();
            } else {
                this.showToast('Please log in to access all features', 'info');
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    updateUserUI() {
        const userAvatar = document.getElementById('userAvatar');
        if (userAvatar && this.userData?.avatar) {
            userAvatar.innerHTML = `<img src="${this.userData.avatar}" alt="User">`;
        }
    }

    setupEventListeners() {
        // Menu toggle
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle) {
            menuToggle.addEventListener('click', () => this.toggleSidebar());
        }

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        const voiceSearch = document.getElementById('voiceSearch');

        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.handleSearch());
        }

        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleSearch();
            });

            searchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });
        }

        if (voiceSearch) {
            voiceSearch.addEventListener('click', () => this.startVoiceSearch());
        }

        // Click outside to close sidebar on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && !e.target.closest('.sidebar') && !e.target.closest('.menu-btn')) {
                this.closeSidebar();
            }
        });

        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-menu')) {
                const dropdowns = document.querySelectorAll('.user-dropdown');
                dropdowns.forEach(dropdown => {
                    dropdown.style.opacity = '0';
                    dropdown.style.visibility = 'hidden';
                });
            }
        });
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('mainContent');
        
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('active');
        } else {
            this.isSidebarOpen = !this.isSidebarOpen;
            if (this.isSidebarOpen) {
                sidebar.style.width = 'var(--sidebar-width)';
                mainContent.style.marginLeft = 'var(--sidebar-width)';
            } else {
                sidebar.style.width = '72px';
                mainContent.style.marginLeft = '72px';
            }
        }
    }

    closeSidebar() {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.remove('active');
    }

    handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput.value.trim();
        
        if (query) {
            this.addToSearchHistory(query);
            window.location.href = `search.html?q=${encodeURIComponent(query)}`;
        } else {
            this.showToast('Please enter a search term', 'error');
        }
    }

    handleSearchInput(query) {
        if (query.length > 2) {
            this.showSearchSuggestions(query);
        } else {
            this.hideSearchSuggestions();
        }
    }

    showSearchSuggestions(query) {
        const suggestions = [
            `${query} tutorial`,
            `${query} music`,
            `${query} 2024`,
            `${query} full movie`,
            `${query} live`
        ];

        let dropdown = document.querySelector('.search-suggestions');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.className = 'search-suggestions';
            dropdown.style.cssText = `
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: var(--secondary-dark);
                border: 1px solid var(--border-color);
                border-radius: 12px;
                margin-top: 8px;
                box-shadow: var(--shadow);
                z-index: 1000;
                display: none;
            `;
            document.querySelector('.search-container').appendChild(dropdown);
        }

        dropdown.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item" onclick="myStageApp.selectSuggestion('${suggestion}')" 
                 style="padding: 12px 16px; cursor: pointer; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 12px;">
                <i class="fas fa-search" style="color: var(--text-muted);"></i>
                ${suggestion}
            </div>
        `).join('');

        dropdown.style.display = 'block';
    }

    hideSearchSuggestions() {
        const dropdown = document.querySelector('.search-suggestions');
        if (dropdown) {
            dropdown.style.display = 'none';
        }
    }

    selectSuggestion(suggestion) {
        document.getElementById('searchInput').value = suggestion;
        this.handleSearch();
    }

    async startVoiceSearch() {
        if (!('webkitSpeechRecognition' in window)) {
            this.showToast('Voice search not supported in your browser', 'error');
            return;
        }

        const recognition = new webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            this.showToast('Listening... Speak now', 'info');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('searchInput').value = transcript;
            this.handleSearch();
        };

        recognition.onerror = () => {
            this.showToast('Voice recognition error', 'error');
        };

        recognition.start();
    }

    setupTheme() {
        const savedTheme = localStorage.getItem('mystage_theme') || this.currentTheme;
        this.currentTheme = savedTheme;
        document.body.setAttribute('data-theme', this.currentTheme);
        this.updateThemeText();
        
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem('mystage_theme')) {
                this.currentTheme = e.matches ? 'dark' : 'light';
                document.body.setAttribute('data-theme', this.currentTheme);
                this.updateThemeText();
            }
        });
    }

    getPreferredTheme() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
            return 'light';
        }
        return 'dark';
    }

    toggleDarkMode() {
        this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', this.currentTheme);
        localStorage.setItem('mystage_theme', this.currentTheme);
        this.updateThemeText();
        this.showToast(`${this.currentTheme === 'dark' ? 'Dark' : 'Light'} mode enabled`, 'success');
    }

    updateThemeText() {
        const themeText = document.getElementById('themeText');
        if (themeText) {
            themeText.textContent = this.currentTheme === 'dark' ? 'Light Mode' : 'Dark Mode';
        }
    }

    setupMobileNavigation() {
        const mobileNav = document.getElementById('mobileNav');
        if (mobileNav) {
            const navItems = mobileNav.querySelectorAll('.nav-item');
            navItems.forEach(item => {
                item.addEventListener('click', (e) => {
                    e.preventDefault();
                    navItems.forEach(nav => nav.classList.remove('active'));
                    item.classList.add('active');
                    
                    const href = item.getAttribute('href');
                    if (href && href !== '#') {
                        window.location.href = href;
                    }
                });
            });
        }
    }

    setupModals() {
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeAllModals();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    setupSmoothAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        });

        document.querySelectorAll('.stat-card, .hero-content, .featured-video-card, .action-card').forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(20px)';
            el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(el);
        });
    }

    async loadFeaturedVideos() {
        try {
            const videos = await this.getFeaturedVideos();
            const featuredGrid = document.getElementById('featuredVideos');
            
            if (featuredGrid) {
                featuredGrid.innerHTML = videos.map(video => `
                    <div class="featured-video-card" onclick="window.location.href='watch.html?id=${video.id}'">
                        <div class="featured-thumbnail">
                            <img src="${video.thumbnail}" alt="${video.title}" onerror="this.src='https://via.placeholder.com/300x180/1a1a1a/ffffff?text=Thumbnail'">
                            <div class="featured-badge">Featured</div>
                        </div>
                        <div class="featured-content">
                            <h3 class="featured-title">${video.title}</h3>
                            <div class="featured-channel">
                                <img src="${video.channel.avatar}" alt="${video.channel.name}" style="width: 24px; height: 24px; border-radius: 50%;">
                                ${video.channel.name}
                            </div>
                        </div>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error('Error loading featured videos:', error);
        }
    }

    async updateStats() {
        setTimeout(() => {
            const stats = {
                videos: '1.2M+',
                creators: '500K+',
                views: '50M+',
                likes: '10M+'
            };

            Object.keys(stats).forEach(stat => {
                const element = document.getElementById(`${stat}Count`);
                if (element) {
                    element.textContent = stats[stat];
                }
            });
        }, 1000);
    }

    addToSearchHistory(query) {
        let searchHistory = JSON.parse(localStorage.getItem('mystage_search_history') || '[]');
        searchHistory = searchHistory.filter(item => item !== query);
        searchHistory.unshift(query);
        searchHistory = searchHistory.slice(0, 10);
        localStorage.setItem('mystage_search_history', JSON.stringify(searchHistory));
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas fa-${this.getToastIcon(type)}"></i>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    getToastIcon(type) {
        const icons = {
            info: 'info-circle',
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle'
        };
        return icons[type] || 'info-circle';
    }

    // Modal functions
    showDemo() {
        const modal = document.getElementById('demoModal');
        modal.classList.add('active');
    }

    closeDemoModal() {
        const modal = document.getElementById('demoModal');
        modal.classList.remove('active');
    }

    showPremiumModal() {
        const modal = document.getElementById('premiumModal');
        modal.classList.add('active');
    }

    closePremiumModal() {
        const modal = document.getElementById('premiumModal');
        modal.classList.remove('active');
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }

    // User action functions
    toggleLanguage() {
        this.currentLanguage = this.currentLanguage === 'en' ? 'hi' : 'en';
        const languageText = document.getElementById('languageText');
        if (languageText) {
            languageText.textContent = this.currentLanguage === 'en' ? 'Hindi' : 'English';
        }
        this.showToast(`Language changed to ${this.currentLanguage === 'en' ? 'English' : 'Hindi'}`, 'success');
    }

    showHelp() {
        this.showToast('Help center opened in new tab', 'info');
    }

    sendFeedback() {
        this.showToast('Thank you for your feedback!', 'success');
    }

    subscribePremium() {
        this.showToast('Premium subscription activated!', 'success');
        this.closePremiumModal();
    }

    logout() {
        localStorage.removeItem('mystage_user');
        localStorage.removeItem('mystage_token');
        this.showToast('Logged out successfully', 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
    }

    // Mock data functions
    async getFeaturedVideos() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 1,
                        title: "How to Build MyStage - Complete Tutorial",
                        thumbnail: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=300&h=180&fit=crop",
                        channel: {
                            name: "Web Dev Master",
                            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=32&h=32&fit=crop&crop=face"
                        }
                    },
                    {
                        id: 2,
                        title: "Amazing Red Pink UI Design Trends 2024",
                        thumbnail: "https://images.unsplash.com/photo-1558655146-364adaf1fcc9?w=300&h=180&fit=crop",
                        channel: {
                            name: "Design Insights",
                            avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=32&h=32&fit=crop&crop=face"
                        }
                    },
                    {
                        id: 3,
                        title: "Creating Modern Web Apps with JavaScript",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=300&h=180&fit=crop",
                        channel: {
                            name: "Code With Me",
                            avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=32&h=32&fit=crop&crop=face"
                        }
                    }
                ]);
            }, 500);
        });
    }
}

// Global functions for HTML onclick attributes
function showDemo() {
    window.myStageApp.showDemo();
}

function closeDemoModal() {
    window.myStageApp.closeDemoModal();
}

function showPremiumModal() {
    window.myStageApp.showPremiumModal();
}

function closePremiumModal() {
    window.myStageApp.closePremiumModal();
}

function toggleDarkMode() {
    window.myStageApp.toggleDarkMode();
}

function toggleLanguage() {
    window.myStageApp.toggleLanguage();
}

function showHelp() {
    window.myStageApp.showHelp();
}

function sendFeedback() {
    window.myStageApp.sendFeedback();
}

function subscribePremium() {
    window.myStageApp.subscribePremium();
}

function logout() {
    window.myStageApp.logout();
}

// Utility functions
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    window.myStageApp = new MyStageApp();
});


// index.js में add करें
class PerformanceOptimizer {
    constructor() {
        this.cache = new Map();
        this.setupCaching();
    }

    setupCaching() {
        // Cache video data
        this.videoCache = new Map();
        
        // Preload critical resources
        this.preloadCriticalResources();
    }

    async getVideosWithCache(key, fetchFunction) {
        if (this.videoCache.has(key)) {
            return this.videoCache.get(key);
        }
        
        const data = await fetchFunction();
        this.videoCache.set(key, data);
        return data;
    }

    preloadCriticalResources() {
        const criticalImages = [
            '/assets/logo.png',
            '/assets/placeholder-thumbnail.jpg'
        ];
        
        criticalImages.forEach(src => {
            const img = new Image();
            img.src = src;
        });
    }
}