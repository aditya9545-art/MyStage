// Firebase setup (Mandatory global variables check)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, deleteDoc, onSnapshot, collection, query, getDocs, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

class DownloadsPage {
    constructor() {
        this.db = null;
        this.auth = null;
        this.userId = null;
        this.isAuthReady = false;
        this.unsubscribe = null;
        this.videos = [];
        this.videoListContainer = document.getElementById('downloadsList');
        this.resultsSummary = document.getElementById('resultsSummary');
        this.storageInfo = document.getElementById('storageInfo');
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
                    this.loadDownloads();
                } else {
                    this.userId = crypto.randomUUID(); 
                    this.isAuthReady = true;
                    this.loadDownloads();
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
        document.getElementById('deleteAllBtn').addEventListener('click', () => this.deleteAllDownloads());
        document.getElementById('playAllDownloadsBtn').addEventListener('click', (e) => this.toggleOfflineMode(e.currentTarget));
    }
    
    // --- Firestore Operations ---
    getDownloadsCollectionRef() {
        // Path: /artifacts/{appId}/users/{userId}/downloads (Simulated storage location)
        return collection(this.db, 'artifacts', appId, 'users', this.userId, 'downloads');
    }

    async loadDownloads() {
        if (!this.db || !this.userId) return;
        
        this.loadingIndicator.style.display = 'block';
        
        if (this.unsubscribe) this.unsubscribe();
        
        const downloadsQuery = query(
            this.getDownloadsCollectionRef()
        );

        this.unsubscribe = onSnapshot(downloadsQuery, (snapshot) => {
            this.videos = [];
            let totalSize = 0;
            snapshot.forEach(doc => {
                const data = { id: doc.id, ...doc.data() };
                this.videos.push(data);
                totalSize += data.fileSizeMB || 0;
            });
            
            // Default sort: by date downloaded (most recent first)
            this.videos.sort((a, b) => (b.downloadedAt || 0) - (a.downloadedAt || 0));

            this.renderDownloads(this.videos, totalSize);
            this.loadingIndicator.style.display = 'none';
        }, (error) => {
            console.error("Error listening to Downloads:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to load downloads.", 'error');
            }
            this.loadingIndicator.style.display = 'none';
        });
    }

    async removeDownload(videoId, docId) {
        if (!confirm('Remove this video download?')) {
            return;
        }

        if (!this.db || !this.userId) return;

        try {
            await deleteDoc(doc(this.getDownloadsCollectionRef(), docId));
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Download removed successfully.", 'info');
            }
        } catch (error) {
            console.error("Error removing download:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to remove download.", 'error');
            }
        }
    }

    async deleteAllDownloads() {
        if (!confirm('Are you sure you want to delete all downloaded videos? This will free up storage space.')) {
            return;
        }

        if (!this.db || !this.userId) {
            this.showToast("Database not ready.", 'error');
            return;
        }

        try {
            const q = query(this.getDownloadsCollectionRef());
            const snapshot = await getDocs(q);
            const batch = writeBatch(this.db);
            
            snapshot.forEach(document => {
                batch.delete(doc(this.getDownloadsCollectionRef(), document.id));
            });
            
            await batch.commit();
            
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("All downloads cleared successfully!", 'success');
            }
        } catch (error) {
            console.error("Error clearing downloads:", error);
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Failed to clear downloads.", 'error');
            }
        }
    }

    async toggleOfflineMode(button) {
        const isOffline = button.classList.toggle('btn-primary');
        
        if (isOffline) {
            button.innerHTML = '<i class="fas fa-wifi-slash"></i> Offline Mode Active';
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Offline Mode activated. Only downloaded videos are available.", 'info');
            }
        } else {
            button.innerHTML = '<i class="fas fa-wifi"></i> Watch offline mode';
            if (window.myStageApp && window.myStageApp.showToast) {
                 window.myStageApp.showToast("Online Mode activated.", 'success');
            }
        }
        
        // In a real app, this would change the app's connectivity state.
    }

    // --- Rendering and Utility ---

    renderDownloads(videos, totalSize) {
        this.videoListContainer.innerHTML = '';
        this.resultsSummary.textContent = `${videos.length} videos downloaded`;
        this.storageInfo.textContent = `Storage Used: ${totalSize.toFixed(2)} MB`;

        if (videos.length === 0) {
            this.emptyState.classList.add('active');
            return;
        }

        this.emptyState.classList.remove('active');
        
        videos.forEach(video => {
            this.videoListContainer.innerHTML += this.createVideoCard(video);
        });
        
        this.videoListContainer.querySelectorAll('.remove-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const videoId = button.closest('.library-video-card').dataset.videoId;
                const docId = button.closest('.library-video-card').dataset.docId;
                this.removeDownload(videoId, docId);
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
                        Downloaded: ${this.formatDate(video.downloadedAt)}
                        • Size: ${video.fileSizeMB ? video.fileSizeMB.toFixed(2) + ' MB' : 'N/A'}
                    </p>
                    <p class="library-video-description">${video.description || fallbackDesc}</p>
                </div>
                <button class="remove-btn" title="Delete Download">
                    <i class="fas fa-trash-alt"></i>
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
    window.downloadsPage = new DownloadsPage();
});