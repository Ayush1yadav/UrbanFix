// utils.js - Helper functions

const Utils = {
    // Show Toast Notification
    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-circle-xmark';
        if (type === 'warning') icon = 'fa-triangle-exclamation';
        
        toast.innerHTML = `<div style="display:flex; align-items:center; gap:10px;"><i class="fa-solid ${icon}"></i> <span>${message}</span></div>`;
        
        container.appendChild(toast);
        
        // Remove after 3s
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // Modal Control
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.add('active');
    },

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.remove('active');
    },

    closeAllModals() {
        document.querySelectorAll('.modal.overlay').forEach(m => m.classList.remove('active'));
    },

    // Session Management (Current Logged In User)
    loginUser(user) {
        sessionStorage.setItem('urbanfix_currentUser', JSON.stringify(user));
        this.updateNavUI();
    },

    logoutUser() {
        sessionStorage.removeItem('urbanfix_currentUser');
        this.updateNavUI();
        window.app.navigate('home');
        this.showToast('Logged out successfully');
    },

    getCurrentUser() {
        return JSON.parse(sessionStorage.getItem('urbanfix_currentUser'));
    },

    isLoggedIn() {
        return !!this.getCurrentUser();
    },

    // UI Updates
    updateNavUI() {
        const user = this.getCurrentUser();
        const navLinks = document.getElementById('nav-links');
        
        let html = `
            <li><a href="#" class="nav-btn" data-target="home">Home</a></li>
        `;
        
        if (!user || user.role !== 'provider') {
            html += `<li><a href="#" class="nav-btn" data-target="services">Find Services</a></li>`;
        }

        if (user) {
            const dashboardTarget = user.role === 'provider' ? 'provider-dashboard' : 'user-dashboard';
            html += `
                <li><a href="#" class="nav-btn" data-target="${dashboardTarget}">Dashboard</a></li>
                <li><button class="btn btn-outline" onclick="Utils.logoutUser()">Log Out</button></li>
            `;
        } else {
            html += `
                <li><button class="btn btn-outline login-btn" onclick="Utils.openModal('auth-modal'); document.querySelector('.auth-tab[data-tab=\\'login\\']').click();">Log In</button></li>
                <li><button class="btn btn-primary register-btn" onclick="Utils.openModal('auth-modal'); document.querySelector('.auth-tab[data-tab=\\'register\\']').click();">Sign Up</button></li>
            `;
        }
        
        navLinks.innerHTML = html;
        this.attachNavListeners();
    },

    attachNavListeners() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const target = btn.getAttribute('data-target');
                window.app.navigate(target);
                
                // Close mobile menu
                document.getElementById('nav-links').classList.remove('active');
            });
        });
    },

    // Format Date & Time
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    },
    
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
    },
    
    getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }
};

window.Utils = Utils;
