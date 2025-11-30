class NotificationsPage {
    constructor() {
        this.currentFilter = 'all';
        this.notifications = [];
        this.currentPage = 1;
        this.hasMore = true;
        this.isLoading = false;
        
        this.elements = {
            feed: document.getElementById('notificationsFeed'),
            loadingIndicator: document.getElementById('loadingIndicator'),
            emptyState: document.getElementById('emptyState'),
            unseenCountBadge: document.getElementById('unseenCount'),
            filterButtons: document.querySelectorAll('.filter-btn'),
            markAllReadBtn: document.getElementById('markAllReadBtn')
        };
        
        this.init();
    }

    async init() {
        this.checkLogin();
        this.setupEventListeners();
        await this.loadNotificationsFeed(true);
        this.setupInfiniteScroll();
    }

    checkLogin() {
        if (!localStorage.getItem('mystage_user')) {
            if (window.confirm('You must be logged in to view notifications. Go to Login page?')) {
                window.location.href = 'login.html';
            } else {
                window.location.href = 'home.html';
            }
        }
    }

    setupEventListeners() {
        // Filter buttons
        this.elements.filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleFilterChange(e.target.dataset.filter, btn);
            });
        });

        // Mark all read button
        this.elements.markAllReadBtn.addEventListener('click', () => this.markAllAsRead());
        
        // Notification click to mark as read
        this.elements.feed.addEventListener('click', (e) => {
            const item = e.target.closest('.notification-item');
            if (item && item.classList.contains('unseen')) {
                const notiId = item.dataset.id;
                this.markAsRead(notiId, item);
            }
        });
        
        // Controls click (remove/hide)
        this.elements.feed.addEventListener('click', (e) => {
            const controlBtn = e.target.closest('.notification-controls button');
            if (controlBtn) {
                e.stopPropagation(); // Prevent item click
                const item = controlBtn.closest('.notification-item');
                const notiId = item.dataset.id;
                this.removeNotification(notiId, item);
            }
        });
    }

    // --- Core Logic ---

    async loadNotificationsFeed(reset = false) {
        if (this.isLoading && !reset) return;
        this.isLoading = true;
        this.elements.loadingIndicator.classList.add('loading');

        if (reset) {
            this.currentPage = 1;
            this.notifications = [];
            this.elements.feed.innerHTML = this.createSkeletonLoader(5);
            this.hasMore = true;
        }

        try {
            const newNotifications = await this.getMockNotifications(this.currentFilter, this.currentPage);
            
            if (newNotifications.length === 0 && this.currentPage === 1) {
                this.showEmptyState();
            } else if (newNotifications.length === 0) {
                this.hasMore = false;
                this.showToast('No older notifications found.', 'info');
            } else {
                this.notifications = reset ? newNotifications : [...this.notifications, ...newNotifications];
                this.renderNotifications(newNotifications, reset);
                this.currentPage++;
                this.hideEmptyState();
            }
            this.updateUnseenCount();

        } catch (error) {
            this.showToast('Failed to load notifications.', 'error');
            console.error(error);
        } finally {
            this.isLoading = false;
            this.elements.loadingIndicator.classList.remove('loading');
        }
    }

    renderNotifications(newNotifications, replace = false) {
        if (replace) {
            this.elements.feed.innerHTML = '';
        }

        newNotifications.forEach(noti => {
            this.elements.feed.insertAdjacentHTML('beforeend', this.createNotificationItem(noti));
        });
    }

    createNotificationItem(noti) {
        const isUnseen = noti.status === 'unseen';
        let iconHtml = '';
        let mediaHtml = '';
        
        // Determine Icon/Avatar
        if (noti.channel_avatar) {
            iconHtml = `<div class="notification-avatar"><img src="${noti.channel_avatar}" alt="Channel"></div>`;
        } else {
            const iconClass = this.getIconForType(noti.type);
            iconHtml = `<div class="notification-icon-group"><i class="${iconClass}"></i></div>`;
        }

        // Determine Media/Thumbnail
        if (noti.thumbnail) {
            mediaHtml = `
                <div class="notification-media">
                    <img src="${noti.thumbnail}" alt="Media">
                    <span class="media-type-badge">${noti.media_type || 'Video'}</span>
                </div>
            `;
        }

        // Construct main text
        let textContent = noti.text.replace(/\[([^\]]+)\]/g, '<strong>$1</strong>');

        return `
            <div class="notification-item ${isUnseen ? 'unseen' : ''}" 
                 data-id="${noti.id}" 
                 data-type="${noti.type}"
                 onclick="window.location.href='${noti.link}'">
                
                ${iconHtml}
                
                <div class="notification-content">
                    <p class="notification-text">${textContent}</p>
                    <span class="notification-time">${this.formatDate(noti.created_at)}</span>
                </div>

                ${mediaHtml}

                <div class="notification-controls">
                    <button title="Remove notification">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }

    getIconForType(type) {
        switch (type) {
            case 'new_upload': return 'fas fa-upload';
            case 'live': return 'fas fa-broadcast-tower';
            case 'comment': return 'fas fa-comment-dots';
            case 'like': return 'fas fa-thumbs-up';
            case 'mention': return 'fas fa-at';
            default: return 'fas fa-info-circle';
        }
    }

    // --- Filtering and Interaction ---

    handleFilterChange(filter, element) {
        if (this.currentFilter === filter) return;

        this.elements.filterButtons.forEach(btn => btn.classList.remove('active'));
        element.classList.add('active');
        
        this.currentFilter = filter;
        this.showToast(`Filter applied: ${filter}`, 'info');
        this.loadNotificationsFeed(true);
    }
    
    updateUnseenCount() {
        // Count the unseen items in the current notifications array (mocking DB count)
        const unseenCount = this.notifications.filter(n => n.status === 'unseen').length;
        this.elements.unseenCountBadge.textContent = unseenCount > 9 ? '9+' : unseenCount;
        this.elements.unseenCountBadge.style.display = unseenCount > 0 ? 'inline-block' : 'none';
        
        // Update the header badge (if available, requires index.js)
        const headerBadge = document.querySelector('#notificationsBtn .notification-badge');
        if (headerBadge) {
            headerBadge.textContent = unseenCount > 9 ? '9+' : unseenCount;
            headerBadge.style.display = unseenCount > 0 ? 'flex' : 'none';
        }
    }

    async markAsRead(notiId, element) {
        // Mock API Call: PATCH /api/notifications/:id/read
        await this.mockApiCall(`/api/notifications/${notiId}/read`, { method: 'PATCH' });
        
        element.classList.remove('unseen');
        // Update local status
        const noti = this.notifications.find(n => n.id === notiId);
        if (noti) noti.status = 'read';
        
        this.updateUnseenCount();
        this.showToast('Notification marked as read.', 'success');
    }

    async markAllAsRead() {
        // Mock API Call: POST /api/notifications/mark-all-read
        await this.mockApiCall('/api/notifications/mark-all-read', { method: 'POST' });
        
        this.elements.feed.querySelectorAll('.unseen').forEach(item => {
            item.classList.remove('unseen');
        });
        
        this.notifications.forEach(n => n.status = 'read');
        this.updateUnseenCount();
        this.showToast('All notifications marked as read!', 'success');
    }

    async removeNotification(notiId, element) {
        if (confirm('Are you sure you want to remove this notification?')) {
            // Mock API Call: DELETE /api/notifications/:id
            await this.mockApiCall(`/api/notifications/${notiId}`, { method: 'DELETE' });
            
            // Remove from DOM and array
            element.remove();
            this.notifications = this.notifications.filter(n => n.id !== notiId);
            this.updateUnseenCount();
            this.showToast('Notification removed.', 'info');
        }
    }
    
    showEmptyState() {
        this.elements.feed.innerHTML = '';
        this.elements.emptyState.classList.add('active');
    }

    hideEmptyState() {
        this.elements.emptyState.classList.remove('active');
    }

    setupInfiniteScroll() {
        window.addEventListener('scroll', () => {
            if (this.isLoading || !this.hasMore) return;
            
            const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
            
            if (scrollTop + clientHeight >= scrollHeight - 800) {
                this.loadNotificationsFeed(false);
            }
        });
    }

    // --- Utility and Mock Data ---

    formatDate(dateString) {
        // Reuses format logic from index.js/home.js
        return window.formatDate ? window.formatDate(dateString) : new Date(dateString).toLocaleString();
    }
    
    showToast(message, type = 'info') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
        }
    }

    async mockApiCall(url, options = {}) {
        await new Promise(r => setTimeout(r, 200));
        console.log(`[Mock API] ${options.method || 'GET'} ${url} success`);
        return true;
    }

    async getMockNotifications(filter, page) {
        // Mock API Call: GET /api/notifications?filter=...&page=...
        return new Promise(resolve => {
            setTimeout(() => {
                if (page > 1) return resolve([]);
                
                let mockData = [
                    {
                        id: 'n1', type: 'new_upload', status: 'unseen', created_at: "2025-11-30T09:00:00Z",
                        text: "New video from [Web Dev Pro]: How to deploy your app on Render.",
                        channel_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=48&h=48&fit=crop&crop=face",
                        thumbnail: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=120&h=67&fit=crop",
                        link: "watch.html?id=123"
                    },
                    {
                        id: 'n2', type: 'comment', status: 'unseen', created_at: "2025-11-30T08:30:00Z",
                        text: "[Code Enthusiast] commented on your video: 'Great explanation!'",
                        channel_avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=48&h=48&fit=crop&crop=face",
                        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=120&h=67&fit=crop",
                        link: "watch.html?id=456&comment=12"
                    },
                    {
                        id: 'n3', type: 'live', status: 'unseen', created_at: "2025-11-30T08:00:00Z",
                        text: "[Gaming World] is now LIVE: Building the Ultimate Gaming PC!",
                        channel_avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=48&h=48&fit=crop&crop=face",
                        thumbnail: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=120&h=67&fit=crop",
                        link: "watch.html?id=789&live=true"
                    },
                    {
                        id: 'n4', type: 'like', status: 'read', created_at: "2025-11-29T19:00:00Z",
                        text: "[10 others] liked your comment on the latest Tech video.",
                        channel_avatar: null, // General Icon
                        thumbnail: null,
                        link: "watch.html?id=456&comment=34"
                    },
                    {
                        id: 'n5', type: 'new_upload', status: 'read', created_at: "2025-11-28T10:00:00Z",
                        text: "New video from [Music Channel]: Official Music Video - Red Sky.",
                        channel_avatar: "https://images.unsplash.com/photo-1590086782957-93c06ef21604?w=48&h=48&fit=crop&crop=face",
                        thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=120&h=67&fit=crop",
                        link: "watch.html?id=101"
                    }
                ];

                if (filter === 'unseen') {
                    mockData = mockData.filter(n => n.status === 'unseen');
                } else if (filter === 'channel') {
                    mockData = mockData.filter(n => ['new_upload', 'live'].includes(n.type));
                } else if (filter === 'activity') {
                    mockData = mockData.filter(n => ['comment', 'like', 'mention'].includes(n.type));
                }
                
                resolve(mockData);
            }, 800);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Check if window.myStageApp is available (from index.js)
    if (window.myStageApp) {
        window.notificationsPage = new NotificationsPage();
    } else {
        // Fallback delay
        setTimeout(() => {
            window.notificationsPage = new NotificationsPage();
        }, 100);
    }
});