// admin.js - Admin Dashboard Logic

const AdminApp = {
    init() {
        // Initialization if needed
    },

    renderDashboard() {
        const allCompletedBookings = Store.getBookings().filter(b => b.status === 'completed');
        const pendingBookings = allCompletedBookings.filter(b => !b.providerPaid);
        const paidBookings = allCompletedBookings.filter(b => b.providerPaid);

        // Stats summary 
        let totalPending = 0;
        pendingBookings.forEach(b => {
             const amt = Number(b.price || b.totalPrice || b.amount || 0);
             // Assume 5% platform fee based on UI breakdown
             const providerAmt = Math.floor(amt * 0.95);
             totalPending += providerAmt;
        });

        let totalPaid = 0;
        paidBookings.forEach(b => {
             const amt = Number(b.price || b.totalPrice || b.amount || 0);
             const providerAmt = Math.floor(amt * 0.95);
             totalPaid += providerAmt;
        });

        const pendingDisplay = document.getElementById('admin-total-pending');
        const paidDisplay = document.getElementById('admin-total-paid');
        if (pendingDisplay) pendingDisplay.textContent = `₹${totalPending}`;
        if (paidDisplay) paidDisplay.textContent = `₹${totalPaid}`;

        // Render Pending Tab
        this.renderPending(pendingBookings);
        
        // Render History Tab
        this.renderHistory(paidBookings);
    },

    renderPending(bookings) {
        const listEl = document.getElementById('admin-bookings-list');
        const emptyEl = document.getElementById('admin-empty');
        if (!listEl) return;

        if (bookings.length === 0) {
            listEl.innerHTML = '';
            emptyEl.classList.remove('hidden');
        } else {
            emptyEl.classList.add('hidden');
            let html = '';
            bookings.forEach(b => {
                const user = Store.getUserById(b.userId);
                const provider = Store.getProviderById(b.providerId);
                const providerUser = provider ? Store.getUserById(provider.userId) : null;
                
                const amt = Number(b.price || b.totalPrice || b.amount || 0);
                const providerAmt = Math.floor(amt * 0.95); 

                html += `
                    <tr>
                        <td style="font-size: 13px;">${b.id}</td>
                        <td>${user ? user.name : 'Unknown'}</td>
                        <td>${providerUser ? providerUser.name : 'Unknown'}</td>
                        <td>₹${providerAmt} <span class="text-xs text-muted" style="font-size:11px;">(Total rec'd: ₹${amt})</span></td>
                        <td>
                            <button class="btn btn-primary" style="padding: 6px 12px; font-size: 13px;" onclick="AdminApp.payProvider('${b.id}')">Pay Provider</button>
                        </td>
                    </tr>
                `;
            });
            listEl.innerHTML = html;
        }
    },

    renderHistory(bookings) {
        const listEl = document.getElementById('admin-history-list');
        const emptyEl = document.getElementById('admin-history-empty');
        if (!listEl) return;

        if (bookings.length === 0) {
            listEl.innerHTML = '';
            emptyEl.classList.remove('hidden');
        } else {
            emptyEl.classList.add('hidden');
            let html = '';
            bookings.forEach(b => {
                const user = Store.getUserById(b.userId);
                const provider = Store.getProviderById(b.providerId);
                const providerUser = provider ? Store.getUserById(provider.userId) : null;
                
                const amt = Number(b.price || b.totalPrice || b.amount || 0);
                const providerAmt = Math.floor(amt * 0.95);

                html += `
                    <tr>
                        <td style="font-size: 13px;">${b.id}</td>
                        <td>${user ? user.name : 'Unknown'}</td>
                        <td>${providerUser ? providerUser.name : 'Unknown'}</td>
                        <td>₹${providerAmt}</td>
                        <td>
                            <span class="status-badge" style="background:#d4edda; color:#155724; padding: 4px 8px; border-radius: 4px; font-weight: 600; font-size: 12px;">Paid</span>
                        </td>
                        <td>
                            <button class="btn" style="padding: 6px 12px; font-size: 13px; background: #dc3545; color: white;" onclick="AdminApp.deleteTransaction('${b.id}')"><i class="fa-solid fa-trash"></i> Delete</button>
                        </td>
                    </tr>
                `;
            });
            listEl.innerHTML = html;
        }
    },

    payProvider(bookingId) {
        if (confirm("Are you sure you want to mark this provider as paid?")) {
            Store.updateBookingProviderPaid(bookingId, true);
            Utils.showToast('Payment Marked as Successful!');
            this.renderDashboard();
        }
    },

    deleteTransaction(bookingId) {
        if (confirm("Are you sure you want to completely delete this transaction? This action cannot be undone.")) {
            Store.deleteBooking(bookingId);
            Utils.showToast('Transaction deleted safely!');
            this.renderDashboard();
        }
    }
};

window.AdminApp = AdminApp;
