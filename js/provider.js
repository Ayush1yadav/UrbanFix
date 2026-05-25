// provider.js - Provider Features

const ProviderApp = {
    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Tab functionality is handled globally in main.js via event delegation

        // Add Service
        const addSrvForm = document.getElementById('add-service-form');
        if(addSrvForm) addSrvForm.addEventListener('submit', this.handleAddService.bind(this));
        
        // Update Rate
        const btnUpdateRate = document.getElementById('btn-update-rate');
        if(btnUpdateRate) btnUpdateRate.addEventListener('click', this.handleUpdateRate.bind(this));

        // Edit Profile Form Submit
        const editProfileForm = document.getElementById('edit-profile-form');
        if(editProfileForm) editProfileForm.addEventListener('submit', this.handleEditProfileSubmit.bind(this));
    },

    renderDashboard() {
        if (!Utils.isLoggedIn() || Utils.getCurrentUser().role !== 'provider') return window.app.navigate('home');
        
        const user = Utils.getCurrentUser();
        const profile = Store.getProviderByUserId(user.id);
        
        if (!profile) return; // Should not happen

        document.getElementById('p-dash-user-name').textContent = user.name;
        document.getElementById('stat-rating').textContent = profile.rating.toFixed(1);
        document.getElementById('stat-jobs').textContent = profile.completedJobs;
        
        const bookings = Store.getBookingsByProvider(profile.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        // Pending requests
        const pending = bookings.filter(b => b.status === 'pending');
        document.getElementById('stat-pending').textContent = pending.length;
        
        const requestsList = document.getElementById('provider-requests-list');
        const emptyRequests = document.getElementById('provider-no-requests');
        
        if (pending.length === 0) {
            requestsList.classList.add('hidden');
            emptyRequests.classList.remove('hidden');
            requestsList.innerHTML = '';
        } else {
            requestsList.classList.remove('hidden');
            emptyRequests.classList.add('hidden');
            requestsList.innerHTML = pending.map(b => {
                const bUser = Store.getUserById(b.userId);
                return Components.renderRequestCard(b, bUser, b.serviceName);
            }).join('');
        }

        // History
        const nonPending = bookings.filter(b => b.status !== 'pending');
        const historyTable = document.getElementById('provider-history-table');
        
        if (nonPending.length === 0) {
            historyTable.innerHTML = '<tr><td colspan="5" style="text-align:center;">No history available.</td></tr>';
        } else {
            historyTable.innerHTML = nonPending.map(b => {
                const bUser = Store.getUserById(b.userId);
                let actions = b.status === 'accepted' ? `<button class="btn btn-outline" style="padding:2px 8px; font-size:12px;" onclick="ProviderApp.updateStatus('${b.id}', 'completed')">Mark Complete</button>` : '';
                
                const locationLink = (b.location || '').startsWith('http') ? b.location : `https://maps.google.com/?q=${encodeURIComponent(b.location || '')}`;
                const contactHtml = b.mobile ? `<br><span class="text-sm text-muted">📞 <a href="tel:${b.mobile}">${b.mobile}</a> | 📍 <a href="${locationLink}" target="_blank">Map</a></span>` : '';
                const priceHtml = b.isBargain ? `<strong>${Utils.formatCurrency(b.price)}</strong><br><span class="badge" style="background:#f1c40f; color:#000; padding:2px; font-size:0.6rem;">Bargain</span>` : Utils.formatCurrency(b.price);
                let tasksHtml = '';
                if (b.tasks && b.tasks.length > 0) {
                    tasksHtml = `<div style="margin-top: 5px; font-size: 0.85em; background: #f8f9fa; padding: 5px; border-radius: 4px; max-width: 200px;"><strong>Tasks:</strong><br>` + 
                        b.tasks.map((t, idx) => `
                            <label style="display: block; margin-bottom: 2px;">
                                <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="ProviderApp.toggleTask('${b.id}', ${idx}, this.checked)">
                                ${t.description}
                            </label>
                        `).join('') + `</div>`;
                }
                
                return `
                    <tr>
                        <td><strong>${bUser.name}</strong>${contactHtml}</td>
                        <td>${b.serviceName}${tasksHtml}</td>
                        <td>${Utils.formatDate(b.date)}</td>
                        <td>${priceHtml}</td>
                        <td>
                            <span class="status-badge status-${b.status}">${b.status.toUpperCase()}</span>
                            ${actions.length ? '<br><div class="mt-1">' + actions + '</div>' : ''}
                        </td>
                    </tr>
                `;
            }).join('');
        }

        // Manage Services Tab
        const servicesList = document.getElementById('managed-services-list');
        if (profile.services.length === 0) {
            servicesList.innerHTML = '<li class="text-muted">No specific services added yet.</li>';
        } else {
            servicesList.innerHTML = profile.services.map((s, index) => `
                <li class="service-item-managed">
                    <span>${s}</span>
                    <button class="btn btn-danger" style="padding: 5px 10px;" onclick="ProviderApp.removeService(${index})"><i class="fa-solid fa-trash"></i></button>
                </li>
            `).join('');
        }
        
        document.getElementById('update-hourly-rate').value = profile.costPerHour;
        
        // Bind Edit Profile Button
        const btnEditProfile = document.getElementById('btn-edit-profile');
        if (btnEditProfile) {
            // Remove old listeners to prevent duplicate triggers if re-rendered
            const clonedBtn = btnEditProfile.cloneNode(true);
            btnEditProfile.parentNode.replaceChild(clonedBtn, btnEditProfile);
            clonedBtn.addEventListener('click', this.openEditProfileModal.bind(this));
        }
    },

    updateStatus(bookingId, status) {
        Store.updateBookingStatus(bookingId, status);
        let msg = status === 'accepted' ? 'Booking Accepted!' : (status === 'rejected' ? 'Booking Rejected.' : 'Job Marked as Completed!');
        Utils.showToast(msg);
        this.renderDashboard();
    },

    toggleTask(bookingId, taskIndex, isChecked) {
        Store.toggleBookingTask(bookingId, taskIndex, isChecked);
        Utils.showToast(isChecked ? 'Task marked as completed' : 'Task marked as incomplete');
    },

    handleAddService(e) {
        e.preventDefault();
        const input = document.getElementById('new-service-name');
        const serviceName = input.value.trim();
        if (!serviceName) return;

        const profile = Store.getProviderByUserId(Utils.getCurrentUser().id);
        if(!profile.services) profile.services = [];
        profile.services.push(serviceName);
        Store.updateProviderProfile(profile);
        
        input.value = '';
        Utils.showToast('Service added.');
        this.renderDashboard();
    },

    removeService(index) {
        const profile = Store.getProviderByUserId(Utils.getCurrentUser().id);
        profile.services.splice(index, 1);
        Store.updateProviderProfile(profile);
        Utils.showToast('Service removed.');
        this.renderDashboard();
    },

    handleUpdateRate() {
        const newRate = parseInt(document.getElementById('update-hourly-rate').value);
        if(isNaN(newRate) || newRate < 10) return Utils.showToast('Invalid rate', 'error');
        
        const profile = Store.getProviderByUserId(Utils.getCurrentUser().id);
        profile.costPerHour = newRate;
        Store.updateProviderProfile(profile);
        Utils.showToast('Hourly rate updated successfully.');
        this.renderDashboard();
    },

    openEditProfileModal() {
        const user = Utils.getCurrentUser();
        const profile = Store.getProviderByUserId(user.id);
        
        document.getElementById('edit-profile-name').value = user.name;
        document.getElementById('edit-profile-desc').value = profile.description || '';
        
        Utils.openModal('edit-profile-modal');
    },

    handleEditProfileSubmit(e) {
        e.preventDefault();
        
        const newName = document.getElementById('edit-profile-name').value.trim();
        const newDesc = document.getElementById('edit-profile-desc').value.trim();
        
        if (!newName || !newDesc) return;

        const user = Utils.getCurrentUser();
        const profile = Store.getProviderByUserId(user.id);
        
        // Update user data (Name)
        let users = Store.getUsers();
        const uIndex = users.findIndex(u => u.id === user.id);
        if (uIndex !== -1) {
            users[uIndex].name = newName;
            Store.save('users', users);
            
            // Update current user session
            Utils.loginUser(users[uIndex]);
        }

        // Update provider data (Description)
        profile.description = newDesc;
        Store.updateProviderProfile(profile);
        
        Utils.closeModal('edit-profile-modal');
        Utils.showToast('Profile updated successfully!');
        this.renderDashboard();
    }
};

window.ProviderApp = ProviderApp;
