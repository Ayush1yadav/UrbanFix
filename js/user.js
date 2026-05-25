// user.js - User Features

const UserApp = {
    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Search & Filter
        const searchInput = document.getElementById('filter-search');
        const catSelect = document.getElementById('filter-category');
        const sortSelect = document.getElementById('filter-sort');

        if(searchInput) searchInput.addEventListener('input', () => this.renderServicesView());
        if(catSelect) catSelect.addEventListener('change', () => this.renderServicesView());
        if(sortSelect) sortSelect.addEventListener('change', () => this.renderServicesView());

        // Booking Modal Events
        document.getElementById('booking-form').addEventListener('submit', this.handleBookingSubmit.bind(this));
        
        const numTasksSelect = document.getElementById('book-num-tasks');
        if (numTasksSelect) {
            numTasksSelect.addEventListener('change', this.handleNumTasksChange.bind(this));
        }
        
        ['book-hours', 'book-offer-price', 'book-num-tasks'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', this.updateBookingPrice.bind(this));
        });

        // Review logic
        document.querySelectorAll('.star-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const rating = parseInt(e.target.dataset.rating);
                document.getElementById('review-rating').value = rating;
                document.querySelectorAll('.star-btn').forEach(b => {
                    b.classList.remove('active');
                    if (parseInt(b.dataset.rating) <= rating) b.classList.add('active');
                });
            });
            btn.addEventListener('mouseenter', (e) => {
                const rating = parseInt(e.target.dataset.rating);
                document.querySelectorAll('.star-btn').forEach(b => {
                    if (parseInt(b.dataset.rating) <= rating) b.classList.add('hovered');
                });
            });
            btn.addEventListener('mouseleave', () => {
                document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('hovered'));
            });
        });
        
        document.getElementById('review-form').addEventListener('submit', this.handleReviewSubmit.bind(this));
    },

    // Rendering Services List
    renderServicesView(initialQuery = '') {
        const container = document.getElementById('services-provider-list');
        const emptyState = document.getElementById('services-empty');
        if (!container) return;

        let providers = Store.getAllProvidersDetailed();
        
        const searchQuery = (document.getElementById('filter-search')?.value || initialQuery).toLowerCase();
        const category = document.getElementById('filter-category')?.value || 'all';
        const sortType = document.getElementById('filter-sort')?.value || 'rating_desc';

        // Filter
        if (searchQuery) {
            providers = providers.filter(p => p.name.toLowerCase().includes(searchQuery) || p.services.some(s => s.toLowerCase().includes(searchQuery)));
        }
        if (category !== 'all') {
            providers = providers.filter(p => p.category === category);
        }

        // Sort Data - LOGICAL RANKING ALGORITHM
        providers.sort((a, b) => {
            switch (sortType) {
                case 'rating_desc': 
                    // Algorithm factor: Rating (70% weight) + Completed Jobs (30% weight)
                    const scoreA = (a.rating * 0.7) + (Math.min(a.completedJobs, 100) * 0.05); // Cap jobs for scaling
                    const scoreB = (b.rating * 0.7) + (Math.min(b.completedJobs, 100) * 0.05);
                    return scoreB - scoreA;
                case 'price_asc': return a.costPerHour - b.costPerHour;
                case 'price_desc': return b.costPerHour - a.costPerHour;
                case 'jobs_desc': return b.completedJobs - a.completedJobs;
                default: return 0;
            }
        });

        if (providers.length === 0) {
            container.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            container.innerHTML = providers.map(p => Components.renderProviderCard(p)).join('');
        }
    },

    // Dashboard View Render
    renderDashboard() {
        if (!Utils.isLoggedIn()) return window.app.navigate('home');
        const user = Utils.getCurrentUser();
        document.getElementById('dash-user-name').textContent = user.name;
        
        const tbody = document.getElementById('user-bookings-table');
        const emptyState = document.getElementById('user-no-bookings');
        
        const bookings = Store.getBookingsByUser(user.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        let pendingReviewBooking = null;
        
        if (bookings.length === 0) {
            tbody.parentElement.classList.add('hidden');
            emptyState.classList.remove('hidden');
        } else {
            tbody.parentElement.classList.remove('hidden');
            emptyState.classList.add('hidden');
            
            tbody.innerHTML = bookings.map(b => {
                const provider = Store.getProviderById(b.providerId);
                const pUser = Store.getUserById(provider.userId);
                
                // Has this specific job been reviewed yet?
                const isReviewed = !!Store.get('reviews').find(r => r.bookingId === b.id) || 
                                   !!Store.get('reviews').find(r => r.providerId === provider.id && r.userId === user.id && !r.bookingId); // Fallback for mock data

                let actionBtn = '-';
                if (b.status === 'completed') {
                    if (!isReviewed) {
                        actionBtn = `<button class="btn btn-primary" style="padding: 5px 10px; font-size: 0.8rem;" onclick="UserApp.openReviewModal('${b.id}', '${provider.id}')">Rate</button>`;
                    } else {
                        actionBtn = `<button class="btn btn-outline" style="padding: 4px 8px; font-size: 0.75rem; border-color: var(--danger); color: var(--danger);" onclick="UserApp.deleteReview('${b.id}')"><i class="fa-solid fa-trash"></i> Delete Review</button>`;
                    }
                }
                
                if (b.status === 'completed' && !isReviewed && !pendingReviewBooking) {
                    pendingReviewBooking = { id: b.id, providerId: provider.id, providerName: pUser.name };
                }
                    
                let tasksHtml = '';
                if (b.tasks && b.tasks.length > 0) {
                    tasksHtml = `<div style="margin-top: 5px; font-size: 0.85em; background: #f8f9fa; padding: 5px; border-radius: 4px; max-width: 200px;"><strong>Tasks:</strong><br>` + 
                        b.tasks.map((t, idx) => `
                            <label style="display: block; margin-bottom: 2px;">
                                <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="UserApp.toggleTask('${b.id}', ${idx}, this.checked)">
                                ${t.description}
                            </label>
                        `).join('') + `</div>`;
                }

                return `
                    <tr>
                        <td><strong>${pUser.name}</strong><br><span class="text-sm text-muted">${provider.category}</span></td>
                        <td>${b.serviceName}${tasksHtml}</td>
                        <td>${Utils.formatDate(b.date)}<br><span class="text-sm">${b.time}</span></td>
                        <td>${Utils.formatCurrency(b.price)}</td>
                        <td><span class="status-badge status-${b.status}">${b.status.toUpperCase()}</span></td>
                        <td>${actionBtn}</td>
                    </tr>
                `;
            }).join('');
        }
        
        // Auto Pop-up logic for Unreviewed Completed Jobs
        if (pendingReviewBooking) {
            setTimeout(() => {
                this.openReviewModal(pendingReviewBooking.id, pendingReviewBooking.providerId);
                Utils.showToast(`Please review your recent service with ${pendingReviewBooking.providerName}!`);
            }, 400); // Small delay to let rendering finish
        }
    },

    toggleTask(bookingId, taskIndex, isChecked) {
        Store.toggleBookingTask(bookingId, taskIndex, isChecked);
        Utils.showToast(isChecked ? 'Task marked as completed' : 'Task marked as incomplete');
        // Do not re-render dashboard so checkboxes don't lose focus unpleasantly, or we can just render.
        // this.renderDashboard();
    },

    // Booking Flow
    openBookingModal(providerId) {
        if (!Utils.isLoggedIn()) {
            Utils.showToast('Please login to book a service', 'warning');
            Utils.openModal('auth-modal');
            return;
        }

        const provider = Store.getAllProvidersDetailed().find(p => p.id === providerId);
        if (!provider) return;

        document.getElementById('book-provider-id').value = providerId;
        
        const infoDiv = document.getElementById('booking-provider-info');
        infoDiv.innerHTML = `
            <div class="avatar" style="width:50px; height:50px; background: #fff; padding: 4px; border: 1px solid var(--border-color);"><img src="assets/logo.png" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" alt="Provider"></div>
            <div>
                <h3 style="margin:0;">${provider.name}</h3>
                <span class="text-sm text-muted">${Utils.formatCurrency(provider.costPerHour)}/hr</span>
            </div>
        `;
        
        const serviceSelect = document.getElementById('book-service');
        if (provider.services.length > 0) {
            serviceSelect.innerHTML = provider.services.map(s => `<option value="${s}">${s}</option>`).join('');
        } else {
            serviceSelect.innerHTML = `<option value="General Service">General Service</option>`;
        }
        
        this.updateBookingPrice();
        
        // Block past dates
        const dateInput = document.getElementById('book-date');
        dateInput.min = new Date().toISOString().split('T')[0];

        Utils.openModal('booking-modal');
    },

    handleNumTasksChange(e) {
        const numTasks = parseInt(e.target.value) || 1;
        const container = document.getElementById('dynamic-tasks-container');
        if (!container) return;
        
        let html = '';
        for (let i = 1; i <= numTasks; i++) {
            html += `
                <div class="input-group mb-0" style="${i > 1 ? 'margin-top: 12px;' : ''}">
                    <label style="font-size: 0.9em; color: #555;">Task ${i} Description</label>
                    <input type="text" class="task-desc-input" placeholder="Enter task details..." required style="background: #f8f9fa;">
                </div>
            `;
        }
        container.innerHTML = html;
        this.updateBookingPrice();
    },

    updateBookingPrice() {
        const providerId = document.getElementById('book-provider-id').value;
        const hours = parseInt(document.getElementById('book-hours').value) || 1;
        const numTasks = parseInt(document.getElementById('book-num-tasks')?.value) || 1;
        const offerPriceInput = document.getElementById('book-offer-price')?.value.trim();
        const provider = Store.getProviderById(providerId);
        
        if (provider) {
            let basePrice = parseInt(provider.costPerHour) * hours;
            
            if (offerPriceInput && !isNaN(parseInt(offerPriceInput))) {
                basePrice = parseInt(offerPriceInput);
            }
            
            const platformFee = Math.round(basePrice * 0.05);
            const total = basePrice + platformFee;
            const perTask = Math.round(total / numTasks);
            
            document.getElementById('breakdown-service-cost').textContent = Utils.formatCurrency(basePrice);
            document.getElementById('breakdown-platform-fee').textContent = Utils.formatCurrency(platformFee);
            document.getElementById('breakdown-task-count').textContent = `(${numTasks} task${numTasks>1?'s':''})`;
            document.getElementById('breakdown-per-task').textContent = Utils.formatCurrency(perTask);
            document.getElementById('book-total-price').textContent = Utils.formatCurrency(total);
        }
    },

    handleBookingSubmit(e) {
        e.preventDefault();
        const user = Utils.getCurrentUser();
        const providerId = document.getElementById('book-provider-id').value;
        const serviceName = document.getElementById('book-service').value;
        const date = document.getElementById('book-date').value;
        const time = document.getElementById('book-time').value;
        const hours = parseInt(document.getElementById('book-hours').value);
        const mobile = document.getElementById('book-mobile').value.trim();
        const location = document.getElementById('book-location').value.trim();
        const offerPriceInput = document.getElementById('book-offer-price').value.trim();
        const paymentMethod = document.getElementById('book-payment-method').value;
        
        const taskInputs = document.querySelectorAll('.task-desc-input');
        const tasks = Array.from(taskInputs).map(input => ({
            description: input.value.trim(),
            completed: false
        })).filter(t => t.description !== '');

        const provider = Store.getProviderById(providerId);
        
        // Handle Bargain Option
        let price = provider.costPerHour * hours;
        let isBargain = false;
        if (offerPriceInput && !isNaN(parseInt(offerPriceInput))) {
            price = parseInt(offerPriceInput);
            isBargain = true;
        }
        
        const platformFee = Math.round(price * 0.05);
        const finalPrice = price + platformFee;

        // Smart Conflict Prevention Mock
        const existingBookings = Store.getBookingsByProvider(providerId).filter(b => b.date === date && b.status !== 'rejected');
        const conflict = existingBookings.some(b => {
             const existStart = parseInt(b.time.split(':')[0]);
             const reqStart = parseInt(time.split(':')[0]);
             return (reqStart >= existStart && reqStart < existStart + b.hours) || 
                    (existStart >= reqStart && existStart < reqStart + hours);
        });

        if (conflict) {
            document.getElementById('booking-error').textContent = 'Provider is completely booked during this time slot. Please choose another time.';
            document.getElementById('booking-error').classList.add('active');
            return;
        }

        Store.addBooking({
            userId: user.id,
            providerId,
            serviceName,
            date,
            time,
            hours,
            price: finalPrice, // Total price including platform fee
            basePrice: price,
            platformFee,
            isBargain,
            mobile,
            location,
            paymentMethod,
            tasks
        });

        Utils.closeModal('booking-modal');
        Utils.showToast('Booking request sent and payment received successfully!');
        window.app.navigate('user-dashboard');
    },

    // Review Flow
    openReviewModal(bookingId, providerId) {
        document.getElementById('review-booking-id').value = bookingId;
        document.getElementById('review-provider-id').value = providerId;
        
        // Reset stars
        document.getElementById('review-rating').value = 0;
        document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('review-text').value = '';
        
        Utils.openModal('review-modal');
    },

    handleReviewSubmit(e) {
        e.preventDefault();
         const rating = parseInt(document.getElementById('review-rating').value);
         if (rating === 0) {
             document.getElementById('review-error').textContent = 'Please select a rating.';
             document.getElementById('review-error').classList.add('active');
             return;
         }

         const providerId = document.getElementById('review-provider-id').value;
         const bookingId = document.getElementById('review-booking-id').value;
         const text = document.getElementById('review-text').value;
         const user = Utils.getCurrentUser();

         Store.addReview({
             bookingId,
             providerId,
             userId: user.id,
             userName: user.name,
             rating,
             text
         });

         Utils.closeModal('review-modal');
         Utils.showToast('Review submitted successfully!');
         this.renderDashboard();
    },
    
    deleteReview(bookingId) {
        if (confirm("Are you sure you want to delete this review?")) {
            Store.deleteReviewByBookingId(bookingId);
            Utils.showToast('Review deleted safely!');
            this.renderDashboard();
        }
    }
};

window.UserApp = UserApp;
