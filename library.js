class LibraryPage {
    constructor() {
        this.pageType = new URLSearchParams(window.location.search).get('type') || 'history';
        this.data = [];
        this.elements = {
            header: document.getElementById('libraryHeader'),
            title: document.getElementById('pageTitle'),
            sidebar: document.getElementById('librarySidebar'),
            list: document.getElementById('libraryVideoList'),
            resultsSummary: document.getElementById('resultsSummary'),
            emptyState: document.getElementById('emptyState'),
            clearButton: document.getElementById('clearButton'),
            manageDownloads: document.getElementById('manageDownloads')
        };
        this.init();
    }

    async init() {
        this.checkLogin();
        this.setupUIForType();
        this.setupEventListeners();
        await this.loadData();
    }
    
    checkLogin() {
        if (!localStorage.getItem('mystage_user')) {
             if (window.confirm('You must be logged in to view your library. Go to Login page?')) {
                window.location.href = 'login.html';
            } else {
                window.location.href = 'home.html';
            }
        }
    }

    setupUIForType() {
        let title, headerText, clearBtnText, summaryText, icon;

        switch (this.pageType) {
            case 'history':
                title = 'History';
                headerText = 'Watch History';
                clearBtnText = 'Clear History';
                summaryText = 'Showing latest viewed videos.';
                icon = 'fas fa-history';
                this.elements.manageDownloads.style.display = 'none';
                break;
            case 'watch_later':
                title = 'Watch Later';
                headerText = 'Watch Later';
                clearBtnText = 'Remove Watched';
                summaryText = 'Videos saved for later.';
                icon = 'fas fa-clock';
                this.elements.manageDownloads.style.display = 'none';
                break;
            case 'liked_videos':
                title = 'Liked Videos';
                headerText = 'Liked Videos';
                clearBtnText = 'Clear Disliked';
                summaryText = 'Videos you have liked.';
                icon = 'fas fa-thumbs-up';
                this.elements.manageDownloads.style.display = 'none';
                break;
            case 'downloads':
                title = 'Downloads';
                headerText = 'Downloads';
                clearBtnText = 'Clear All Downloads';
                summaryText = 'Videos available offline.';
                icon = 'fas fa-download';
                this.elements.manageDownloads.style.display = 'flex'; // Show manage downloads
                break;
            default:
                this.pageType = 'history';
                this.setupUIForType(); // Recurse to set history defaults
                return;
        }

        this.elements.title.textContent = `${title} - MyStage`;
        this.elements.header.innerHTML = `<i class="${icon}"></i> ${headerText}`;
        this.elements.clearButton.innerHTML = `<i class="fas fa-trash-alt"></i> ${clearBtnText}`;
        this.elements.resultsSummary.textContent = summaryText;

        this.setupFilterOptions();
    }

    setupFilterOptions() {
        const filterContainer = document.getElementById('filterOptions');
        if (!filterContainer) return;

        filterContainer.innerHTML = '';
        const h3 = document.createElement('h3');
        const ul = document.createElement('ul');

        if (this.pageType === 'history') {
            h3.textContent = 'History Controls';
            ul.innerHTML = `
                <li><button class="sidebar-action-btn" id="pauseHistory"><i class="fas fa-pause-circle"></i> Pause History</button></li>
                <li><button class="sidebar-action-btn" id="historyControls"><i class="fas fa-search"></i> Manage Activity</button></li>
            `;
        } else if (this.pageType === 'watch_later') {
            h3.textContent = 'Playlist Actions';
            ul.innerHTML = `
                <li><button class="sidebar-action-btn" id="addToPlaylist"><i class="fas fa-plus"></i> Add Videos</button></li>
                <li><button class="sidebar-action-btn" id="sortCustom"><i class="fas fa-sort-numeric-down"></i> Sort Manually</button></li>
            `;
        } else if (this.pageType === 'liked_videos') {
            h3.textContent = 'Filter by';
            ul.innerHTML = `
                <li><button class="sidebar-action-btn" id="filterPopular"><i class="fas fa-fire"></i> Most Popular</button></li>
                <li><button class="sidebar-action-btn" id="filterNewest"><i class="fas fa-calendar-alt"></i> Newest First</button></li>
            `;
        }
        
        if (ul.innerHTML) {
            filterContainer.appendChild(h3);
            filterContainer.appendChild(ul);
        }
    }

    setupEventListeners() {
        this.elements.clearButton.addEventListener('click', () => this.handleClearAction());
        
        // Add listeners for dynamically created buttons (History specific)
        document.addEventListener('click', (e) => {
            if (e.target.id === 'pauseHistory') this.togglePauseHistory(e.target);
            if (e.target.id === 'historyControls') this.showToast('Redirecting to Activity Management...');
        });
        
        // Remove individual video
        this.elements.list.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-btn');
            if (removeBtn) {
                e.stopPropagation();
                const videoCard = removeBtn.closest('.library-video-card');
                this.removeVideo(videoCard.dataset.id, videoCard);
            } else if (e.target.closest('.library-video-card')) {
                const videoCard = e.target.closest('.library-video-card');
                window.location.href = `watch.html?id=${videoCard.dataset.id}`;
            }
        });
    }

    handleClearAction() {
        if (confirm(`Are you sure you want to ${this.elements.clearButton.textContent.trim()}?`)) {
            // Mock API call to clear data for this.pageType
            this.data = [];
            this.renderVideos();
            this.showToast(`${this.pageType} cleared successfully!`, 'success');
        }
    }
    
    togglePauseHistory(button) {
        const isPaused = button.classList.toggle('active');
        button.innerHTML = isPaused ? '<i class="fas fa-play-circle"></i> Resume History' : '<i class="fas fa-pause-circle"></i> Pause History';
        this.showToast(isPaused ? 'History recording paused.' : 'History recording resumed.', 'info');
    }

    removeVideo(videoId, cardElement) {
        // Mock API call to remove video from list
        if (confirm(`Remove this video from ${this.pageType.replace('_', ' ')}?`)) {
            this.data = this.data.filter(v => v.id !== videoId);
            cardElement.remove();
            this.showToast('Video removed.', 'info');
            if (this.data.length === 0) {
                this.showEmptyState();
            }
        }
    }

    async loadData() {
        const loadingIndicator = document.getElementById('loadingIndicator');
        loadingIndicator.classList.add('loading');

        try {
            // Mock Data Fetching based on page type
            this.data = await this.getMockData(this.pageType);
            this.renderVideos();

            if (this.data.length === 0) {
                this.showEmptyState();
            } else {
                this.elements.list.style.display = 'flex';
            }
        } catch (error) {
            this.showToast(`Failed to load ${this.pageType} data.`, 'error');
            console.error('Library Load Error:', error);
            this.showEmptyState();
        } finally {
            loadingIndicator.classList.remove('loading');
        }
    }

    renderVideos() {
        this.elements.list.innerHTML = this.data.map(video => this.createVideoCard(video)).join('');
    }

    createVideoCard(video) {
        // Reuse global formatNumber/formatDate utilities from index.js
        const formatNumber = window.formatNumber || ((n) => n.toString());
        const formatDate = window.formatDate || ((d) => d);

        return `
            <div class="library-video-card" data-id="${video.id}" data-channel-id="${video.channel.id}">
                <div class="library-video-thumbnail">
                    <img src="${video.thumbnail}" alt="${video.title}" 
                         onerror="this.src='https://via.placeholder.co/240x135/1a1a1a/ffffff?text=Video'">
                </div>
                <div class="library-video-details">
                    <h3 class="library-video-title">${video.title}</h3>
                    <p class="library-video-channel">
                        ${video.channel.name} 
                        ${video.channel.verified ? '<i class="fas fa-check-circle verified-badge" style="color:var(--primary-pink);"></i>' : ''}
                    </p>
                    <p class="library-video-meta">
                        ${formatNumber(video.views)} views • ${formatDate(video.uploadDate)} 
                        ${this.pageType === 'downloads' ? '• <i class="fas fa-download"></i> Downloaded' : ''}
                    </p>
                    <p class="library-video-description">${video.description}</p>
                </div>
                <button class="remove-btn" title="Remove from ${this.pageType.replace('_', ' ')}">
                    <i class="fas fa-ellipsis-v"></i>
                </button>
            </div>
        `;
    }
    
    showEmptyState() {
        const state = this.elements.emptyState;
        state.classList.add('active');
        this.elements.list.style.display = 'none';

        let icon, title, text;

        switch (this.pageType) {
            case 'history':
                icon = 'fas fa-history';
                title = 'History is empty';
                text = 'Videos you watch will show up here. Start watching!';
                break;
            case 'watch_later':
                icon = 'fas fa-clock';
                title = 'Save videos for later';
                text = 'Use the "Watch Later" button on videos to quickly access them here.';
                break;
            case 'liked_videos':
                icon = 'fas fa-thumbs-up';
                title = 'No liked videos';
                text = 'Your liked videos will appear in this playlist.';
                break;
            case 'downloads':
                icon = 'fas fa-download';
                title = 'No downloads available';
                text = 'Download videos to watch them offline anytime.';
                break;
        }

        state.innerHTML = `
            <i class="${icon}"></i>
            <h3>${title}</h3>
            <p>${text}</p>
            <button class="btn-outline" onclick="window.location.href='home.html'">
                <i class="fas fa-play"></i>
                Browse Videos
            </button>
        `;
    }

    // --- Mock Data Functions ---

    async getMockData(type) {
        await new Promise(r => setTimeout(r, 700));

        // Simulate data retrieval based on the type
        const mockData = {
            history: [
                { id: 'h1', title: "Last Watched: Building MyStage Backend with Supabase", duration: "18:45", views: 98000, uploadDate: "2024-01-16", description: "Deep dive into Supabase schema and R2 implementation.", channel: { id: 'c1', name: "Web Dev Pro", verified: true }, thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=240&h=135&fit=crop" },
                { id: 'h2', title: "Coding Interview Questions Explained Simply", duration: "45:30", views: 23000, uploadDate: "2024-01-15", description: "Common data structures and algorithms.", channel: { id: 'c3', name: "Interview Prep", verified: false }, thumbnail: "https://images.unsplash.com/photo-1621943003294-b153400d3d57?w=240&h=135&fit=crop" },
            ],
            watch_later: [
                { id: 'w1', title: "10 CSS Tricks for Responsive Design", duration: "12:10", views: 156000, uploadDate: "2024-01-14", description: "Must-know CSS tricks for 2024.", channel: { id: 'c4', name: "Design Insights", verified: true }, thumbnail: "https://images.unsplash.com/photo-1558655146-364adaf1fcc9?w=240&h=135&fit=crop" },
                { id: 'w2', title: "Future of AI in Web Development", duration: "32:10", views: 45000, uploadDate: "2024-01-10", description: "Exploring AI tools for developers.", channel: { id: 'c5', name: "Tech Talk", verified: false }, thumbnail: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=240&h=135&fit=crop" },
            ],
            liked_videos: [
                { id: 'l1', title: "Amazing Gaming Montages of 2024", duration: "8:00", views: 1200000, uploadDate: "2024-01-05", description: "Top 5 epic gaming moments.", channel: { id: 'c6', name: "Gaming World", verified: true }, thumbnail: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=240&h=135&fit=crop" },
            ],
            downloads: [
                { id: 'd1', title: "Travel Vlog: Himalayas Part 1 (Offline)", duration: "25:00", views: 5000, uploadDate: "2024-01-01", description: "A stunning journey through the mountains.", channel: { id: 'c7', name: "Traveler Pro", verified: true }, thumbnail: "https://images.unsplash.com/photo-1526379879527-8559ecfcaec0?w=240&h=135&fit=crop" },
            ]
        };

        // Return empty array 10% of the time to test empty state
        if (Math.random() < 0.1 && type !== 'downloads') {
             return [];
        }

        return mockData[type] || [];
    }

    showToast(message, type = 'info') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.libraryPage = new LibraryPage();
});