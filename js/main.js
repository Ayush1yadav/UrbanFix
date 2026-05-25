// main.js - Application Initialization and Routing

class UrbanFixApp {
    constructor() {
        this.contentContainer = document.getElementById('app-content');
        this.currentView = null;
        
        // Initialize systems
        Auth.init();
        UserApp.init();
        ProviderApp.init();
        if (typeof AdminApp !== 'undefined') AdminApp.init();

        this.bindGlobalEvents();
        
        // Set dynamic date removed as per footer update
        
        // Setup initial UI
        Utils.updateNavUI();
        
        // Routing
        if (window.location.pathname === '/admin') {
            const user = Utils.getCurrentUser();
            if (user && user.role === 'admin') {
                this.navigate('admin-dashboard');
            } else {
                this.navigate('home');
                setTimeout(() => {
                    Utils.openModal('auth-modal');
                    const loginTab = document.querySelector('.auth-tab[data-tab="login"]');
                    if(loginTab) loginTab.click();
                }, 100);
            }
        } else {
            // Start app at home
            this.navigate('home');
        }
    }

    bindGlobalEvents() {
        // Modal general closes
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal.overlay').classList.remove('active');
            });
        });
        
        // Mobile Menu
        const hamburger = document.querySelector('.hamburger');
        const navLinks = document.querySelector('.nav-links');
        if (hamburger && navLinks) {
            hamburger.addEventListener('click', () => {
                navLinks.classList.toggle('active');
            });
        }

        // Global Event Delegation for Dashboard Tabs
        document.body.addEventListener('click', (e) => {
            if (e.target.matches('.dash-tab')) {
                const parent = e.target.closest('.dashboard-tabs');
                if (!parent) return;

                parent.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                
                const tabId = e.target.getAttribute('data-tab');
                const contentContainer = parent.nextElementSibling;
                if (contentContainer) {
                    contentContainer.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                    const targetPane = document.getElementById(tabId);
                    if (targetPane) targetPane.classList.add('active');
                }
            }
        });
    }

    // SPA Router
    navigate(view, dataParam = null) {
        if(this.currentView === view && !dataParam) return;
        this.currentView = view;
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
        let templateId = `view-${view}`;
        let template = document.getElementById(templateId);
        
        if (!template) {
            console.error(`View ${view} not found. Fallback to home.`);
            template = document.getElementById('view-home');
            view = 'home';
        }

        // Clone content and inject
        this.contentContainer.innerHTML = '';
        this.contentContainer.appendChild(template.content.cloneNode(true));

        this.initViewLogic(view, dataParam);
    }

    initViewLogic(view, dataParam) {
        // Run specific code after injecting templates
        switch (view) {
            case 'home':
                const providers = Store.getAllProvidersDetailed().sort((a,b) => b.rating - a.rating).slice(0, 3);
                document.getElementById('home-top-providers').innerHTML = providers.map(p => Components.renderProviderCard(p)).join('');
                
                document.querySelectorAll('.category-card').forEach(card => {
                    card.addEventListener('click', () => {
                        this.navigate('services');
                        setTimeout(() => {
                            const filterCat = document.getElementById('filter-category');
                            if(filterCat) {
                                filterCat.value = card.dataset.cat;
                                UserApp.renderServicesView();
                            }
                        }, 50);
                    });
                });
                
                document.getElementById('hero-search-btn').addEventListener('click', () => {
                    const query = document.getElementById('hero-search-input').value;
                    this.navigate('services', { query });
                });
                
                const providerBtn = document.getElementById('hero-become-provider-btn');
                if (providerBtn) {
                    providerBtn.addEventListener('click', () => {
                        Utils.openModal('auth-modal');
                        document.querySelector('.auth-tab[data-tab="register"]').click();
                        setTimeout(() => {
                            const roleSelect = document.getElementById('reg-role');
                            if (roleSelect) {
                                roleSelect.value = 'provider';
                                roleSelect.dispatchEvent(new Event('change'));
                            }
                        }, 50);
                    });
                }
                
                const categoryBtn = document.querySelector('.btn-categories');
                if (categoryBtn) {
                    categoryBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        this.navigate('services');
                    });
                }

                // Counter Animation
                const counters = document.querySelectorAll('.counter');
                const observerOptions = {
                    root: null,
                    rootMargin: '0px',
                    threshold: 0.5
                };

                const counterObserver = new IntersectionObserver((entries, observer) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            const counter = entry.target;
                            const target = parseFloat(counter.getAttribute('data-target'));
                            const decimals = counter.getAttribute('data-decimals') ? parseInt(counter.getAttribute('data-decimals')) : 0;
                            const duration = 2000;
                            
                            let startTimestamp = null;
                            const step = (timestamp) => {
                                if (!startTimestamp) startTimestamp = timestamp;
                                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                                
                                // EaseOutQuad easing
                                const easeProgress = progress * (2 - progress);
                                const current = easeProgress * target;
                                
                                if (decimals > 0) {
                                    counter.textContent = current.toFixed(decimals);
                                } else {
                                    counter.textContent = Math.floor(current).toLocaleString('en-US');
                                }
                                
                                if (progress < 1) {
                                    window.requestAnimationFrame(step);
                                } else {
                                    if (decimals > 0) counter.textContent = target.toFixed(decimals);
                                    else counter.textContent = target.toLocaleString('en-US');
                                }
                            };
                            window.requestAnimationFrame(step);
                            observer.unobserve(counter);
                        }
                    });
                }, observerOptions);

                counters.forEach(counter => {
                    counterObserver.observe(counter);
                });

                break;
                
            case 'services':
                const initialQuery = (dataParam && dataParam.query) ? dataParam.query : '';
                if(initialQuery) {
                    const input = document.getElementById('filter-search');
                    if(input) input.value = initialQuery;
                }
                UserApp.renderServicesView(initialQuery);
                break;
                
            case 'user-dashboard':
                UserApp.renderDashboard();
                document.getElementById('btn-logout-dash').addEventListener('click', () => Utils.logoutUser());
                break;
                
            case 'provider-dashboard':
                ProviderApp.renderDashboard();
                document.getElementById('btn-logout-pdash').addEventListener('click', () => Utils.logoutUser());
                break;
                
            case 'admin-dashboard':
                if (typeof AdminApp !== 'undefined') {
                    AdminApp.renderDashboard();
                    document.getElementById('btn-logout-admin').addEventListener('click', () => Utils.logoutUser());
                }
                break;
                
            case 'provider-detail':
                // dataParam is providerId
                const provider = Store.getAllProvidersDetailed().find(p => p.id === dataParam);
                if (!provider) return this.navigate('services');
                
                const reviews = Store.getReviewsByProvider(dataParam);
                
                document.getElementById('provider-profile-content').innerHTML = Components.renderProviderProfile(provider, reviews);
                document.getElementById('btn-back-services').addEventListener('click', () => this.navigate('services'));
                
                // Profile tabs
                document.querySelectorAll('.p-tab').forEach(tab => {
                    tab.addEventListener('click', (e) => {
                         document.querySelectorAll('.p-tab').forEach(t => t.classList.remove('active'));
                         document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
                         
                         e.target.classList.add('active');
                         document.getElementById(`tab-${e.target.dataset.tab}`).classList.remove('hidden');
                    });
                });
                break;
        }
    }
}

// Start App when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    await Store.init();
    window.app = new UrbanFixApp();
});
