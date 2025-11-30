// Firebase setup (Mandatory global variables check)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

class HistoryPage {
    constructor() {
        this.db = null;
        this.auth = null;
        this.userId = null;
        this.isAuthReady = false;
        this.unsubscribe = null;
        this.videoListContainer = document.getElementById('historyList');
        this.resultsSummary = document.getElementById('resultsSummary');
        this.emptyState = document.getElementById('emptyState');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        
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

            // Authentication check and sign-in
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
                    this.loadHistory();
                } else {
                    this.userId = crypto.randomUUID(); // Fallback for unauthenticated mock
                    this.isAuthReady = true;
                    this.loadHistory(); // Load mock data or prompt login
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
        document.getElementById('clearHistoryBtn').addEventListener('click', () => this.clearHistory());
        document.getElementById('pauseHistoryBtn').addEventListener('click', (e) => this.togglePauseHistory(e.currentTarget));
    }
    
    // --- Firestore Operations ---
    getHistoryCollectionRef() {
        // Path: /artifacts/{appId}/users/{userId}/history
        return collection(this.db, 'artifacts', appId, 'users', this.userId, 'history');
    }

    async loadHistory() {
        if (!this.db || !this.userId) return;
        
        this.loadingIndicator.style.display = 'block';
        
        // Listen for real-time changes
        if (this.unsubscribe) this.unsubscribe();
        
        // Note: Using a regular query here instead of 'orderBy' to avoid index issues, 
        // and we will sort the data in memory by 'watchedAt' timestamp.
        const historyQuery = query(
            this.getHistoryCollectionRef()
        );

        this.unsubscribe = onSnapshot(historyQuery, (snapshot) => {
            const history = [];
            snapshot.forEach(doc => {
                history.push({ id: doc.id, ...doc.data() });
            });
            
            // Sort by watchedAt timestamp (most recent first)
            history.sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0));

            this.renderHistory(history);
            this.loadingIndicator.style.display = 'none';
        }, (error) => {
            console.error("Error listening to history:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to load history.", 'error');
            }
            this.loadingIndicator.style.display = 'none';
        });
    }

    async clearHistory() {
        if (!confirm('Are you sure you want to clear your entire watch history? This cannot be undone.')) {
            return;
        }

        if (!this.db || !this.userId) {
            this.showToast("Database not ready.", 'error');
            return;
        }

        try {
            const q = query(this.getHistoryCollectionRef());
            const snapshot = await getDocs(q);
            
            snapshot.forEach(async (document) => {
                await deleteDoc(doc(this.getHistoryCollectionRef(), document.id));
            });
            
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Watch history cleared successfully!", 'success');
            }
        } catch (error) {
            console.error("Error clearing history:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to clear history.", 'error');
            }
        }
    }

    async togglePauseHistory(button) {
        // This is a front-end simulation for history pause
        const isPaused = button.classList.toggle('btn-primary');
        
        if (isPaused) {
            button.innerHTML = '<i class="fas fa-play-circle"></i> Resume watch history';
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Watch history is now paused.", 'info');
            }
        } else {
            button.innerHTML = '<i class="fas fa-pause-circle"></i> Pause watch history';
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Watch history is now recording.", 'success');
            }
        }
        
        // In a real app, you would save this preference to Firestore/User Profile.
    }
    
    async removeFromHistory(videoId, docId) {
        if (!confirm('Remove this video from history?')) {
            return;
        }

        if (!this.db || !this.userId) return;

        try {
            await deleteDoc(doc(this.getHistoryCollectionRef(), docId));
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Video removed from history.", 'info');
            }
        } catch (error) {
            console.error("Error removing video from history:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to remove video.", 'error');
            }
        }
    }

    // --- Rendering Logic ---

    renderHistory(videos) {
        this.videoListContainer.innerHTML = '';
        this.resultsSummary.textContent = `${videos.length} videos watched`;

        if (videos.length === 0) {
            this.emptyState.classList.add('active');
            return;
        }

        this.emptyState.classList.remove('active');
        
        videos.forEach(video => {
            this.videoListContainer.innerHTML += this.createVideoCard(video);
        });
        
        // Attach event listeners for remove buttons dynamically
        this.videoListContainer.querySelectorAll('.remove-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const videoId = button.closest('.library-video-card').dataset.videoId;
                const docId = button.closest('.library-video-card').dataset.docId;
                this.removeFromHistory(videoId, docId);
            });
        });
    }

    createVideoCard(video) {
        const fallbackTitle = "Video Title Not Found";
        const fallbackChannel = "Unknown Channel";
        const fallbackDesc = "No description available.";
        
        return `
            <div class="library-video-card" data-video-id="${video.id}" data-doc-id="${video.id}" onclick="window.location.href='watch.html?id=${video.id}'">
                <div class="library-video-thumbnail">
                    <img src="${video.thumbnail || 'https://placehold.co/240x135/1a1a1a/ffffff?text=Video'}" alt="${video.title || fallbackTitle}" 
                         onerror="this.src='https://placehold.co/240x135/1a1a1a/ffffff?text=Video'">
                </div>
                <div class="library-video-details">
                    <h3 class="library-video-title">${video.title || fallbackTitle}</h3>
                    <p class="library-video-channel">${video.channelName || fallbackChannel}</p>
                    <p class="library-video-meta">
                        Watched: ${this.formatDate(video.watchedAt)}
                        • Duration: ${video.duration || 'N/A'}
                    </p>
                    <p class="library-video-description">${video.description || fallbackDesc}</p>
                </div>
                <button class="remove-btn" title="Remove from History">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    }

    // Utility functions (copied/adapted from index.js/home.js)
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
    window.historyPage = new HistoryPage();
});