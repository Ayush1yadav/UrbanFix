// store.js - Handles LocalStorage Data

const Store = {
    data: { users: [], providers: [], bookings: [], reviews: [] },

    async init() {
        try {
            const res = await fetch('http://localhost:5050/api/data');
            if (res.ok) {
                this.data = await res.json();
            }
        } catch (e) {
            console.error("Failed to fetch data from Node server. Ensure it is running.", e);
        }
    },

    get(key) {
        return this.data[key] || [];
    },

    save(key, data) {
        this.data[key] = data;
        
        // Sync to backend asynchronously
        fetch(`http://localhost:5050/api/data/${key}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        }).catch(e => console.error("Failed to sync with backend.", e));
    },
    
    // Users
    getUsers() { return this.get('users'); },
    getUserByEmail(email) { return this.getUsers().find(u => u.email === email); },
    getUserById(id) { return this.getUsers().find(u => u.id === id); },
    addUser(user) { 
        const users = this.getUsers();
        user.id = 'u_' + Date.now();
        users.push(user);
        this.save('users', users);
        return user;
    },

    // Providers
    getProviders() { return this.get('providers'); },
    getProviderById(id) { return this.getProviders().find(p => p.id === id); },
    getProviderByUserId(userId) { return this.getProviders().find(p => p.userId === userId); },
    addProviderProfile(profile) {
        const providers = this.getProviders();
        profile.id = 'prov_' + Date.now();
        profile.rating = 0;
        profile.completedJobs = 0;
        profile.services = [];
        providers.push(profile);
        this.save('providers', providers);
        return profile;
    },
    updateProviderProfile(updatedProfile) {
        let providers = this.getProviders();
        const index = providers.findIndex(p => p.id === updatedProfile.id);
        if (index !== -1) {
            providers[index] = { ...providers[index], ...updatedProfile };
            this.save('providers', providers);
        }
    },

    // Combined Data (Ranking/Filtering Logics)
    getAllProvidersDetailed() {
        const providers = this.getProviders();
        const users = this.getUsers();
        return providers.map(p => {
            const user = users.find(u => u.id === p.userId);
            return {
                ...p,
                name: user ? user.name : 'Unknown',
                email: user ? user.email : ''
            };
        });
    },

    // Bookings
    getBookings() { return this.get('bookings'); },
    getBookingById(id) { return this.getBookings().find(b => b.id === id); },
    getBookingsByUser(userId) { return this.getBookings().filter(b => b.userId === userId); },
    getBookingsByProvider(providerId) { return this.getBookings().filter(b => b.providerId === providerId); },
    addBooking(booking) {
        const bookings = this.getBookings();
        booking.id = 'b_' + Date.now();
        booking.status = 'pending';
        booking.createdAt = new Date().toISOString();
        bookings.push(booking);
        this.save('bookings', bookings);
        return booking;
    },
    updateBookingStatus(id, status) {
        let bookings = this.getBookings();
        const index = bookings.findIndex(b => b.id === id);
        if (index !== -1) {
            bookings[index].status = status;
            this.save('bookings', bookings);
            
            // If completed, increment provider completedJobs
            if (status === 'completed') {
                const provider = this.getProviderById(bookings[index].providerId);
                if (provider) {
                    provider.completedJobs += 1;
                    this.updateProviderProfile(provider);
                }
            }
        }
    },
    updateBookingProviderPaid(id, isPaid) {
        let bookings = this.getBookings();
        const index = bookings.findIndex(b => b.id === id);
        if (index !== -1) {
            bookings[index].providerPaid = isPaid;
            this.save('bookings', bookings);
        }
    },
    deleteBooking(id) {
        let bookings = this.getBookings();
        const index = bookings.findIndex(b => b.id === id);
        if (index !== -1) {
            bookings.splice(index, 1);
            this.save('bookings', bookings);
            
            // Clean up related reviews if they exist
            this.deleteReviewByBookingId(id);
        }
    },
    toggleBookingTask(bookingId, taskIndex, isCompleted) {
        let bookings = this.getBookings();
        const index = bookings.findIndex(b => b.id === bookingId);
        if (index !== -1 && bookings[index].tasks && bookings[index].tasks[taskIndex]) {
            bookings[index].tasks[taskIndex].completed = isCompleted;
            this.save('bookings', bookings);
        }
    },

    // Reviews
    getReviewsByProvider(providerId) { return this.get('reviews').filter(r => r.providerId === providerId); },
    addReview(review) {
        const reviews = this.get('reviews');
        review.id = 'r_' + Date.now();
        review.date = new Date().toISOString().split('T')[0];
        reviews.push(review);
        this.save('reviews', reviews);

        // Update provider rating
        const providerReviews = this.getReviewsByProvider(review.providerId);
        const totalRating = providerReviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating = (totalRating / providerReviews.length).toFixed(1);
        
        const provider = this.getProviderById(review.providerId);
        if (provider) {
            provider.rating = parseFloat(avgRating);
            this.updateProviderProfile(provider);
        }

        return review;
    },
    
    deleteReviewByBookingId(bookingId) {
        let reviews = this.get('reviews');
        const reviewIndex = reviews.findIndex(r => r.bookingId === bookingId);
        if (reviewIndex !== -1) {
            const providerId = reviews[reviewIndex].providerId;
            reviews.splice(reviewIndex, 1);
            this.save('reviews', reviews);
            
            // Re-calculate provider rating
            const providerReviews = this.getReviewsByProvider(providerId);
            const provider = this.getProviderById(providerId);
            if (provider) {
                if (providerReviews.length > 0) {
                    const totalRating = providerReviews.reduce((sum, r) => sum + r.rating, 0);
                    provider.rating = parseFloat((totalRating / providerReviews.length).toFixed(1));
                } else {
                    provider.rating = 0; // Reset to 0 when no reviews
                }
                this.updateProviderProfile(provider);
            }
        }
    }
};

window.Store = Store;
