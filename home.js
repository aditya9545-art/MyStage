class HomePage {
    constructor() {
        this.currentCategory = 'all';
        this.currentTrendingFilter = 'today';
        this.videos = {
            recommended: [],
            trending: [],
            subscriptions: [],
            recent: []
        };
        this.isLoading = false;
        this.hasMoreVideos = true;
        this.page = 1;
        
        this.init();
    }

    async init() {
        await this.loadAllVideos();
        this.setupEventListeners();
        this.setupInfiniteScroll();
        this.setupCategoryFilters();
        this.setupTrendingFilters();
        this.setupQuickActions();
    }

    setupEventListeners() {
        // Refresh recommended videos
        const refreshBtn = document.getElementById('refreshRecommended');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshRecommended());
        }

        // Video card interactions
        this.setupVideoInteractions();

        // Category navigation
        const categoryBtns = document.querySelectorAll('.category-btn');
        categoryBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                categoryBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentCategory = e.target.dataset.category;
                this.filterVideosByCategory();
            });
        });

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
        }
    }

    setupCategoryFilters() {
        const categoriesBar = document.getElementById('categoriesBar');
        if (!categoriesBar) return;

        let isDown = false;
        let startX;
        let scrollLeft;

        categoriesBar.addEventListener('mousedown', (e) => {
            isDown = true;
            categoriesBar.classList.add('active');
            startX = e.pageX - categoriesBar.offsetLeft;
            scrollLeft = categoriesBar.scrollLeft;
        });

        categoriesBar.addEventListener('mouseleave', () => {
            isDown = false;
            categoriesBar.classList.remove('active');
        });

        categoriesBar.addEventListener('mouseup', () => {
            isDown = false;
            categoriesBar.classList.remove('active');
        });

        categoriesBar.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - categoriesBar.offsetLeft;
            const walk = (x - startX) * 2;
            categoriesBar.scrollLeft = scrollLeft - walk;
        });
    }

    setupTrendingFilters() {
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentTrendingFilter = e.target.dataset.filter;
                this.filterTrendingVideos();
            });
        });
    }

    setupQuickActions() {
        const createBtn = document.getElementById('createBtn');
        const quickActionsModal = document.getElementById('quickActionsModal');

        if (createBtn && quickActionsModal) {
            createBtn.addEventListener('mouseenter', () => {
                quickActionsModal.classList.add('active');
            });

            createBtn.addEventListener('mouseleave', () => {
                setTimeout(() => {
                    if (!quickActionsModal.matches(':hover')) {
                        quickActionsModal.classList.remove('active');
                    }
                }, 200);
            });

            quickActionsModal.addEventListener('mouseleave', () => {
                quickActionsModal.classList.remove('active');
            });
        }
    }

    setupVideoInteractions() {
        document.addEventListener('click', (e) => {
            const videoCard = e.target.closest('.video-card');
            if (videoCard && !e.target.closest('.action-btn')) {
                const videoId = videoCard.dataset.videoId;
                if (videoId) {
                    window.location.href = `watch.html?id=${videoId}`;
                }
            }
        });

        document.addEventListener('click', (e) => {
            if (e.target.closest('.action-btn')) {
                e.preventDefault();
                e.stopPropagation();
                this.handleVideoAction(e);
            }
        });
    }

    handleVideoAction(e) {
        const actionBtn = e.target.closest('.action-btn');
        const videoCard = actionBtn.closest('.video-card');
        const videoId = videoCard.dataset.videoId;
        
        const actionType = actionBtn.dataset.action || 'save';
        
        switch (actionType) {
            case 'save':
                this.toggleSaveVideo(videoId, actionBtn);
                break;
            case 'share':
                this.shareVideo(videoId);
                break;
            case 'later':
                this.addToWatchLater(videoId, actionBtn);
                break;
        }
    }

    async toggleSaveVideo(videoId, button) {
        const isSaved = button.classList.contains('saved');
        
        if (isSaved) {
            button.classList.remove('saved');
            button.innerHTML = '<i class="far fa-bookmark"></i>';
            this.showToast('Video removed from saved', 'info');
        } else {
            button.classList.add('saved');
            button.innerHTML = '<i class="fas fa-bookmark"></i>';
            this.showToast('Video saved to library', 'success');
        }
    }

    async shareVideo(videoId) {
        const shareUrl = `${window.location.origin}/watch.html?id=${videoId}`;
        
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Check out this video on MyStage',
                    url: shareUrl
                });
            } catch (err) {
                // Share cancelled
            }
        } else {
            navigator.clipboard.writeText(shareUrl).then(() => {
                this.showToast('Link copied to clipboard', 'success');
            });
        }
    }

    async addToWatchLater(videoId, button) {
        const isAdded = button.classList.contains('added');
        
        if (isAdded) {
            button.classList.remove('added');
            button.innerHTML = '<i class="far fa-clock"></i>';
            this.showToast('Removed from watch later', 'info');
        } else {
            button.classList.add('added');
            button.innerHTML = '<i class="fas fa-clock"></i>';
            this.showToast('Added to watch later', 'success');
        }
    }

    filterVideosByCategory() {
        const allVideos = document.querySelectorAll('.video-card');
        
        allVideos.forEach(video => {
            const videoCategory = video.dataset.category || 'all';
            
            if (this.currentCategory === 'all' || videoCategory === this.currentCategory) {
                video.style.display = 'block';
            } else {
                video.style.display = 'none';
            }
        });
    }

    filterTrendingVideos() {
        this.showToast(`Showing trending videos for ${this.currentTrendingFilter}`, 'info');
    }

    async loadAllVideos() {
        try {
            this.showLoadingState();
            
            await Promise.all([
                this.loadRecommendedVideos(),
                this.loadTrendingVideos(),
                this.loadSubscriptionVideos(),
                this.loadRecentVideos()
            ]);
            
            this.hideLoadingState();
        } catch (error) {
            console.error('Error loading videos:', error);
            this.showErrorState();
        }
    }

    async loadRecommendedVideos() {
        const videos = await this.getRecommendedVideos();
        this.videos.recommended = videos;
        this.renderVideos('recommendedVideos', videos, 'recommended');
    }

    async loadTrendingVideos() {
        const videos = await this.getTrendingVideos();
        this.videos.trending = videos;
        this.renderVideos('trendingVideos', videos, 'trending');
    }

    async loadSubscriptionVideos() {
        const videos = await this.getSubscriptionVideos();
        this.videos.subscriptions = videos;
        this.renderVideos('subscriptionVideos', videos, 'subscriptions');
    }

    async loadRecentVideos() {
        const videos = await this.getRecentVideos();
        this.videos.recent = videos;
        this.renderVideos('recentVideos', videos, 'recent');
    }

    renderVideos(containerId, videos, type = 'recommended') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = videos.map((video, index) => this.createVideoCard(video, type, index)).join('');
    }

    createVideoCard(video, type = 'recommended', index = 0) {
        const isFeatured = type === 'trending' && index < 2;
        const isLive = video.isLive;
        const animationDelay = (index * 0.1) + 0.1;
        
        return `
            <div class="video-card ${isFeatured ? 'featured' : ''} ${isLive ? 'live' : ''}" 
                 data-video-id="${video.id}" 
                 data-category="${video.category}"
                 style="animation-delay: ${animationDelay}s">
                
                <div class="video-thumbnail">
                    <img src="${video.thumbnail}" alt="${video.title}" 
                         onerror="this.src='https://via.placeholder.com/320x180/1a1a1a/ffffff?text=Thumbnail'">
                    
                    ${isLive ? `
                        <div class="live-badge">
                            <i class="fas fa-circle"></i>
                            LIVE
                        </div>
                    ` : ''}
                    
                    <span class="video-duration">${video.duration}</span>
                    <span class="video-views">
                        <i class="fas fa-eye"></i>
                        ${this.formatNumber(video.views)}
                    </span>
                    
                    <div class="video-actions">
                        <button class="action-btn" data-action="later" title="Watch later">
                            <i class="far fa-clock"></i>
                        </button>
                        <button class="action-btn" data-action="save" title="Save">
                            <i class="far fa-bookmark"></i>
                        </button>
                        <button class="action-btn" data-action="share" title="Share">
                            <i class="fas fa-share"></i>
                        </button>
                    </div>
                </div>
                
                <div class="video-info">
                    <div class="channel-avatar">
                        <img src="${video.channel.avatar}" alt="${video.channel.name}"
                             onerror="this.src='https://via.placeholder.com/36/272727/ffffff?text=C'">
                    </div>
                    <div class="video-details">
                        <h3 class="video-title">${video.title}</h3>
                        <p class="channel-name">
                            ${video.channel.name}
                            ${video.channel.verified ? '<i class="fas fa-check-circle verified-badge"></i>' : ''}
                        </p>
                        <div class="video-meta">
                            <span>${this.formatNumber(video.views)} views</span>
                            <span>•</span>
                            <span>${this.formatDate(video.uploadDate)}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async refreshRecommended() {
        const refreshBtn = document.getElementById('refreshRecommended');
        if (!refreshBtn) return;

        const originalHtml = refreshBtn.innerHTML;
        
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;
        
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            const newVideos = await this.getRecommendedVideos();
            this.videos.recommended = newVideos;
            this.renderVideos('recommendedVideos', newVideos, 'recommended');
            
            this.showToast('Recommendations refreshed', 'success');
        } catch (error) {
            this.showToast('Failed to refresh recommendations', 'error');
        } finally {
            refreshBtn.innerHTML = originalHtml;
            refreshBtn.disabled = false;
        }
    }

    setupInfiniteScroll() {
        let loading = false;
        
        window.addEventListener('scroll', async () => {
            if (loading || !this.hasMoreVideos) return;
            
            const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
            
            if (scrollTop + clientHeight >= scrollHeight - 800) {
                loading = true;
                await this.loadMoreVideos();
                loading = false;
            }
        });
    }

    async loadMoreVideos() {
        if (!this.hasMoreVideos) return;
        
        this.showLoadingIndicator();
        
        try {
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const moreVideos = await this.getMoreVideos(this.page);
            
            if (moreVideos.length === 0) {
                this.hasMoreVideos = false;
                this.showEndMessage();
            } else {
                const recentContainer = document.getElementById('recentVideos');
                if (recentContainer) {
                    moreVideos.forEach(video => {
                        recentContainer.innerHTML += this.createVideoCard(video, 'recent', this.videos.recent.length);
                        this.videos.recent.push(video);
                    });
                }
                this.page++;
            }
        } catch (error) {
            this.showToast('Failed to load more videos', 'error');
        } finally {
            this.hideLoadingIndicator();
        }
    }

    showLoadingIndicator() {
        const indicator = document.getElementById('loadingIndicator');
        if (indicator) {
            indicator.classList.add('loading');
        }
    }

    hideLoadingIndicator() {
        const indicator = document.getElementById('loadingIndicator');
        if (indicator) {
            indicator.classList.remove('loading');
        }
    }

    showEndMessage() {
        const endMessage = document.getElementById('endMessage');
        if (endMessage) {
            endMessage.classList.add('visible');
        }
    }

    showLoadingState() {
        const containers = ['recommendedVideos', 'trendingVideos', 'subscriptionVideos', 'recentVideos'];
        containers.forEach(containerId => {
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = this.createSkeletonLoader(6);
            }
        });
    }

    hideLoadingState() {
        // Skeleton loaders are automatically replaced
    }

    showErrorState() {
        this.showToast('Failed to load videos. Please try again.', 'error');
    }

    createSkeletonLoader(count = 6) {
        return Array.from({ length: count }, (_, i) => `
            <div class="video-card skeleton" style="animation-delay: ${i * 0.1}s">
                <div class="video-thumbnail skeleton-thumbnail"></div>
                <div class="video-info">
                    <div class="channel-avatar skeleton-avatar"></div>
                    <div class="video-details">
                        <div class="skeleton-text" style="width: 90%"></div>
                        <div class="skeleton-text" style="width: 60%"></div>
                        <div class="skeleton-text" style="width: 40%"></div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput.value.trim();
        
        if (query) {
            window.location.href = `search.html?q=${encodeURIComponent(query)}`;
        }
    }

    showToast(message, type = 'info') {
        // Simple toast implementation
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: #1a1a1a;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            border-left: 4px solid #ff0055;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
        `;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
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

    // Mock data functions
    async getRecommendedVideos() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 101,
                        title: "Building Modern Web Applications with JavaScript - Complete Guide 2024",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400&h=225&fit=crop",
                        duration: "24:18",
                        views: 125000,
                        uploadDate: "2024-01-15",
                        category: "tech",
                        channel: {
                            name: "Web Dev Pro",
                            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 102,
                        title: "Amazing Cooking Recipes You Can Make in 30 Minutes",
                        thumbnail: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&h=225&fit=crop",
                        duration: "18:45",
                        views: 89000,
                        uploadDate: "2024-01-14",
                        category: "cooking",
                        channel: {
                            name: "Cooking Master",
                            avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 103,
                        title: "Gaming Setup Tour 2024 - Ultimate RGB Battlestation",
                        thumbnail: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=400&h=225&fit=crop",
                        duration: "32:10",
                        views: 456000,
                        uploadDate: "2024-01-13",
                        category: "gaming",
                        channel: {
                            name: "Gaming World",
                            avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 104,
                        title: "Live Coding Session: Building a React Application",
                        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400&h=225&fit=crop",
                        duration: "1:15:30",
                        views: 78000,
                        uploadDate: "2024-01-12",
                        category: "tech",
                        isLive: true,
                        channel: {
                            name: "Code Live",
                            avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=40&h=40&fit=crop&crop=face",
                            verified: false
                        }
                    }
                ]);
            }, 800);
        });
    }

    async getTrendingVideos() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 201,
                        title: "TOP 10 Most Viewed Videos This Week - Viral Content",
                        thumbnail: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=225&fit=crop",
                        duration: "15:22",
                        views: 2500000,
                        uploadDate: "2024-01-10",
                        category: "entertainment",
                        channel: {
                            name: "Trending Now",
                            avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 202,
                        title: "Breaking News: Major Tech Announcement Today",
                        thumbnail: "https://images.unsplash.com/photo-1588681664899-f142ff2dc9b1?w=400&h=225&fit=crop",
                        duration: "8:45",
                        views: 1800000,
                        uploadDate: "2024-01-15",
                        category: "news",
                        channel: {
                            name: "Tech News Daily",
                            avatar: "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    }
                ]);
            }, 600);
        });
    }

    async getSubscriptionVideos() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 301,
                        title: "New Music Release - Official Music Video",
                        thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=225&fit=crop",
                        duration: "3:45",
                        views: 1250000,
                        uploadDate: "2024-01-15",
                        category: "music",
                        channel: {
                            name: "Music Channel",
                            avatar: "https://images.unsplash.com/photo-1590086782957-93c06ef21604?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 302,
                        title: "Tech Review: Latest Smartphone 2024",
                        thumbnail: "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400&h=225&fit=crop",
                        duration: "22:30",
                        views: 89000,
                        uploadDate: "2024-01-14",
                        category: "tech",
                        channel: {
                            name: "Tech Reviews",
                            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    }
                ]);
            }, 700);
        });
    }

    async getRecentVideos() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 401,
                        title: "Learn Python in 1 Hour - Beginner's Tutorial",
                        thumbnail: "https://images.unsplash.com/photo-1526379879527-8559ecfcaec0?w=400&h=225&fit=crop",
                        duration: "58:12",
                        views: 45000,
                        uploadDate: "2024-01-15",
                        category: "learning",
                        channel: {
                            name: "Learn Programming",
                            avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face",
                            verified: true
                        }
                    },
                    {
                        id: 402,
                        title: "Morning Workout Routine for Beginners",
                        thumbnail: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=225&fit=crop",
                        duration: "12:30",
                        views: 67000,
                        uploadDate: "2024-01-15",
                        category: "sports",
                        channel: {
                            name: "Fitness Guide",
                            avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=40&h=40&fit=crop&crop=face",
                            verified: false
                        }
                    }
                ]);
            }, 500);
        });
    }

    async getMoreVideos(page) {
        return new Promise(resolve => {
            setTimeout(() => {
                if (page >= 3) {
                    resolve([]);
                } else {
                    resolve([
                        {
                            id: 500 + page,
                            title: `Additional Video Content - Page ${page}`,
                            thumbnail: "https://images.unsplash.com/photo-1558655146-364adaf1fcc9?w=400&h=225&fit=crop",
                            duration: "15:00",
                            views: 10000 + (page * 5000),
                            uploadDate: "2024-01-10",
                            category: "tech",
                            channel: {
                                name: "MyStage Creators",
                                avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face",
                                verified: true
                            }
                        }
                    ]);
                }
            }, 1000);
        });
    }
}

// Initialize home page
document.addEventListener('DOMContentLoaded', () => {
    console.log('HomePage initializing...');
    window.homePage = new HomePage();
});