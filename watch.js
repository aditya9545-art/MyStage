class WatchPage {
    constructor() {
        this.videoData = null;
        this.comments = [];
        this.suggestions = [];
        this.isPlaying = false;
        this.isTheaterMode = false;
        this.isFullscreen = false;
        this.isMiniplayer = false;
        this.currentVolume = 100;
        this.currentPlaybackRate = 1;
        
        this.init();
    }

    async init() {
        await this.loadVideoData();
        await this.loadComments();
        await this.loadSuggestions();
        this.setupVideoPlayer();
        this.setupEventListeners();
        this.setupVideoControls();
        this.setupComments();
        this.setupSettingsModal();
    }

    async loadVideoData() {
        // Get video ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const videoId = urlParams.get('id') || '1';
        
        try {
            // Simulate API call
            this.videoData = await this.getVideoData(videoId);
            this.updateVideoUI();
        } catch (error) {
            console.error('Error loading video data:', error);
            this.showError('Failed to load video');
        }
    }

    async loadComments() {
        try {
            this.comments = await this.getComments();
            this.renderComments();
        } catch (error) {
            console.error('Error loading comments:', error);
        }
    }

    async loadSuggestions() {
        try {
            this.suggestions = await this.getSuggestions();
            this.renderSuggestions();
        } catch (error) {
            console.error('Error loading suggestions:', error);
        }
    }

    setupVideoPlayer() {
        this.video = document.getElementById('mainVideo');
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.playBtn = document.getElementById('playBtn');
        this.progressBar = document.getElementById('progressBar');
        this.progressFilled = document.getElementById('progressFilled');
        this.progressThumb = document.getElementById('progressThumb');
        this.currentTimeEl = document.getElementById('currentTime');
        this.durationEl = document.getElementById('duration');
        this.volumeBtn = document.getElementById('volumeBtn');
        this.volumeSlider = document.getElementById('volumeSlider');
        this.rewindBtn = document.getElementById('rewindBtn');
        this.forwardBtn = document.getElementById('forwardBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.miniplayerBtn = document.getElementById('miniplayerBtn');
        this.theaterBtn = document.getElementById('theaterBtn');
        this.fullscreenBtn = document.getElementById('fullscreenBtn');
        this.videoPlayer = document.getElementById('videoPlayer');

        // Set initial volume
        this.video.volume = this.currentVolume / 100;
    }

    setupEventListeners() {
        // Video events
        this.video.addEventListener('loadedmetadata', () => {
            this.durationEl.textContent = this.formatTime(this.video.duration);
        });

        this.video.addEventListener('timeupdate', () => {
            this.updateProgress();
            this.currentTimeEl.textContent = this.formatTime(this.video.currentTime);
        });

        this.video.addEventListener('play', () => {
            this.isPlaying = true;
            this.updatePlayButtons();
        });

        this.video.addEventListener('pause', () => {
            this.isPlaying = false;
            this.updatePlayButtons();
        });

        this.video.addEventListener('volumechange', () => {
            this.updateVolumeUI();
        });

        // Play/Pause buttons
        this.playPauseBtn.addEventListener('click', () => this.togglePlay());
        this.playBtn.addEventListener('click', () => this.togglePlay());

        // Progress bar
        this.progressBar.addEventListener('click', (e) => this.seek(e));
        this.progressBar.addEventListener('mousemove', (e) => this.showHoverTime(e));

        // Volume controls
        this.volumeBtn.addEventListener('click', () => this.toggleMute());
        this.volumeSlider.addEventListener('input', () => this.changeVolume());

        // Skip buttons
        this.rewindBtn.addEventListener('click', () => this.skip(-10));
        this.forwardBtn.addEventListener('click', () => this.skip(25));

        // Player modes
        this.theaterBtn.addEventListener('click', () => this.toggleTheaterMode());
        this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.miniplayerBtn.addEventListener('click', () => this.toggleMiniplayer());

        // Video actions
        this.setupVideoActions();

        // Description toggle
        const showMoreBtn = document.getElementById('showMoreBtn');
        const descriptionText = document.getElementById('descriptionText');
        
        if (showMoreBtn && descriptionText) {
            showMoreBtn.addEventListener('click', () => {
                descriptionText.classList.toggle('collapsed');
                showMoreBtn.textContent = descriptionText.classList.contains('collapsed') ? 'Show more' : 'Show less';
            });
        }

        // Comment submission
        this.setupCommentSubmission();
    }

    setupVideoControls() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            
            switch(e.key.toLowerCase()) {
                case ' ':
                case 'k':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'f':
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case 't':
                    e.preventDefault();
                    this.toggleTheaterMode();
                    break;
                case 'm':
                    e.preventDefault();
                    this.toggleMute();
                    break;
                case 'arrowleft':
                case 'j':
                    e.preventDefault();
                    this.skip(-10);
                    break;
                case 'arrowright':
                case 'l':
                    e.preventDefault();
                    this.skip(25);
                    break;
                case '0':
                case 'home':
                    e.preventDefault();
                    this.video.currentTime = 0;
                    break;
                case 'end':
                    e.preventDefault();
                    this.video.currentTime = this.video.duration;
                    break;
                case '1':
                case '2':
                case '3':
                case '4':
                case '5':
                case '6':
                case '7':
                case '8':
                case '9':
                    e.preventDefault();
                    const percentage = parseInt(e.key) / 10;
                    this.video.currentTime = this.video.duration * percentage;
                    break;
            }
        });
    }

    setupVideoActions() {
        const likeBtn = document.getElementById('likeBtn');
        const dislikeBtn = document.getElementById('dislikeBtn');
        const shareBtn = document.getElementById('shareBtn');
        const saveBtn = document.getElementById('saveBtn');
        const clipBtn = document.getElementById('clipBtn');
        const subscribeBtn = document.getElementById('subscribeBtn');

        if (likeBtn) {
            likeBtn.addEventListener('click', () => this.toggleLike());
        }

        if (dislikeBtn) {
            dislikeBtn.addEventListener('click', () => this.toggleDislike());
        }

        if (shareBtn) {
            shareBtn.addEventListener('click', () => this.shareVideo());
        }

        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.toggleSave());
        }

        if (clipBtn) {
            clipBtn.addEventListener('click', () => this.createClip());
        }

        if (subscribeBtn) {
            subscribeBtn.addEventListener('click', () => this.toggleSubscribe());
        }
    }

    setupComments() {
        // Comment sorting
        const sortBtn = document.querySelector('.sort-btn');
        if (sortBtn) {
            sortBtn.addEventListener('click', () => this.showSortOptions());
        }
    }

    setupCommentSubmission() {
        const commentInput = document.querySelector('.comment-input');
        const commentBtn = document.querySelector('.comment-btn');
        const cancelBtn = document.querySelector('.cancel-btn');

        if (commentInput && commentBtn) {
            commentInput.addEventListener('input', () => {
                commentBtn.disabled = !commentInput.value.trim();
            });

            commentBtn.addEventListener('click', () => {
                this.submitComment(commentInput.value.trim());
                commentInput.value = '';
                commentBtn.disabled = true;
            });
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                commentInput.value = '';
                commentBtn.disabled = true;
            });
        }
    }

    setupSettingsModal() {
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsModal = document.getElementById('settingsModal');
        const closeSettings = document.getElementById('closeSettings');
        const qualitySelect = document.querySelector('.quality-select');
        const speedSelect = document.querySelector('.speed-select');
        const subtitleSelect = document.querySelector('.subtitle-select');

        if (settingsBtn && settingsModal) {
            settingsBtn.addEventListener('click', () => {
                settingsModal.classList.add('active');
            });
        }

        if (closeSettings && settingsModal) {
            closeSettings.addEventListener('click', () => {
                settingsModal.classList.remove('active');
            });
        }

        // Close modal when clicking outside
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) {
                settingsModal.classList.remove('active');
            }
        });

        // Playback speed
        if (speedSelect) {
            speedSelect.addEventListener('change', (e) => {
                this.video.playbackRate = parseFloat(e.target.value) || 1;
                this.currentPlaybackRate = this.video.playbackRate;
            });
        }
    }

    togglePlay() {
        if (this.video.paused) {
            this.video.play();
        } else {
            this.video.pause();
        }
    }

    updatePlayButtons() {
        const icon = this.isPlaying ? 'fa-pause' : 'fa-play';
        this.playPauseBtn.innerHTML = `<i class="fas ${icon}"></i>`;
        this.playBtn.innerHTML = `<i class="fas ${icon}"></i>`;
    }

    updateProgress() {
        const percent = (this.video.currentTime / this.video.duration) * 100;
        this.progressFilled.style.width = `${percent}%`;
        this.progressThumb.style.left = `${percent}%`;
    }

    seek(e) {
        const rect = this.progressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        this.video.currentTime = percent * this.video.duration;
    }

    showHoverTime(e) {
        // Could implement time preview on hover
    }

    toggleMute() {
        this.video.muted = !this.video.muted;
        this.updateVolumeUI();
    }

    changeVolume() {
        this.currentVolume = this.volumeSlider.value;
        this.video.volume = this.currentVolume / 100;
        this.updateVolumeUI();
    }

    updateVolumeUI() {
        const volume = this.video.muted ? 0 : this.video.volume * 100;
        let icon = 'fa-volume-mute';
        
        if (volume > 50) icon = 'fa-volume-up';
        else if (volume > 0) icon = 'fa-volume-down';
        
        this.volumeBtn.innerHTML = `<i class="fas ${icon}"></i>`;
        this.volumeSlider.value = volume;
    }

    skip(seconds) {
        this.video.currentTime += seconds;
    }

    toggleTheaterMode() {
        this.isTheaterMode = !this.isTheaterMode;
        this.videoPlayer.classList.toggle('theater', this.isTheaterMode);
        
        // Update button icon
        const icon = this.isTheaterMode ? 'fa-compress' : 'fa-expand';
        this.theaterBtn.innerHTML = `<i class="fas ${icon}"></i>`;
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            this.videoPlayer.requestFullscreen().catch(err => {
                console.error('Error attempting to enable fullscreen:', err);
            });
            this.isFullscreen = true;
        } else {
            document.exitFullscreen();
            this.isFullscreen = false;
        }
    }

    toggleMiniplayer() {
        this.isMiniplayer = !this.isMiniplayer;
        this.videoPlayer.classList.toggle('miniplayer', this.isMiniplayer);
        
        // Update button icon
        const icon = this.isMiniplayer ? 'fa-expand' : 'fa-compress';
        this.miniplayerBtn.innerHTML = `<i class="fas ${icon}"></i>`;
    }

    toggleLike() {
        const likeBtn = document.getElementById('likeBtn');
        const dislikeBtn = document.getElementById('dislikeBtn');
        
        likeBtn.classList.toggle('active');
        dislikeBtn.classList.remove('active');
        
        if (likeBtn.classList.contains('active')) {
            this.showToast('Liked video');
        } else {
            this.showToast('Removed like');
        }
    }

    toggleDislike() {
        const likeBtn = document.getElementById('likeBtn');
        const dislikeBtn = document.getElementById('dislikeBtn');
        
        dislikeBtn.classList.toggle('active');
        likeBtn.classList.remove('active');
        
        if (dislikeBtn.classList.contains('active')) {
            this.showToast('Disliked video');
        } else {
            this.showToast('Removed dislike');
        }
    }

    shareVideo() {
        const shareUrl = window.location.href;
        
        if (navigator.share) {
            navigator.share({
                title: this.videoData.title,
                url: shareUrl
            }).catch(() => {
                this.copyToClipboard(shareUrl);
            });
        } else {
            this.copyToClipboard(shareUrl);
        }
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Link copied to clipboard');
        } catch (err) {
            console.error('Failed to copy: ', err);
            this.showToast('Failed to copy link', 'error');
        }
    }

    toggleSave() {
        const saveBtn = document.getElementById('saveBtn');
        saveBtn.classList.toggle('active');
        
        if (saveBtn.classList.contains('active')) {
            saveBtn.innerHTML = '<i class="fas fa-bookmark"></i><span>Saved</span>';
            this.showToast('Video saved to library');
        } else {
            saveBtn.innerHTML = '<i class="far fa-bookmark"></i><span>Save</span>';
            this.showToast('Video removed from library');
        }
    }

    createClip() {
        this.showToast('Clip feature coming soon!', 'info');
    }

    toggleSubscribe() {
        const subscribeBtn = document.getElementById('subscribeBtn');
        const isSubscribed = subscribeBtn.textContent.includes('Subscribed');
        
        if (isSubscribed) {
            subscribeBtn.innerHTML = '<i class="fas fa-bell-slash"></i> Subscribe';
            subscribeBtn.style.background = 'var(--primary-red)';
            this.showToast('Unsubscribed from channel');
        } else {
            subscribeBtn.innerHTML = '<i class="fas fa-bell"></i> Subscribed';
            subscribeBtn.style.background = 'var(--secondary-dark)';
            this.showToast('Subscribed to channel');
        }
    }

    async submitComment(text) {
        if (!text.trim()) return;
        
        try {
            // Simulate API call
            const newComment = {
                id: Date.now(),
                author: 'You',
                avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face',
                text: text,
                time: 'Just now',
                likes: 0
            };
            
            this.comments.unshift(newComment);
            this.renderComments();
            this.updateCommentsCount();
            this.showToast('Comment posted');
        } catch (error) {
            this.showToast('Failed to post comment', 'error');
        }
    }

    showSortOptions() {
        // Implement sort options dropdown
        this.showToast('Sort options coming soon!', 'info');
    }

    updateVideoUI() {
        if (!this.videoData) return;
        
        const videoTitle = document.getElementById('videoTitle');
        const viewsCount = document.getElementById('viewsCount');
        const uploadDate = document.getElementById('uploadDate');
        const descriptionText = document.getElementById('descriptionText');
        const commentsCount = document.getElementById('commentsCount');
        
        if (videoTitle) videoTitle.textContent = this.videoData.title;
        if (viewsCount) viewsCount.textContent = this.formatNumber(this.videoData.views) + ' views';
        if (uploadDate) uploadDate.textContent = `Premiered on ${this.formatDate(this.videoData.uploadDate)}`;
        if (descriptionText) descriptionText.textContent = this.videoData.description;
        if (commentsCount) commentsCount.textContent = this.formatNumber(this.videoData.comments);
    }

    renderComments() {
        const commentsList = document.getElementById('commentsList');
        if (!commentsList) return;
        
        commentsList.innerHTML = this.comments.map(comment => `
            <div class="comment">
                <div class="comment-avatar">
                    <img src="${comment.avatar}" alt="${comment.author}">
                </div>
                <div class="comment-content">
                    <div class="comment-header">
                        <span class="comment-author">${comment.author}</span>
                        <span class="comment-time">${comment.time}</span>
                    </div>
                    <p class="comment-text">${comment.text}</p>
                    <div class="comment-actions">
                        <button class="comment-action-btn">
                            <i class="far fa-thumbs-up"></i>
                            ${this.formatNumber(comment.likes)}
                        </button>
                        <button class="comment-action-btn">
                            <i class="far fa-thumbs-down"></i>
                        </button>
                        <button class="comment-action-btn">Reply</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderSuggestions() {
        const suggestionsList = document.getElementById('suggestionsList');
        if (!suggestionsList) return;
        
        suggestionsList.innerHTML = this.suggestions.map(video => `
            <div class="suggestion-item" onclick="window.location.href='watch.html?id=${video.id}'">
                <div class="suggestion-thumbnail">
                    <img src="${video.thumbnail}" alt="${video.title}">
                    <span class="suggestion-duration">${video.duration}</span>
                </div>
                <div class="suggestion-info">
                    <h4 class="suggestion-title">${video.title}</h4>
                    <p class="suggestion-channel">${video.channel.name}</p>
                    <div class="suggestion-meta">
                        <span>${this.formatNumber(video.views)} views</span>
                        <span>•</span>
                        <span>${video.uploadDate}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    updateCommentsCount() {
        const commentsCount = document.getElementById('commentsCount');
        if (commentsCount) {
            commentsCount.textContent = this.formatNumber(this.comments.length);
        }
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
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
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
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
    async getVideoData(videoId) {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve({
                    id: videoId,
                    title: "How to Build Modern Web Applications with JavaScript - Complete Tutorial 2024",
                    views: 125843,
                    uploadDate: "2024-01-15",
                    description: `In this comprehensive tutorial, we'll build a modern web application from scratch using JavaScript, HTML, and CSS. Learn about ES6+ features, async/await, modules, and much more!

🔔 Subscribe for more web development tutorials!

📚 Chapters:
0:00 Introduction
2:15 Project Setup
5:30 HTML Structure
10:45 CSS Styling
15:20 JavaScript Basics
25:40 Advanced Features
35:00 Deployment

💻 Source Code: https://github.com/webdevpro/modern-js-app

#JavaScript #WebDevelopment #CodingTutorial`,
                    likes: 12500,
                    dislikes: 245,
                    comments: 1248,
                    channel: {
                        name: "Web Dev Pro",
                        subscribers: "1.2M",
                        isSubscribed: true
                    }
                });
            }, 500);
        });
    }

    async getComments() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 1,
                        author: "Coding Enthusiast",
                        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face",
                        text: "This is exactly what I was looking for! The explanations are so clear and easy to understand.",
                        time: "2 days ago",
                        likes: 42
                    },
                    {
                        id: 2,
                        author: "Web Developer",
                        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
                        text: "Great tutorial! Could you make a video about React hooks next?",
                        time: "1 day ago",
                        likes: 28
                    },
                    {
                        id: 3,
                        author: "Beginner Programmer",
                        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face",
                        text: "Thanks for making this! I've learned so much from your channel.",
                        time: "3 hours ago",
                        likes: 15
                    }
                ]);
            }, 300);
        });
    }

    async getSuggestions() {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve([
                    {
                        id: 2,
                        title: "React Hooks Tutorial - Learn useState, useEffect in 30 Minutes",
                        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=200&h=112&fit=crop",
                        duration: "28:15",
                        views: 89000,
                        uploadDate: "3 days ago",
                        channel: {
                            name: "React Master"
                        }
                    },
                    {
                        id: 3,
                        title: "CSS Grid vs Flexbox - When to Use What",
                        thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=112&fit=crop",
                        duration: "15:42",
                        views: 45600,
                        uploadDate: "1 week ago",
                        channel: {
                            name: "CSS Wizard"
                        }
                    },
                    {
                        id: 4,
                        title: "Node.js Backend Development Full Course",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=200&h=112&fit=crop",
                        duration: "2:15:30",
                        views: 123000,
                        uploadDate: "2 weeks ago",
                        channel: {
                            name: "Backend Pro"
                        }
                    }
                ]);
            }, 400);
        });
    }
}

// Initialize watch page
document.addEventListener('DOMContentLoaded', () => {
    window.watchPage = new WatchPage();
});