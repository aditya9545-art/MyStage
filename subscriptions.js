class SubscriptionsPage {
    constructor() {
        this.currentChannelFilter = 'all'; // Channel ID or 'all'
        this.currentContentFilter = 'all'; // 'all', 'today', 'live', 'shorts', 'unwatched'
        this.videos = [];
        this.subscriptions = [];
        this.currentPage = 1;
        this.hasMoreVideos = true;
        this.isLoading = false;
        
        this.elements = {
            subscriptionsBar: document.getElementById('subscriptionsBar'),
            videoGrid: document.getElementById('subscriptionsVideoGrid'),
            loadingIndicator: document.getElementById('loadingIndicator'),
            emptyState: document.getElementById('emptyState'),
            filterButtons: document.querySelectorAll('.content-filters .filter-btn')
        };
        
        this.init();
    }

    async init() {
        this.checkLogin();
        await this.loadSubscriptions();
        await this.loadSubscriptionFeed();
        this.setupEventListeners();
        this.setupInfiniteScroll();
    }
    
    checkLogin() {
        if (!localStorage.getItem('mystage_user')) {
             if (window.confirm('You must be logged in to view subscriptions. Go to Login page?')) {
                window.location.href = 'login.html';
            } else {
                window.location.href = 'home.html';
            }
        }
    }

    setupEventListeners() {
        // Content filter buttons
        this.elements.filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleContentFilterChange(e.target.dataset.filter, e.target);
            });
        });
        
        // Channel filter clicks
        this.elements.subscriptionsBar.addEventListener('click', (e) => {
            const channelItem = e.target.closest('.channel-avatar-item');
            if (channelItem) {
                this.handleChannelFilterChange(channelItem.dataset.channelId, channelItem);
            }
        });
    }

    // --- Data Loading ---

    async loadSubscriptions() {
        try {
            this.subscriptions = await this.getMockSubscriptions();
            this.renderSubscriptionsBar();
        } catch (error) {
            console.error('Failed to load subscriptions:', error);
            this.showToast('Could not load subscriptions list.', 'error');
        }
    }

    async loadSubscriptionFeed(reset = true) {
        if (this.isLoading) return;
        this.isLoading = true;
        this.elements.loadingIndicator.classList.add('loading');

        if (reset) {
            this.currentPage = 1;
            this.videos = [];
            this.elements.videoGrid.innerHTML = this.createSkeletonLoader(8); // Show skeletons
            this.hasMoreVideos = true;
        }

        try {
            const newVideos = await this.getSubscriptionFeed(this.currentChannelFilter, this.currentContentFilter, this.currentPage);
            
            if (newVideos.length === 0 && this.currentPage === 1) {
                this.showEmptyState();
            } else if (newVideos.length === 0) {
                this.hasMoreVideos = false;
                this.showToast('No more videos in this feed.', 'info');
            } else {
                this.videos = reset ? newVideos : [...this.videos, ...newVideos];
                this.renderVideos(newVideos, reset);
                this.currentPage++;
                this.hideEmptyState();
            }
        } catch (error) {
            this.showToast('Failed to load video feed.', 'error');
            console.error(error);
        } finally {
            this.isLoading = false;
            this.elements.loadingIndicator.classList.remove('loading');
        }
    }

    // --- Rendering ---

    renderSubscriptionsBar() {
        const bar = this.elements.subscriptionsBar;
        
        // Add "All" option first
        let html = this.createChannelItem({ id: 'all', name: 'All', avatar: 'https://placehold.co/60/ff3388/ffffff?text=All' }, true);
        
        // Add actual subscribed channels
        html += this.subscriptions.map(channel => this.createChannelItem(channel)).join('');
        
        bar.innerHTML = html;
    }

    createChannelItem(channel, isActive = false) {
        return `
            <a href="#" class="channel-avatar-item ${isActive ? 'active' : ''}" data-channel-id="${channel.id}">
                <div class="channel-avatar-sub">
                    <img src="${channel.avatar}" alt="${channel.name}" onerror="this.src='https://placehold.co/60/1a1a1a/ffffff?text=C'">
                </div>
                <span class="channel-name-sub">${channel.name}</span>
            </a>
        `;
    }

    renderVideos(newVideos, replace = false) {
        const videoGrid = this.elements.videoGrid;
        
        if (replace) {
            videoGrid.innerHTML = '';
        }

        newVideos.forEach((video, index) => {
            const videoCardHtml = this.createVideoCard(video, index);
            videoGrid.insertAdjacentHTML('beforeend', videoCardHtml);
        });
    }
    
    // Reuses the structure from home.js/home.html
    createVideoCard(video, index = 0) {
        const isLive = video.isLive;
        const animationDelay = (index * 0.1) + 0.1;
        
        // The card structure is copied from home.js (assuming it's available)
        // For brevity here, we use a simplified version, but a real app would use a shared template function.
        if (window.homePage && window.homePage.createVideoCard) {
            return window.homePage.createVideoCard(video, 'subscriptions', index);
        }
        
        return `
            <div class="video-card" 
                 data-video-id="${video.id}" 
                 style="animation-delay: ${animationDelay}s"
                 onclick="window.location.href='watch.html?id=${video.id}'">
                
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

    createSkeletonLoader(count) {
        // Reuses the skeleton from home.js (assuming it's available)
        if (window.homePage && window.homePage.createSkeletonLoader) {
            return window.homePage.createSkeletonLoader(count);
        }
        
        return Array.from({ length: count }, (_, i) => `
            <div class="video-card skeleton" style="animation-delay: ${i * 0.1}s">
                <div class="video-thumbnail skeleton-thumbnail loading"></div>
                <div class="video-info">
                    <div class="channel-avatar skeleton-avatar loading"></div>
                    <div class="video-details">
                        <div class="skeleton-text loading" style="width: 90%"></div>
                        <div class="skeleton-text loading" style="width: 60%"></div>
                        <div class="skeleton-text loading" style="width: 40%"></div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // --- Filtering and Interaction ---

    handleContentFilterChange(filter, element) {
        if (this.currentContentFilter === filter) return;

        this.elements.filterButtons.forEach(btn => btn.classList.remove('active'));
        element.classList.add('active');
        
        this.currentContentFilter = filter;
        this.showToast(`Filter set to: ${filter}`, 'info');
        this.loadSubscriptionFeed(true);
    }
    
    handleChannelFilterChange(channelId, element) {
        if (this.currentChannelFilter === channelId) return;

        this.elements.subscriptionsBar.querySelectorAll('.channel-avatar-item').forEach(item => {
            item.classList.remove('active');
        });
        element.classList.add('active');
        
        this.currentChannelFilter = channelId;
        this.showToast(channelId === 'all' ? 'Showing all subscriptions' : `Filtering by: ${element.querySelector('.channel-name-sub').textContent}`, 'info');
        this.loadSubscriptionFeed(true);
    }

    setupInfiniteScroll() {
        window.addEventListener('scroll', () => {
            if (this.isLoading || !this.hasMoreVideos) return;
            
            const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
            
            if (scrollTop + clientHeight >= scrollHeight - 800) {
                this.loadSubscriptionFeed(false);
            }
        });
    }

    // --- State Management ---
    
    showEmptyState() {
        this.elements.videoGrid.innerHTML = '';
        this.elements.emptyState.classList.add('active');
    }

    hideEmptyState() {
        this.elements.emptyState.classList.remove('active');
    }

    // --- Utility (Assuming shared from index.js/home.js) ---

    formatNumber(num) {
        return window.formatNumber ? window.formatNumber(num) : num.toString();
    }

    formatDate(dateString) {
        return window.formatDate ? window.formatDate(dateString) : dateString;
    }
    
    showToast(message, type = 'info') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
        }
    }

    // --- Mock Data Functions (Replace with API calls to Render/Supabase) ---

    async getMockSubscriptions() {
        // Mock API Call: GET /api/user/subscriptions
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    { id: 'c1', name: 'Web Dev Pro', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=60&h=60&fit=crop&crop=face' },
                    { id: 'c2', name: 'Music Channel', avatar: 'https://images.unsplash.com/photo-1590086782957-93c06ef21604?w=60&h=60&fit=crop&crop=face' },
                    { id: 'c3', name: 'Gaming World', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=60&h=60&fit=crop&crop=face' },
                    { id: 'c4', name: 'Cooking Show', avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=60&h=60&fit=crop&crop=face' },
                    { id: 'c5', name: 'Tech Reviews', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=60&h=60&fit=crop&crop=face' },
                ]);
            }, 600);
        });
    }

    async getSubscriptionFeed(channelId, filter, page) {
        // Mock API Call: GET /api/feed/subscriptions?channelId=...&filter=...&page=...
        return new Promise(resolve => {
            setTimeout(() => {
                if (channelId === 'c3' || filter === 'shorts') {
                    // Mock empty results for specific filters/channels for demonstration
                    return resolve([]);
                }
                
                if (page > 2) return resolve([]);
                
                const videos = [
                    {
                        id: 1000 + page * 10 + 1,
                        title: `${channelId === 'all' ? 'LATEST' : channelId}: Building CI/CD with Render - P${page}`,
                        thumbnail: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=225&fit=crop",
                        duration: "15:22",
                        views: 5000 + page * 100,
                        uploadDate: "2024-01-15",
                        category: "tech",
                        channel: { name: "Web Dev Pro", avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face', verified: true }
                    },
                    {
                        id: 1000 + page * 10 + 2,
                        title: "New Album Drop - Exclusive Interview",
                        thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=225&fit=crop",
                        duration: "5:40",
                        views: 12500,
                        uploadDate: "2024-01-14",
                        category: "music",
                        channel: { name: "Music Channel", avatar: 'https://images.unsplash.com/photo-1590086782957-93c06ef21604?w=40&h=40&fit=crop&crop=face', verified: true }
                    },
                    {
                        id: 1000 + page * 10 + 3,
                        title: "LIVE: Ask Me Anything About Supabase",
                        thumbnail: "https://images.unsplash.com/photo-1628155984428-2d83b9c8b7c7?w=400&h=225&fit=crop",
                        duration: "LIVE",
                        views: 800,
                        uploadDate: "2024-01-16",
                        category: "live",
                        isLive: true,
                        channel: { name: "Tech Reviews", avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face', verified: false }
                    }
                ];
                
                // Apply 'today' filter to mock data
                if (filter === 'today') {
                    return resolve(videos.filter(v => v.uploadDate.includes('2024-01-16')));
                }
                
                return resolve(videos);
            }, 1000);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Check if window.myStageApp is available (from index.js)
    if (window.myStageApp) {
        window.subscriptionsPage = new SubscriptionsPage();
    } else {
        // Small delay to ensure index.js initializes first
        setTimeout(() => {
            window.subscriptionsPage = new SubscriptionsPage();
        }, 100);
    }
});