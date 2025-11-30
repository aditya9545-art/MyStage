class SearchPage {
    constructor() {
        this.currentTab = 'videos';
        this.currentQuery = '';
        this.filters = {
            type: ['videos'],
            uploadDate: 'any',
            duration: 'any',
            features: [],
            sort: 'relevance'
        };
        this.videos = [];
        this.channels = [];
        this.playlists = [];
        this.currentPage = 1;
        this.hasMoreResults = true;
        this.searchHistory = [];
        
        this.init();
    }

    async init() {
        await this.loadSearchHistory();
        this.setupEventListeners();
        this.setupTabNavigation();
        this.setupFilters();
        await this.performSearch();
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.handleSearch());
        }

        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleSearch();
            });

            // Show search history on focus
            searchInput.addEventListener('focus', () => {
                this.showSearchHistory();
            });

            // Real-time search suggestions
            searchInput.addEventListener('input', (e) => {
                this.currentQuery = e.target.value;
                if (this.currentQuery.length > 2) {
                    this.showSearchSuggestions(this.currentQuery);
                }
            });
        }

        // Voice search
        const voiceSearch = document.getElementById('voiceSearch');
        if (voiceSearch) {
            voiceSearch.addEventListener('click', () => this.startVoiceSearch());
        }

        // Filter toggle for mobile
        const filterToggle = document.getElementById('filterToggle');
        if (filterToggle) {
            filterToggle.addEventListener('click', () => {
                const filters = document.querySelector('.search-filters');
                filters.classList.toggle('active');
            });
        }

        // Clear filters
        const clearFilters = document.getElementById('clearFilters');
        if (clearFilters) {
            clearFilters.addEventListener('click', () => this.clearAllFilters());
        }

        // Load more results
        const loadMoreBtn = document.getElementById('loadMoreVideos');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => this.loadMoreResults());
        }

        // Suggestion chips
        this.setupSuggestionChips();

        // Close search history when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container') && !e.target.closest('.search-history-modal')) {
                this.hideSearchHistory();
            }
        });

        // Clear search history
        const clearHistory = document.getElementById('clearHistory');
        if (clearHistory) {
            clearHistory.addEventListener('click', () => this.clearSearchHistory());
        }
    }

    setupTabNavigation() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.results-content');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                
                // Update active tab button
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Show corresponding tab content
                tabContents.forEach(content => {
                    content.classList.remove('active');
                    if (content.id === `${tabName}Results`) {
                        content.classList.add('active');
                    }
                });
                
                this.currentTab = tabName;
                
                // Load content for the tab if needed
                this.loadTabContent(tabName);
            });
        });
    }

    setupFilters() {
        // Type filters (checkboxes)
        const typeFilters = document.querySelectorAll('.filter-group:nth-child(2) input[type="checkbox"]');
        typeFilters.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.handleTypeFilterChange(e.target.checked, e.target.nextElementSibling.textContent.trim().toLowerCase());
            });
        });

        // Radio button filters
        const radioGroups = ['uploadDate', 'duration', 'sort'];
        radioGroups.forEach(groupName => {
            const radios = document.querySelectorAll(`input[name="${groupName}"]`);
            radios.forEach(radio => {
                radio.addEventListener('change', (e) => {
                    this.filters[groupName] = e.target.nextElementSibling.textContent.trim().toLowerCase();
                    this.applyFilters();
                });
            });
        });

        // Feature filters
        const featureFilters = document.querySelectorAll('.filter-group:nth-child(5) input[type="checkbox"]');
        featureFilters.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.handleFeatureFilterChange(e.target.checked, e.target.nextElementSibling.textContent.trim().toLowerCase());
            });
        });
    }

    setupSuggestionChips() {
        const suggestionChips = document.querySelectorAll('.suggestion-chip');
        suggestionChips.forEach(chip => {
            chip.addEventListener('click', (e) => {
                const suggestion = e.target.textContent;
                document.getElementById('searchInput').value = suggestion;
                this.handleSearch();
            });
        });
    }

    handleTypeFilterChange(checked, type) {
        if (checked) {
            this.filters.type.push(type);
        } else {
            this.filters.type = this.filters.type.filter(t => t !== type);
        }
        this.applyFilters();
    }

    handleFeatureFilterChange(checked, feature) {
        if (checked) {
            this.filters.features.push(feature);
        } else {
            this.filters.features = this.filters.features.filter(f => f !== feature);
        }
        this.applyFilters();
    }

    async handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput.value.trim();
        
        if (query) {
            this.currentQuery = query;
            this.addToSearchHistory(query);
            await this.performSearch();
            this.updateResultsHeader(query);
        }
    }

    async performSearch() {
        this.showLoadingState();
        
        try {
            // Reset pagination
            this.currentPage = 1;
            this.hasMoreResults = true;
            
            // Load results based on current tab and filters
            await Promise.all([
                this.loadVideoResults(),
                this.loadChannelResults(),
                this.loadPlaylistResults()
            ]);
            
            this.hideLoadingState();
            this.checkNoResults();
        } catch (error) {
            console.error('Error performing search:', error);
            this.showError('Failed to load search results');
        }
    }

    async loadVideoResults() {
        const videos = await this.getVideoResults(this.currentQuery, this.currentPage, this.filters);
        
        if (videos.length === 0) {
            this.hasMoreResults = false;
            this.hideLoadMoreButton();
        } else {
            this.videos = videos;
            this.renderVideoResults();
        }
    }

    async loadChannelResults() {
        this.channels = await this.getChannelResults(this.currentQuery);
        this.renderChannelResults();
    }

    async loadPlaylistResults() {
        this.playlists = await this.getPlaylistResults(this.currentQuery);
        this.renderPlaylistResults();
    }

    async loadTabContent(tabName) {
        switch (tabName) {
            case 'videos':
                if (this.videos.length === 0) {
                    await this.loadVideoResults();
                }
                break;
            case 'channels':
                if (this.channels.length === 0) {
                    await this.loadChannelResults();
                }
                break;
            case 'playlists':
                if (this.playlists.length === 0) {
                    await this.loadPlaylistResults();
                }
                break;
        }
    }

    async loadMoreResults() {
        if (!this.hasMoreResults) return;
        
        this.currentPage++;
        const loadMoreBtn = document.getElementById('loadMoreVideos');
        
        if (loadMoreBtn) {
            loadMoreBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            loadMoreBtn.disabled = true;
        }
        
        try {
            const moreVideos = await this.getVideoResults(this.currentQuery, this.currentPage, this.filters);
            
            if (moreVideos.length === 0) {
                this.hasMoreResults = false;
                this.hideLoadMoreButton();
            } else {
                this.videos = [...this.videos, ...moreVideos];
                this.renderVideoResults();
            }
        } catch (error) {
            this.showError('Failed to load more results');
        } finally {
            if (loadMoreBtn) {
                loadMoreBtn.innerHTML = '<i class="fas fa-redo"></i> Load More Videos';
                loadMoreBtn.disabled = false;
            }
        }
    }

    renderVideoResults() {
        const videoGrid = document.querySelector('.video-results-grid');
        if (!videoGrid) return;

        videoGrid.innerHTML = this.videos.map(video => `
            <div class="video-result-item" onclick="window.location.href='watch.html?id=${video.id}'">
                <div class="result-thumbnail">
                    <img src="${video.thumbnail}" alt="${video.title}" 
                         onerror="this.src='https://via.placeholder.com/360x200/1a1a1a/ffffff?text=Thumbnail'">
                    <span class="result-duration">${video.duration}</span>
                </div>
                <div class="result-info">
                    <h3 class="result-title">${this.highlightQuery(video.title)}</h3>
                    <div class="result-meta">
                        <span>${this.formatNumber(video.views)} views</span>
                        <span>•</span>
                        <span>${this.formatDate(video.uploadDate)}</span>
                    </div>
                    <div class="result-channel">
                        <div class="channel-avatar">
                            <img src="${video.channel.avatar}" alt="${video.channel.name}">
                        </div>
                        <span>${video.channel.name}</span>
                        ${video.channel.verified ? '<i class="fas fa-check-circle verified-badge"></i>' : ''}
                    </div>
                    <p class="result-description">${video.description}</p>
                </div>
            </div>
        `).join('');
    }

    renderChannelResults() {
        const channelsGrid = document.querySelector('.channels-grid');
        if (!channelsGrid) return;

        channelsGrid.innerHTML = this.channels.map(channel => `
            <div class="channel-result-item" onclick="window.location.href='channel.html?id=${channel.id}'">
                <div class="channel-avatar-large">
                    <img src="${channel.avatar}" alt="${channel.name}">
                </div>
                <h3 class="channel-result-name">
                    ${this.highlightQuery(channel.name)}
                    ${channel.verified ? '<i class="fas fa-check-circle verified-badge"></i>' : ''}
                </h3>
                <p class="channel-result-handle">${channel.handle}</p>
                <p class="channel-result-stats">
                    ${this.formatNumber(channel.subscribers)} subscribers • ${channel.videos} videos
                </p>
                <button class="subscribe-btn ${channel.isSubscribed ? 'subscribed' : ''}">
                    ${channel.isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
            </div>
        `).join('');
    }

    renderPlaylistResults() {
        const playlistsGrid = document.querySelector('.playlists-grid');
        if (!playlistsGrid) return;

        playlistsGrid.innerHTML = this.playlists.map(playlist => `
            <div class="playlist-result-item" onclick="window.location.href='playlist.html?id=${playlist.id}'">
                <div class="playlist-thumbnail">
                    <img src="${playlist.thumbnail}" alt="${playlist.title}">
                    <div class="playlist-video-count">
                        <i class="fas fa-list"></i>
                        ${playlist.videoCount} videos
                    </div>
                </div>
                <div class="playlist-info">
                    <h3 class="playlist-title">${this.highlightQuery(playlist.title)}</h3>
                    <p class="playlist-channel">${playlist.channel.name}</p>
                    <p class="playlist-meta">Updated ${this.formatDate(playlist.updatedDate)}</p>
                </div>
            </div>
        `).join('');
    }

    highlightQuery(text) {
        if (!this.currentQuery) return text;
        
        const regex = new RegExp(`(${this.currentQuery})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    }

    applyFilters() {
        this.performSearch();
    }

    clearAllFilters() {
        // Reset all filter inputs
        document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = checkbox.defaultChecked;
        });
        
        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.checked = radio.defaultChecked;
        });
        
        // Reset filters object
        this.filters = {
            type: ['videos'],
            uploadDate: 'any',
            duration: 'any',
            features: [],
            sort: 'relevance'
        };
        
        this.applyFilters();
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

    showSearchSuggestions(query) {
        // In a real app, this would fetch from an API
        const suggestions = this.generateSearchSuggestions(query);
        
        // Update suggestion chips
        const suggestionChips = document.querySelector('.suggestion-chips');
        if (suggestionChips) {
            suggestionChips.innerHTML = suggestions.map(suggestion => `
                <button class="suggestion-chip">${suggestion}</button>
            `).join('');
            
            // Re-attach event listeners
            this.setupSuggestionChips();
        }
    }

    generateSearchSuggestions(query) {
        const baseSuggestions = [
            'tutorial for beginners',
            'full course',
            'projects',
            'advanced tutorial',
            'crash course',
            'examples',
            'best practices'
        ];
        
        return baseSuggestions.map(suggestion => `${query} ${suggestion}`);
    }

    async loadSearchHistory() {
        this.searchHistory = JSON.parse(localStorage.getItem('mystage_search_history') || '[]');
        this.renderSearchHistory();
    }

    renderSearchHistory() {
        const historyList = document.getElementById('historyList');
        if (!historyList) return;

        historyList.innerHTML = this.searchHistory.map((query, index) => `
            <div class="history-item" onclick="searchPage.useHistoryQuery('${query}')">
                <div class="history-query">
                    <i class="fas fa-search"></i>
                    <span>${query}</span>
                </div>
                <button class="remove-history" onclick="event.stopPropagation(); searchPage.removeFromHistory(${index})">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }

    addToSearchHistory(query) {
        // Remove if already exists
        this.searchHistory = this.searchHistory.filter(item => item !== query);
        
        // Add to beginning
        this.searchHistory.unshift(query);
        
        // Keep only last 10 searches
        this.searchHistory = this.searchHistory.slice(0, 10);
        
        // Save to localStorage
        localStorage.setItem('mystage_search_history', JSON.stringify(this.searchHistory));
        
        // Update UI
        this.renderSearchHistory();
    }

    removeFromHistory(index) {
        this.searchHistory.splice(index, 1);
        localStorage.setItem('mystage_search_history', JSON.stringify(this.searchHistory));
        this.renderSearchHistory();
    }

    clearSearchHistory() {
        this.searchHistory = [];
        localStorage.removeItem('mystage_search_history');
        this.renderSearchHistory();
        this.hideSearchHistory();
    }

    useHistoryQuery(query) {
        document.getElementById('searchInput').value = query;
        this.handleSearch();
        this.hideSearchHistory();
    }

    showSearchHistory() {
        const modal = document.getElementById('searchHistoryModal');
        if (modal && this.searchHistory.length > 0) {
            modal.classList.add('active');
        }
    }

    hideSearchHistory() {
        const modal = document.getElementById('searchHistoryModal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    updateResultsHeader(query) {
        const resultsInfo = document.querySelector('.results-info');
        if (resultsInfo) {
            const h1 = resultsInfo.querySelector('h1');
            const count = resultsInfo.querySelector('.results-count');
            
            if (h1) h1.textContent = `Search results for "${query}"`;
            if (count) count.textContent = `About ${this.formatNumber(1240000)} results (0.45 seconds)`;
        }
    }

    showLoadingState() {
        const videoGrid = document.querySelector('.video-results-grid');
        if (videoGrid) {
            videoGrid.innerHTML = this.createSkeletonLoader(5);
        }
    }

    hideLoadingState() {
        // Skeleton loaders are replaced by actual content
    }

    createSkeletonLoader(count) {
        return Array.from({ length: count }, () => `
            <div class="video-result-item">
                <div class="result-thumbnail skeleton-thumbnail loading-skeleton"></div>
                <div class="result-info">
                    <div class="skeleton-text" style="width: 80%"></div>
                    <div class="skeleton-text" style="width: 60%"></div>
                    <div class="skeleton-text" style="width: 40%"></div>
                    <div class="skeleton-text short" style="width: 70%"></div>
                </div>
            </div>
        `).join('');
    }

    checkNoResults() {
        const noResults = document.getElementById('noResults');
        const hasResults = this.videos.length > 0 || this.channels.length > 0 || this.playlists.length > 0;
        
        if (noResults) {
            noResults.style.display = hasResults ? 'none' : 'block';
        }
    }

    hideLoadMoreButton() {
        const loadMoreSection = document.querySelector('.load-more-section');
        if (loadMoreSection) {
            loadMoreSection.style.display = 'none';
        }
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    formatDate(dateString) {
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

    showToast(message, type = 'success') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        }
    }

    showError(message) {
        this.showToast(message, 'error');
    }

    // Mock data functions
    async getVideoResults(query, page, filters) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 1,
                        title: "JavaScript Tutorial for Beginners - Learn JS in 2024",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=360&h=200&fit=crop",
                        duration: "24:18",
                        views: 125000,
                        uploadDate: "2024-01-15",
                        description: "Learn JavaScript fundamentals in this comprehensive tutorial. Perfect for beginners starting their web development journey.",
                        channel: {
                            name: "Web Dev Pro",
                            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 2,
                        title: "Modern JavaScript ES6+ Features You Must Know",
                        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=360&h=200&fit=crop",
                        duration: "18:45",
                        views: 89000,
                        uploadDate: "2024-01-14",
                        description: "Explore the latest JavaScript features including arrow functions, destructuring, and async/await.",
                        channel: {
                            name: "JS Master",
                            avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    }
                ]);
            }, 800);
        });
    }

    async getChannelResults(query) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 1,
                        name: "JavaScript Mastery",
                        handle: "@jsmastery",
                        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face",
                        subscribers: 450000,
                        videos: 125,
                        verified: true,
                        isSubscribed: false
                    },
                    {
                        id: 2,
                        name: "Web Dev Simplified",
                        handle: "@webdevsimplified",
                        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face",
                        subscribers: 320000,
                        videos: 89,
                        verified: true,
                        isSubscribed: true
                    }
                ]);
            }, 600);
        });
    }

    async getPlaylistResults(query) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 1,
                        title: "Complete JavaScript Course 2024",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=300&h=169&fit=crop",
                        videoCount: 45,
                        channel: {
                            name: "Programming Tutor"
                        },
                        updatedDate: "2024-01-10"
                    },
                    {
                        id: 2,
                        title: "JavaScript Projects for Beginners",
                        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=300&h=169&fit=crop",
                        videoCount: 12,
                        channel: {
                            name: "Code With Me"
                        },
                        updatedDate: "2024-01-08"
                    }
                ]);
            }, 700);
        });
    }
}

// Initialize search page
document.addEventListener('DOMContentLoaded', () => {
    window.searchPage = new SearchPage();
});