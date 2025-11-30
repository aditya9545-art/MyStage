class Auth {
    constructor() {
        this.isSignIn = true;
        this.init();
    }

    init() {
        this.form = document.getElementById('authForm');
        this.formTitle = document.getElementById('formTitle');
        this.nameGroup = document.getElementById('nameGroup');
        this.submitText = document.getElementById('submitText');
        this.toggleText = document.getElementById('toggleText');
        this.toggleFormLink = document.getElementById('toggleFormLink');
        this.forgotPasswordLink = document.getElementById('forgotPasswordLink');
        this.emailInput = document.getElementById('email');
        this.passwordInput = document.getElementById('password');
        this.displayNameInput = document.getElementById('displayName');
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        this.toggleFormLink.addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleForm();
        });

        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });

        document.getElementById('googleSignInBtn').addEventListener('click', () => {
            this.mockOAuth('Google');
        });
    }

    toggleForm() {
        this.isSignIn = !this.isSignIn;
        
        if (this.isSignIn) {
            this.formTitle.textContent = 'Sign In';
            this.submitText.textContent = 'Sign In';
            this.toggleText.textContent = 'New to MyStage?';
            this.toggleFormLink.textContent = 'Sign Up';
            this.nameGroup.style.display = 'none';
            this.forgotPasswordLink.style.display = 'block';
        } else {
            this.formTitle.textContent = 'Create Account';
            this.submitText.textContent = 'Sign Up';
            this.toggleText.textContent = 'Already have an account?';
            this.toggleFormLink.textContent = 'Sign In';
            this.nameGroup.style.display = 'block';
            this.forgotPasswordLink.style.display = 'none';
        }
    }

    async handleSubmit() {
        const email = this.emailInput.value.trim();
        const password = this.passwordInput.value.trim();
        const displayName = this.isSignIn ? '' : this.displayNameInput.value.trim();
        
        if (!email || !password || (!this.isSignIn && !displayName)) {
            this.showToast('Please fill in all required fields.', 'error');
            return;
        }

        const submitBtn = document.getElementById('submitBtn');
        const originalText = this.submitText.textContent;
        this.setLoading(submitBtn, 'Processing...');

        try {
            await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay

            if (this.isSignIn) {
                // Mock Supabase signInWithPassword
                this.mockLogin(email, password);
                this.showToast('Sign In successful!', 'success');
                this.redirectToHome();
            } else {
                // Mock Supabase signUp
                this.mockSignup(email, password, displayName);
                this.showToast(`Account created for ${displayName}! Check email for verification.`, 'info');
                this.toggleForm(); // Switch to login after signup
            }

        } catch (error) {
            this.showToast('Authentication Failed. Check credentials.', 'error');
            console.error('Auth Error:', error);
        } finally {
            this.setLoading(submitBtn, originalText, false);
        }
    }

    mockLogin(email, password) {
        // In real app: call Supabase signInWithPassword
        // For demo: store a mock user object
        localStorage.setItem('mystage_user', JSON.stringify({
            id: 'user-123',
            email: email,
            displayName: 'Demo User',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=face',
            isLoggedIn: true
        }));
    }

    mockSignup(email, password, displayName) {
        // In real app: call Supabase signUp
        console.log(`Mock Signup: ${displayName} - ${email}`);
    }

    mockOAuth(provider) {
        this.showToast(`Redirecting to ${provider} for sign in...`, 'info');
        // In real app: call Supabase signInWithOAuth
        setTimeout(() => {
            // After successful OAuth, redirect and mock login
            this.mockLogin('oauth@user.com', '***');
            this.redirectToHome();
        }, 2000);
    }

    redirectToHome() {
        // Redirect to the main feed after successful login
        setTimeout(() => {
            window.location.href = 'home.html';
        }, 500);
    }

    setLoading(btn, text, isLoading = true) {
        btn.disabled = isLoading;
        if (isLoading) {
            this.submitText.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
        } else {
            this.submitText.innerHTML = text;
        }
    }

    showToast(message, type = 'info') {
        // Use the global showToast function from index.js if available
        if (window.myStageApp && window.myStageApp.showToast) {
            window.myStageApp.showToast(message, type);
        } else {
            // Fallback for standalone login page testing
            console.log(`[Toast ${type.toUpperCase()}]: ${message}`);
            alert(message);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in (Optional)
    if (localStorage.getItem('mystage_user')) {
        // window.location.href = 'home.html';
    }
    
    window.auth = new Auth();
});