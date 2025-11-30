// Firebase setup (Mandatory global variables check)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, deleteDoc, onSnapshot, collection, query, getDocs, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

class WatchLaterPage {
    constructor() {
        this.db = null;
        this.auth = null;
        this.userId = null;
        this.isAuthReady = false;
        this.unsubscribe = null;
        this.videos = [];
        this.videoListContainer = document.getElementById('watchLaterList');
        this.resultsSummary = document.getElementById('resultsSummary');
        this.emptyState = document.getElementById('emptyState');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.playAllBtn = document.getElementById('playAllBtn');
        
        this.initFirebase();
        this.setupEventListeners();
    }

    async initFirebase() {
        if (!firebaseConfig) {
            console.error("Firebase config is missing.");
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Cannot initialize database. Missing Firebase config.", 'error');
            }
            return;
        }

        try {
            const app = initializeApp(firebaseConfig);
            this.db = getFirestore(app);
            this.auth = getAuth(app);

            const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
            if (initialAuthToken) {
                await signInWithCustomToken(this.auth, initialAuthToken);
            } else {
                await signInAnonymously(this.auth);
            }
            
            onAuthStateChanged(this.auth, (user) => {
                if (user) {
                    this.userId = user.uid;
                    this.isAuthReady = true;
                    this.loadWatchLater();
                } else {
                    this.userId = crypto.randomUUID(); 
                    this.isAuthReady = true;
                    this.loadWatchLater(); 
                }
            });

        } catch (error) {
            console.error("Error initializing Firebase:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Database connection failed. See console for details.", 'error');
            }
        }
    }

    setupEventListeners() {
        document.getElementById('playAllBtn').addEventListener('click', () => this.playAllVideos());
        document.getElementById('clearListBtn').addEventListener('click', () => this.clearWatchLaterList());
        document.getElementById('removeAllWatchedBtn').addEventListener('click', () => this.removeAllWatched());
        document.getElementById('sortByDateAddedBtn').addEventListener('click', (e) => this.sortVideos('addedAt', e.currentTarget));
        document.getElementById('sortByMostPopularBtn').addEventListener('click', (e) => this.sortVideos('views', e.currentTarget));
    }
    
    // --- Firestore Operations ---
    getWatchLaterCollectionRef() {
        // Path: /artifacts/{appId}/users/{userId}/watch_later
        return collection(this.db, 'artifacts', appId, 'users', this.userId, 'watch_later');
    }

    async loadWatchLater() {
        if (!this.db || !this.userId) return;
        
        this.loadingIndicator.style.display = 'block';
        
        if (this.unsubscribe) this.unsubscribe();
        
        const watchLaterQuery = query(
            this.getWatchLaterCollectionRef()
        );

        this.unsubscribe = onSnapshot(watchLaterQuery, (snapshot) => {
            this.videos = [];
            snapshot.forEach(doc => {
                this.videos.push({ id: doc.id, ...doc.data() });
            });
            
            // Default sort: by date added (most recent first)
            this.videos.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));

            this.renderWatchLater(this.videos);
            this.loadingIndicator.style.display = 'none';
        }, (error) => {
            console.error("Error listening to Watch Later:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to load Watch Later list.", 'error');
            }
            this.loadingIndicator.style.display = 'none';
        });
    }

    async removeFromWatchLater(videoId, docId) {
        if (!this.db || !this.userId) return;

        try {
            await deleteDoc(doc(this.getWatchLaterCollectionRef(), docId));
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Video removed from Watch Later.", 'info');
            }
        } catch (error) {
            console.error("Error removing video from Watch Later:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to remove video.", 'error');
            }
        }
    }

    async clearWatchLaterList() {
        if (!confirm('Are you sure you want to clear your entire Watch Later list?')) {
            return;
        }

        if (!this.db || !this.userId) {
            this.showToast("Database not ready.", 'error');
            return;
        }

        try {
            const q = query(this.getWatchLaterCollectionRef());
            const snapshot = await getDocs(q);
            const batch = writeBatch(this.db);
            
            snapshot.forEach(document => {
                batch.delete(doc(this.getWatchLaterCollectionRef(), document.id));
            });
            
            await batch.commit();
            
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Watch Later list cleared successfully!", 'success');
            }
        } catch (error) {
            console.error("Error clearing Watch Later list:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to clear list.", 'error');
            }
        }
    }

    async removeAllWatched() {
        if (!confirm('Are you sure you want to remove all videos you have already watched?')) {
            return;
        }
        
        // In a real app, 'watched' status would be stored in the video document or user profile.
        // For this mock, we'll simulate it by removing a few random videos.
        if (window.myStageApp && window.myStageApp.showToast) {
             window.myStageApp.showToast("Simulating removal of watched videos...", 'info');
        }
        
        try {
            const removableVideos = this.videos.slice(0, Math.min(3, this.videos.length));
            const batch = writeBatch(this.db);
            
            removableVideos.forEach(video => {
                batch.delete(doc(this.getWatchLaterCollectionRef(), video.id));
            });
            
            await batch.commit();
            
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast(`${removableVideos.length} watched videos removed!`, 'success');
            }
        } catch (error) {
            console.error("Error removing watched videos:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to remove watched videos.", 'error');
            }
        }
    }

    // --- Rendering and Utility ---

    renderWatchLater(videos) {
        this.videoListContainer.innerHTML = '';
        this.resultsSummary.textContent = `${videos.length} videos saved`;

        if (videos.length === 0) {
            this.emptyState.classList.add('active');
            this.playAllBtn.style.display = 'none';
            return;
        }

        this.emptyState.classList.remove('active');
        this.playAllBtn.style.display = 'inline-flex';
        
        videos.forEach(video => {
            this.videoListContainer.innerHTML += this.createVideoCard(video);
        });
        
        this.videoListContainer.querySelectorAll('.remove-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const videoId = button.closest('.library-video-card').dataset.videoId;
                const docId = button.closest('.library-video-card').dataset.docId;
                this.removeFromWatchLater(videoId, docId);
            });
        });
    }

    createVideoCard(video) {
        const fallbackTitle = "Video Title Not Found";
        const fallbackChannel = "Unknown Channel";
        const fallbackDesc = "No description available.";
        
        return `
            <div class="library-video-card" data-video-id="${video.videoId}" data-doc-id="${video.id}" onclick="window.location.href='watch.html?id=${video.videoId}'">
                <div class="library-video-thumbnail">
                    <img src="${video.thumbnail || 'https://placehold.co/240x135/1a1a1a/ffffff?text=Video'}" alt="${video.title || fallbackTitle}" 
                         onerror="this.src='https://placehold.co/240x135/1a1a1a/ffffff?text=Video'">
                </div>
                <div class="library-video-details">
                    <h3 class="library-video-title">${video.title || fallbackTitle}</h3>
                    <p class="library-video-channel">${video.channelName || fallbackChannel}</p>
                    <p class="library-video-meta">
                        Added: ${this.formatDate(video.addedAt)}
                        • Duration: ${video.duration || 'N/A'}
                        • Views: ${video.views ? this.formatNumber(video.views) : 'N/A'}
                    </p>
                    <p class="library-video-description">${video.description || fallbackDesc}</p>
                </div>
                <button class="remove-btn" title="Remove from Watch Later">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    }

    sortVideos(key, button) {
        // Remove active class from all sort buttons
        document.querySelectorAll('.library-sidebar .sidebar-section:nth-child(2) .sidebar-action-btn').forEach(btn => {
            btn.classList.remove('btn-primary');
        });
        // Add active class to the clicked button
        button.classList.add('btn-primary');
        
        let sortedVideos = [...this.videos];

        if (key === 'addedAt') {
            // Sort by addedAt (descending - newest first)
            sortedVideos.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
            this.showToast('Sorted by Date Added', 'info');
        } else if (key === 'views') {
            // Sort by views (descending - most popular first)
            sortedVideos.sort((a, b) => (b.views || 0) - (a.views || 0));
            this.showToast('Sorted by Most Popular (Views)', 'info');
        }

        this.renderWatchLater(sortedVideos);
    }
    
    playAllVideos() {
        if (this.videos.length > 0) {
            // Redirect to the first video with a playlist query parameter
            const firstVideoId = this.videos[0].videoId;
            const videoIds = this.videos.map(v => v.videoId).join(',');
            
            // In a real app, you'd generate a playlist ID, but for this structure:
            window.location.href = `watch.html?id=${firstVideoId}&list=WL&videos=${videoIds}`;
        }
    }

    // Utility functions (copied/adapted from index.js/home.js)
    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }
    
    formatDate(timestamp) {
        if (!timestamp) return 'N/A';
        const date = timestamp instanceof Date ? timestamp : (timestamp.toDate ? timestamp.toDate() : new Date(timestamp));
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

    showToast(message, type = 'info') {
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
        }
    }
}

// Initialize the page logic
document.addEventListener('DOMContentLoaded', () => {
    window.watchLaterPage = new WatchLaterPage();
});