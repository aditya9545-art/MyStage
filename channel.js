class ChannelPage {
    constructor() {
        this.currentTab = 'videos';
        this.videos = [];
        this.currentPage = 1;
        this.hasMoreVideos = true;
        this.isLoading = false;
        
        this.init();
    }

    async init() {
        await this.loadChannelData();
        this.setupEventListeners();
        this.setupTabNavigation();
        await this.loadVideos();
    }

    async loadChannelData() {
        // Get channel ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const channelId = urlParams.get('id') || '1';
        
        try {
            // Simulate API call
            this.channelData = await this.getChannelData(channelId);
            this.updateChannelUI();
        } catch (error) {
            console.error('Error loading channel data:', error);
            this.showError('Failed to load channel');
        }
    }

    setupEventListeners() {
        // Subscribe button
        const subscribeBtn = document.querySelector('.subscribe-btn');
        if (subscribeBtn) {
            subscribeBtn.addEventListener('click', () => this.toggleSubscribe());
        }

        // Load more videos
        const loadMoreBtn = document.getElementById('loadMoreVideos');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => this.loadMoreVideos());
        }

        // Sort options
        const sortSelect = document.querySelector('.sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => this.sortVideos(e.target.value));
        }

        // Create playlist
        const createPlaylistBtn = document.querySelector('.create-playlist-btn');
        if (createPlaylistBtn) {
            createPlaylistBtn.addEventListener('click', () => this.createPlaylist());
        }

        // Post creation
        const postBtn = document.querySelector('.post-btn');
        const postInput = document.querySelector('.post-input input');
        
        if (postBtn && postInput) {
            postBtn.addEventListener('click', () => {
                if (postInput.value.trim()) {
                    this.createPost(postInput.value.trim());
                    postInput.value = '';
                }
            });
        }
    }

    setupTabNavigation() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                
                // Update active tab button
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Show corresponding tab content
                tabContents.forEach(content => {
                    content.classList.remove('active');
                    if (content.id === `${tabName}Tab`) {
                        content.classList.add('active');
                    }
                });
                
                this.currentTab = tabName;
                
                // Load content for the tab if needed
                this.loadTabContent(tabName);
            });
        });
    }

    async loadTabContent(tabName) {
        switch (tabName) {
            case 'videos':
                if (this.videos.length === 0) {
                    await this.loadVideos();
                }
                break;
            case 'playlists':
                // Playlists would be loaded here
                break;
            case 'community':
                // Community posts would be loaded here
                break;
            case 'about':
                // About content is static
                break;
        }
    }

    async loadVideos() {
        this.showVideosLoading();
        
        try {
            const videos = await this.getChannelVideos(this.currentPage);
            
            if (videos.length === 0) {
                this.hasMoreVideos = false;
                this.hideLoadMoreButton();
            } else {
                this.videos = [...this.videos, ...videos];
                this.renderVideos();
                this.currentPage++;
            }
        } catch (error) {
            console.error('Error loading videos:', error);
            this.showError('Failed to load videos');
        } finally {
            this.hideVideosLoading();
        }
    }

    async loadMoreVideos() {
        if (this.isLoading || !this.hasMoreVideos) return;
        
        this.isLoading = true;
        const loadMoreBtn = document.getElementById('loadMoreVideos');
        
        if (loadMoreBtn) {
            loadMoreBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            loadMoreBtn.disabled = true;
        }
        
        await this.loadVideos();
        
        if (loadMoreBtn) {
            loadMoreBtn.innerHTML = '<i class="fas fa-redo"></i> Load More Videos';
            loadMoreBtn.disabled = false;
        }
        
        this.isLoading = false;
    }

    showVideosLoading() {
        const videosGrid = document.getElementById('channelVideos');
        if (videosGrid) {
            videosGrid.innerHTML = this.createSkeletonLoader(8);
        }
    }

    hideVideosLoading() {
        // Skeleton loaders are replaced by actual content
    }

    renderVideos() {
        const videosGrid = document.getElementById('channelVideos');
        if (!videosGrid) return;

        videosGrid.innerHTML = this.videos.map(video => `
            <div class="channel-video-card" onclick="window.location.href='watch.html?id=${video.id}'">
                <div class="video-thumbnail">
                    <img src="${video.thumbnail}" alt="${video.title}" 
                         onerror="this.src='https://via.placeholder.com/280x160/1a1a1a/ffffff?text=Thumbnail'">
                    <span class="video-duration">${video.duration}</span>
                    <span class="video-views">
                        <i class="fas fa-eye"></i>
                        ${this.formatNumber(video.views)}
                    </span>
                </div>
                <div class="video-info">
                    <h3 class="video-title">${video.title}</h3>
                    <div class="video-meta">
                        <span>${this.formatNumber(video.views)} views</span>
                        <span>•</span>
                        <span>${this.formatDate(video.uploadDate)}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    createSkeletonLoader(count) {
        return Array.from({ length: count }, (_, i) => `
            <div class="channel-video-card">
                <div class="video-thumbnail skeleton-thumbnail loading-skeleton"></div>
                <div class="video-info">
                    <div class="skeleton-text" style="width: 90%"></div>
                    <div class="skeleton-text short" style="width: 60%"></div>
                </div>
            </div>
        `).join('');
    }

    hideLoadMoreButton() {
        const loadMoreSection = document.querySelector('.load-more-section');
        if (loadMoreSection) {
            loadMoreSection.style.display = 'none';
        }
    }

    toggleSubscribe() {
        const subscribeBtn = document.querySelector('.subscribe-btn');
        const isSubscribed = subscribeBtn.classList.contains('subscribed');
        
        if (isSubscribed) {
            subscribeBtn.classList.remove('subscribed');
            subscribeBtn.innerHTML = '<i class="fas fa-bell"></i> Subscribe';
            this.showToast('Unsubscribed from channel');
        } else {
            subscribeBtn.classList.add('subscribed');
            subscribeBtn.innerHTML = '<i class="fas fa-bell"></i> Subscribed';
            this.showToast('Subscribed to channel');
        }
    }

    sortVideos(sortBy) {
        // In a real app, this would re-fetch or sort the videos
        this.showToast(`Sorted by ${sortBy.toLowerCase()}`);
    }

    createPlaylist() {
        this.showToast('Create playlist feature coming soon!', 'info');
    }

    createPost(content) {
        this.showToast('Community post created!', 'success');
        // In a real app, this would send the post to the server
    }

    updateChannelUI() {
        if (!this.channelData) return;

        // Update channel information would go here
        // In a real app, this would update the DOM with channel data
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
        } else {
            // Fallback toast
            const toast = document.createElement('div');
            toast.className = `toast ${type}`;
            toast.style.cssText = `
                position: fixed;
                bottom: 80px;
                left: 50%;
                transform: translateX(-50%);
                background: var(--secondary-dark);
                color: var(--text-primary);
                padding: 12px 24px;
                border-radius: 8px;
                border-left: 4px solid var(--primary-pink);
                z-index: 10000;
                animation: slideInUp 0.3s ease;
            `;
            toast.textContent = message;
            document.body.appendChild(toast);
            
            setTimeout(() => toast.remove(), 3000);
        }
    }

    showError(message) {
        this.showToast(message, 'error');
    }

    // Mock data functions
    async getChannelData(channelId) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve({
                    id: channelId,
                    name: "Web Dev Pro",
                    handle: "@webdevpro",
                    subscribers: 1200000,
                    videos: 125,
                    description: "Welcome to Web Dev Pro! We create tutorials about web development, JavaScript frameworks, and modern web technologies. Subscribe for weekly content and join our community of developers!",
                    joinedDate: "2022-01-15",
                    isVerified: true,
                    isSubscribed: true
                });
            }, 500);
        });
    }

    async getChannelVideos(page) {
        return new Promise(resolve => {
            setTimeout(() => {
                // Simulate limited content
                if (page >= 3) {
                    resolve([]);
                } else {
                    resolve([
                        {
                            id: `${page}01`,
                            title: "JavaScript Tutorial for Beginners - Part 1",
                            thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=280&h=160&fit=crop",
                            duration: "24:18",
                            views: 125000,
                            uploadDate: "2024-01-15"
                        },
                        {
                            id: `${page}02`,
                            title: "CSS Grid Layout Complete Guide",
                            thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=280&h=160&fit=crop",
                            duration: "18:45",
                            views: 89000,
                            uploadDate: "2024-01-14"
                        },
                        {
                            id: `${page}03`,
                            title: "React Hooks Explained Simply",
                            thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=280&h=160&fit=crop",
                            duration: "32:10",
                            views: 156000,
                            uploadDate: "2024-01-13"
                        },
                        {
                            id: `${page}04`,
                            title: "Node.js Backend Development",
                            thumbnail: "https://images.unsplash.com/photo-1558655146-364adaf1fcc9?w=280&h=160&fit=crop",
                            duration: "45:30",
                            views: 78000,
                            uploadDate: "2024-01-12"
                        }
                    ]);
                }
            }, 800);
        });
    }
}

// Initialize channel page
document.addEventListener('DOMContentLoaded', () => {
    window.channelPage = new ChannelPage();
});