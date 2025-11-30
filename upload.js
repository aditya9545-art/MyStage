class UploadPage {
    constructor() {
        this.currentStep = 1;
        this.videoFile = null;
        this.thumbnailFile = null;
        this.uploadData = {
            title: '',
            description: '',
            visibility: 'public',
            tags: [],
            category: '',
            allowComments: true,
            allowRatings: true,
            ageRestricted: false,
            publishOption: 'now',
            scheduleDate: '',
            scheduleTime: ''
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupFileUpload();
        this.setupFormValidation();
        this.showStep(1);
    }

    setupEventListeners() {
        // Step navigation
        document.getElementById('nextStep1').addEventListener('click', () => this.nextStep());
        document.getElementById('nextStep2').addEventListener('click', () => this.nextStep());
        document.getElementById('backStep2').addEventListener('click', () => this.previousStep());
        document.getElementById('backStep3').addEventListener('click', () => this.previousStep());
        document.getElementById('publishBtn').addEventListener('click', () => this.publishVideo());

        // File selection
        document.getElementById('selectFileBtn').addEventListener('click', () => {
            document.getElementById('videoFile').click();
        });

        // Thumbnail selection
        document.getElementById('selectThumbnailBtn').addEventListener('click', () => {
            document.getElementById('videoThumbnail').click();
        });

        // Form inputs
        this.setupFormInputs();

        // Publishing options
        this.setupPublishingOptions();

        // Final checks
        this.setupFinalChecks();
    }

    setupFileUpload() {
        const videoFileInput = document.getElementById('videoFile');
        const uploadArea = document.getElementById('uploadArea');

        // Click to select file
        videoFileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelect(e.target.files[0]);
            }
        });

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            if (e.dataTransfer.files.length > 0) {
                this.handleFileSelect(e.dataTransfer.files[0]);
            }
        });

        // Thumbnail upload
        const thumbnailInput = document.getElementById('videoThumbnail');
        thumbnailInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleThumbnailSelect(e.target.files[0]);
            }
        });
    }

    setupFormInputs() {
        // Title character count
        const titleInput = document.getElementById('videoTitle');
        const titleCount = document.getElementById('titleCount');
        
        titleInput.addEventListener('input', (e) => {
            const count = e.target.value.length;
            titleCount.textContent = count;
            
            if (count > 0) {
                this.uploadData.title = e.target.value;
                this.updatePreview();
            }
            
            this.validateStep2();
        });

        // Description character count
        const descInput = document.getElementById('videoDescription');
        const descCount = document.getElementById('descCount');
        
        descInput.addEventListener('input', (e) => {
            const count = e.target.value.length;
            descCount.textContent = count;
            this.uploadData.description = e.target.value;
            this.updatePreview();
        });

        // Visibility options
        const visibilityRadios = document.querySelectorAll('input[name="visibility"]');
        visibilityRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.uploadData.visibility = e.target.value;
                this.updatePreview();
            });
        });

        // Tags input
        const tagsInput = document.getElementById('videoTags');
        tagsInput.addEventListener('input', (e) => {
            this.uploadData.tags = e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag);
        });

        // Category select
        const categorySelect = document.getElementById('videoCategory');
        categorySelect.addEventListener('change', (e) => {
            this.uploadData.category = e.target.value;
        });

        // Checkboxes
        document.getElementById('allowComments').addEventListener('change', (e) => {
            this.uploadData.allowComments = e.target.checked;
        });

        document.getElementById('allowRatings').addEventListener('change', (e) => {
            this.uploadData.allowRatings = e.target.checked;
        });

        document.getElementById('ageRestricted').addEventListener('change', (e) => {
            this.uploadData.ageRestricted = e.target.checked;
        });
    }

    setupPublishingOptions() {
        const publishRadios = document.querySelectorAll('input[name="publishOption"]');
        const scheduleOptions = document.getElementById('scheduleOptions');

        publishRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.uploadData.publishOption = e.target.value;
                
                if (e.target.value === 'schedule') {
                    scheduleOptions.style.display = 'block';
                } else {
                    scheduleOptions.style.display = 'none';
                }
            });
        });

        // Schedule inputs
        document.getElementById('scheduleDate').addEventListener('change', (e) => {
            this.uploadData.scheduleDate = e.target.value;
        });

        document.getElementById('scheduleTime').addEventListener('change', (e) => {
            this.uploadData.scheduleTime = e.target.value;
        });
    }

    setupFinalChecks() {
        const checkboxes = [
            'checkCopyright',
            'checkCommunity',
            'checkMonetization'
        ];

        checkboxes.forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                this.validatePublishButton();
            });
        });
    }

    setupFormValidation() {
        // Additional validation can be added here
    }

    handleFileSelect(file) {
        if (!this.isValidVideoFile(file)) {
            this.showError('Please select a valid video file (MP4, MOV, AVI, or WebM)');
            return;
        }

        if (file.size > 4 * 1024 * 1024 * 1024) { // 4GB
            this.showError('File size must be less than 4GB');
            return;
        }

        this.videoFile = file;
        this.showFileInfo(file);
        this.startUploadSimulation(file);
    }

    handleThumbnailSelect(file) {
        if (!file.type.startsWith('image/')) {
            this.showError('Please select a valid image file');
            return;
        }

        this.thumbnailFile = file;
        this.showThumbnailPreview(file);
    }

    isValidVideoFile(file) {
        const validTypes = [
            'video/mp4',
            'video/quicktime',
            'video/x-msvideo',
            'video/webm',
            'video/x-matroska'
        ];
        return validTypes.includes(file.type);
    }

    showFileInfo(file) {
        const uploadArea = document.getElementById('uploadArea');
        const uploadProgress = document.getElementById('uploadProgress');
        const nextButton = document.getElementById('nextStep1');

        uploadArea.style.display = 'none';
        uploadProgress.style.display = 'block';
        nextButton.disabled = false;

        // Update file info
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileSize').textContent = this.formatFileSize(file.size);
    }

    showThumbnailPreview(file) {
        const thumbnailPreview = document.getElementById('thumbnailPreview');
        const reader = new FileReader();

        reader.onload = (e) => {
            thumbnailPreview.innerHTML = `<img src="${e.target.result}" alt="Thumbnail">`;
            
            // Also update the preview in step 3
            const previewThumbnail = document.getElementById('previewThumbnail');
            previewThumbnail.innerHTML = `<img src="${e.target.result}" alt="Thumbnail">`;
        };

        reader.readAsDataURL(file);
    }

    startUploadSimulation(file) {
        const progressFill = document.getElementById('progressFill');
        const progressPercent = document.getElementById('progressPercent');
        const timeRemaining = document.getElementById('timeRemaining');

        let progress = 0;
        const totalTime = 5000; // 5 seconds simulation
        const interval = 50;
        const increment = (interval / totalTime) * 100;

        const uploadInterval = setInterval(() => {
            progress += increment;
            if (progress >= 100) {
                progress = 100;
                clearInterval(uploadInterval);
                
                // Get video duration for preview
                this.getVideoDuration(file).then(duration => {
                    document.getElementById('previewDuration').textContent = this.formatDuration(duration);
                });
            }

            progressFill.style.width = progress + '%';
            progressPercent.textContent = Math.round(progress) + '%';
            
            const remainingTime = ((100 - progress) / increment) * (interval / 1000);
            timeRemaining.textContent = `${Math.ceil(remainingTime)} seconds`;
        }, interval);
    }

    async getVideoDuration(file) {
        return new Promise((resolve) => {
            // Simulate getting video duration
            setTimeout(() => {
                // In a real app, this would use the Web Audio API or similar
                resolve(60 * 5 + 30); // 5 minutes 30 seconds for demo
            }, 1000);
        });
    }

    formatDuration(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    formatFileSize(bytes) {
        if (bytes >= 1073741824) {
            return (bytes / 1073741824).toFixed(2) + ' GB';
        } else if (bytes >= 1048576) {
            return (bytes / 1048576).toFixed(2) + ' MB';
        } else if (bytes >= 1024) {
            return (bytes / 1024).toFixed(2) + ' KB';
        } else {
            return bytes + ' bytes';
        }
    }

    nextStep() {
        if (this.currentStep < 4) {
            this.currentStep++;
            this.showStep(this.currentStep);
        }
    }

    previousStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.showStep(this.currentStep);
        }
    }

    showStep(stepNumber) {
        // Hide all steps
        document.querySelectorAll('.upload-step').forEach(step => {
            step.classList.remove('active');
        });

        // Show current step
        document.getElementById(`step${stepNumber}`).classList.add('active');

        // Update step-specific validations
        if (stepNumber === 2) {
            this.validateStep2();
        } else if (stepNumber === 3) {
            this.validatePublishButton();
            this.updatePreview();
        }
    }

    validateStep2() {
        const nextButton = document.getElementById('nextStep2');
        const title = document.getElementById('videoTitle').value.trim();
        
        nextButton.disabled = !title;
    }

    validatePublishButton() {
        const publishButton = document.getElementById('publishBtn');
        const checks = [
            'checkCopyright',
            'checkCommunity',
            'checkMonetization'
        ];

        const allChecked = checks.every(id => 
            document.getElementById(id).checked
        );

        publishButton.disabled = !allChecked;
    }

    updatePreview() {
        // Update title preview
        const previewTitle = document.getElementById('previewTitle');
        previewTitle.textContent = this.uploadData.title || 'Video Title';

        // Update description preview
        const previewDescription = document.getElementById('previewDescription');
        previewDescription.textContent = this.uploadData.description || 'Video description will appear here';

        // Update visibility preview
        const previewVisibility = document.getElementById('previewVisibility');
        previewVisibility.textContent = this.uploadData.visibility.charAt(0).toUpperCase() + 
                                      this.uploadData.visibility.slice(1);
    }

    async publishVideo() {
        const publishButton = document.getElementById('publishBtn');
        const originalText = publishButton.innerHTML;

        // Show loading state
        publishButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Publishing...';
        publishButton.disabled = true;

        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Show success step
            this.currentStep = 4;
            this.showStep(4);
            
            this.showToast('Video published successfully!', 'success');
        } catch (error) {
            this.showError('Failed to publish video. Please try again.');
            publishButton.innerHTML = originalText;
            publishButton.disabled = false;
        }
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
}

// Initialize upload page
document.addEventListener('DOMContentLoaded', () => {
    window.uploadPage = new UploadPage();
});