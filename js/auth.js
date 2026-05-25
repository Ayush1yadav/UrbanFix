// auth.js - Authentication handling

const Auth = {
    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                
                e.target.classList.add('active');
                document.getElementById(`${e.target.dataset.tab}-form`).classList.add('active');
            });
        });

        // Role selector (Show/Hide Provider fields)
        document.getElementById('reg-role').addEventListener('change', (e) => {
            const providerFields = document.getElementById('provider-fields');
            if (e.target.value === 'provider') {
                providerFields.classList.remove('hidden');
                document.getElementById('reg-hourly-rate').setAttribute('required', 'true');
            } else {
                providerFields.classList.add('hidden');
                document.getElementById('reg-hourly-rate').removeAttribute('required');
            }
        });

        // Forms Submit
        document.getElementById('login-form').addEventListener('submit', this.handleLogin.bind(this));
        document.getElementById('register-form').addEventListener('submit', this.handleRegister.bind(this));
    },

    handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('login-error');

        if (email.toLowerCase() === 'san@gmail.com') {
            if (password === 'SAN@123') {
                const adminUser = { id: 'admin1', name: 'Super Admin', email: 'SAN@GMAIL.COM', role: 'admin' };
                Utils.loginUser(adminUser);
                Utils.closeModal('auth-modal');
                Utils.showToast('Welcome Admin!');
                e.target.reset();
                window.app.navigate('admin-dashboard');
                return;
            } else {
                errorEl.textContent = 'Invalid email or password.';
                errorEl.classList.add('active');
                return;
            }
        }

        const user = Store.getUserByEmail(email);
        if (user && user.password === password) {
            Utils.loginUser(user);
            Utils.closeModal('auth-modal');
            Utils.showToast('Welcome back!');
            e.target.reset();
            window.app.navigate(user.role === 'provider' ? 'provider-dashboard' : 'user-dashboard');
        } else {
            errorEl.textContent = 'Invalid email or password.';
            errorEl.classList.add('active');
        }
    },

    handleRegister(e) {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const role = document.getElementById('reg-role').value;
        const errorEl = document.getElementById('reg-error');

        if (Store.getUserByEmail(email)) {
            errorEl.textContent = 'Email is already registered.';
            errorEl.classList.add('active');
            return;
        }

        const newUser = Store.addUser({ name, email, password, role });

        if (role === 'provider') {
            const category = document.getElementById('reg-category').value;
            const hourlyRate = parseInt(document.getElementById('reg-hourly-rate').value) || 20;
            Store.addProviderProfile({
                userId: newUser.id,
                category: category,
                costPerHour: hourlyRate,
                description: 'Hi, I am a new provider on UrbanFix.',
            });
        }

        Utils.loginUser(newUser);
        Utils.closeModal('auth-modal');
        Utils.showToast('Account created successfully!');
        e.target.reset();
        window.app.navigate(role === 'provider' ? 'provider-dashboard' : 'user-dashboard');
    }
};

window.Auth = Auth;
