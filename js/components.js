// components.js - UI Component Generators

const Components = {
    // Generate Provider Card for listings
    renderProviderCard(provider) {
        return `
            <div class="provider-card" data-id="${provider.id}">
                <div class="p-card-header">
                    <div class="avatar" style="background: #fff; padding: 5px; border: 1px solid var(--border-color);"><img src="assets/logo.png" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" alt="Provider"></div>
                    <div class="p-info">
                        <h3>${provider.name}</h3>
                        <span class="badge">${provider.category}</span>
                    </div>
                </div>
                <div class="p-card-body">
                    <div class="rating-jobs">
                        <div class="rating">
                            <i class="fa-solid fa-star"></i>
                            <span>${provider.rating} (${provider.completedJobs} jobs)</span>
                        </div>
                        <div class="p-cost">${Utils.formatCurrency(provider.costPerHour)}/hr</div>
                    </div>
                    <p class="text-sm text-muted" style="flex:1;">${provider.description.length > 80 ? provider.description.substring(0, 80) + '...' : provider.description}</p>
                    <button class="btn btn-outline full-width mt-1" onclick="window.app.navigate('provider-detail', '${provider.id}')">View Profile</button>
                </div>
            </div>
        `;
    },

    renderRequestCard(booking, user, serviceName) {
        const priceLabel = booking.isBargain ? '<span class="badge" style="background: #f1c40f; color:#000; padding:2px 6px; font-size:0.75rem;">Bargain Offer</span>' : 'Est. Total:';
        const locationLink = (booking.location || '').startsWith('http') ? booking.location : `https://maps.google.com/?q=${encodeURIComponent(booking.location || '')}`;
        const mobile = booking.mobile || 'N/A';
        
        return `
            <div class="request-card" style="display:flex; flex-wrap:wrap; gap:10px;">
                <div class="rc-info" style="flex:1; min-width:250px;">
                    <h4>${serviceName}</h4>
                    <p><i class="fa-solid fa-user"></i> ${user.name} | <i class="fa-regular fa-calendar"></i> ${Utils.formatDate(booking.date)} at ${booking.time}</p>
                    <p class="mt-1" style="font-size: 0.9rem;">
                        <i class="fa-solid fa-phone text-muted"></i> <a href="tel:${mobile}" style="color:var(--primary-color); text-decoration:none;">${mobile}</a> | 
                        <i class="fa-solid fa-location-dot text-muted"></i> <a href="${locationLink}" target="_blank" style="color:var(--primary-color); text-decoration:none;">Location</a>
                    </p>
                    <p class="mt-1"><i class="fa-solid fa-money-bill"></i> ${priceLabel} <strong>${Utils.formatCurrency(booking.price)}</strong> <span class="text-sm text-muted">(${booking.hours} hrs)</span></p>
                    ${booking.tasks && booking.tasks.length > 0 ? `
                        <div class="mt-1" style="font-size: 0.85em; background: #f8f9fa; padding: 5px; border-radius: 4px;">
                            <strong>Requested Tasks:</strong><br>
                            <ul style="padding-left: 20px; margin: 0;">
                                ${booking.tasks.map(t => `<li style="margin-bottom: 2px;">${t.description}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
                <div class="rc-actions" style="display:flex; align-items:center;">
                    <button class="btn btn-success" onclick="ProviderApp.updateStatus('${booking.id}', 'accepted')"><i class="fa-solid fa-check"></i> Accept</button>
                    <button class="btn btn-danger" onclick="ProviderApp.updateStatus('${booking.id}', 'rejected')"><i class="fa-solid fa-xmark"></i> Reject</button>
                </div>
            </div>
        `;
    },

    // Generate Full Provider Profile (Detailed View)
    renderProviderProfile(provider, reviews) {
        let servicesHtml = provider.services.map(s => `<li><i class="fa-solid fa-check text-success"></i> ${s}</li>`).join('');
        if (!servicesHtml) servicesHtml = "<li>No specific services listed.</li>";

        let reviewsHtml = reviews.length ? reviews.map(r => `
            <div class="review-item">
                <div class="review-header">
                    <strong>${r.userName}</strong>
                    <div class="rating text-sm"><i class="fa-solid fa-star"></i> ${r.rating}</div>
                </div>
                <p class="text-sm text-muted">${r.text}</p>
                <div class="text-sm text-muted mt-1" style="font-size:0.75rem;">${Utils.formatDate(r.date)}</div>
            </div>
        `).join('') : '<p class="text-muted">No reviews yet.</p>';

        return `
            <div class="profile-main">
                <div class="profile-banner"></div>
                <div class="profile-header-info">
                    <div class="avatar bg-white text-primary" style="background: #fff; padding: 8px;"><img src="assets/logo.png" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" alt="Provider"></div>
                    <div class="profile-details">
                        <h2>${provider.name} <span class="badge mb-0 ml-1" style="vertical-align: middle;">${provider.category}</span></h2>
                        <div class="rating-jobs mt-1" style="justify-content: flex-start; gap: 20px;">
                            <div class="rating"><i class="fa-solid fa-star"></i> <span>${provider.rating} Rating</span></div>
                            <div class="text-muted"><i class="fa-solid fa-check-double"></i> ${provider.completedJobs} Jobs Completed</div>
                        </div>
                    </div>
                </div>
                <div class="profile-tabs">
                    <div class="p-tab active" data-tab="about">About & Services</div>
                    <div class="p-tab" data-tab="reviews">Reviews (${reviews.length})</div>
                </div>
                <div class="profile-body">
                    <div id="tab-about" class="tab-content">
                        <h3>About</h3>
                        <p class="mb-1 text-muted">${provider.description}</p>
                        <h3 class="mt-2">Services Provided</h3>
                        <ul style="display:flex; flex-direction:column; gap:8px;" class="mt-1">
                            ${servicesHtml}
                        </ul>
                    </div>
                    <div id="tab-reviews" class="tab-content hidden">
                        ${reviewsHtml}
                    </div>
                </div>
            </div>
            
            <div class="profile-sidebar">
                <div class="booking-widget">
                    <h3>Book this Provider</h3>
                    <div style="font-size:2rem; font-weight:bold; color:var(--primary-color); margin-bottom:1rem;">
                        ${Utils.formatCurrency(provider.costPerHour)}<span style="font-size:1rem; color:var(--text-muted);">/hour</span>
                    </div>
                    <button class="btn btn-primary full-width modal-trigger" style="padding:15px; font-size:1.1rem;" onclick="UserApp.openBookingModal('${provider.id}')">Request Booking</button>
                    <p class="text-sm text-muted mt-1 text-center"><i class="fa-solid fa-shield-halved"></i> UrbanFix Satisfaction Guarantee</p>
                </div>
            </div>
        `;
    }
};

window.Components = Components;
