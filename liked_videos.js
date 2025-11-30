// Firebase setup (Mandatory global variables check)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, deleteDoc, onSnapshot, collection, query } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

class LikedVideosPage {
    constructor() {
        this.db = null;
        this.auth = null;
        this.userId = null;
        this.isAuthReady = false;
        this.unsubscribe = null;
        this.videos = [];
        this.isPublic = false; // Default privacy
        
        this.videoListContainer = document.getElementById('likedVideosList');
        this.resultsSummary = document.getElementById('resultsSummary');
        this.emptyState = document.getElementById('emptyState');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.playAllBtn = document.getElementById('playAllBtn');
        this.togglePrivacyBtn = document.getElementById('togglePrivacyBtn');
        this.privacyText = document.getElementById('privacyText');
        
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
                    this.loadLikedVideos();
                } else {
                    this.userId = crypto.randomUUID();
                    this.isAuthReady = true;
                    this.loadLikedVideos();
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
        this.playAllBtn.addEventListener('click', () => this.playAllVideos());
        this.togglePrivacyBtn.addEventListener('click', () => this.togglePrivacy());
        document.getElementById('shufflePlayBtn').addEventListener('click', () => this.shufflePlay());
    }
    
    // --- Firestore Operations ---
    getLikedVideosCollectionRef() {
        // Path: /artifacts/{appId}/users/{userId}/liked_videos
        return collection(this.db, 'artifacts', appId, 'users', this.userId, 'liked_videos');
    }

    async loadLikedVideos() {
        if (!this.db || !this.userId) return;
        
        this.loadingIndicator.style.display = 'block';
        
        if (this.unsubscribe) this.unsubscribe();
        
        const likedVideosQuery = query(
            this.getLikedVideosCollectionRef()
        );

        this.unsubscribe = onSnapshot(likedVideosQuery, (snapshot) => {
            this.videos = [];
            snapshot.forEach(doc => {
                this.videos.push({ id: doc.id, ...doc.data() });
            });
            
            // Default sort: by date added (most recent first)
            this.videos.sort((a, b) => (b.likedAt || 0) - (a.likedAt || 0));

            this.renderLikedVideos(this.videos);
            this.loadingIndicator.style.display = 'none';
        }, (error) => {
            console.error("Error listening to Liked Videos:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to load liked videos.", 'error');
            }
            this.loadingIndicator.style.display = 'none';
        });
    }

    async unlikeVideo(videoId, docId) {
        if (!this.db || !this.userId) return;

        try {
            await deleteDoc(doc(this.getLikedVideosCollectionRef(), docId));
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Video unliked successfully.", 'info');
            }
        } catch (error) {
            console.error("Error unliking video:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to unlike video.", 'error');
            }
        }
    }

    // --- Rendering and Utility ---

    renderLikedVideos(videos) {
        this.videoListContainer.innerHTML = '';
        this.resultsSummary.textContent = `${videos.length} videos liked`;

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
                this.unlikeVideo(videoId, docId);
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
                        Liked: ${this.formatDate(video.likedAt)}
                        • Duration: ${video.duration || 'N/A'}
                        • Views: ${video.views ? this.formatNumber(video.views) : 'N/A'}
                    </p>
                    <p class="library-video-description">${video.description || fallbackDesc}</p>
                </div>
                <button class="remove-btn" title="Unlike Video">
                    <i class="fas fa-thumbs-down"></i>
                </button>
            </div>
        `;
    }

    togglePrivacy() {
        this.isPublic = !this.isPublic;
        this.privacyText.textContent = `Privacy: ${this.isPublic ? 'Public' : 'Private'}`;
        this.togglePrivacyBtn.innerHTML = this.isPublic 
            ? '<i class="fas fa-lock"></i> Make Private' 
            : '<i class="fas fa-globe"></i> Make Public';
        
        if (window.myStageApp && window.myStageApp.showToast) {
             window.myStageApp.showToast(`Playlist is now ${this.isPublic ? 'Public' : 'Private'}`, 'info');
        }
        
        // In a real app, you would update the privacy setting in a user profile document.
    }
    
    playAllVideos() {
        if (this.videos.length > 0) {
            // Redirect to the first video with a playlist query parameter
            const firstVideoId = this.videos[0].videoId;
            const videoIds = this.videos.map(v => v.videoId).join(',');
            
            // In a real app, you'd generate a playlist ID, but for this structure:
            window.location.href = `watch.html?id=${firstVideoId}&list=LL&videos=${videoIds}`;
        }
    }
    
    shufflePlay() {
        if (this.videos.length > 0) {
            const shuffledVideos = [...this.videos].sort(() => 0.5 - Math.random());
            const firstVideoId = shuffledVideos[0].videoId;
            const videoIds = shuffledVideos.map(v => v.videoId).join(',');
            
            window.location.href = `watch.html?id=${firstVideoId}&list=LL_shuffled&videos=${videoIds}`;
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
    window.likedVideosPage = new LikedVideosPage();
});