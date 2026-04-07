// ==========================================
// Initial Data Setup (Mock DB over LocalStorage)
// ==========================================

const DB_USERS = 'lms_users';
const DB_BOOKS = 'lms_books';
const DB_BORROWS = 'lms_borrowed';
const DB_SESSION = 'lms_session';

class LMSApp {
    constructor() {
        this.currentUser = null;
        this.books = [];
        this.users = [];
        this.borrows = [];

        this.initStorage();
        this.bindEvents();
        this.checkSession();
    }

    // --- Bootstrapping Storage ---
    initStorage() {
        // Init users if none
        if (!localStorage.getItem(DB_USERS)) {
            localStorage.setItem(DB_USERS, JSON.stringify([]));
        } else {
            this.users = JSON.parse(localStorage.getItem(DB_USERS));
        }

        // Init books
        if (!localStorage.getItem(DB_BOOKS)) {
            // Add some seed data
            const seedBooks = [
                { id: 'b1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', status: 'available' },
                { id: 'b2', title: '1984', author: 'George Orwell', status: 'available' },
                { id: 'b3', title: 'To Kill a Mockingbird', author: 'Harper Lee', status: 'available' }
            ];
            localStorage.setItem(DB_BOOKS, JSON.stringify(seedBooks));
            this.books = seedBooks;
        } else {
            this.books = JSON.parse(localStorage.getItem(DB_BOOKS));
        }

        // Init borrows
        if (!localStorage.getItem(DB_BORROWS)) {
            localStorage.setItem(DB_BORROWS, JSON.stringify([]));
        } else {
            this.borrows = JSON.parse(localStorage.getItem(DB_BORROWS));
        }
    }

    saveState() {
        localStorage.setItem(DB_USERS, JSON.stringify(this.users));
        localStorage.setItem(DB_BOOKS, JSON.stringify(this.books));
        localStorage.setItem(DB_BORROWS, JSON.stringify(this.borrows));
        
        if (this.currentUser) {
            localStorage.setItem(DB_SESSION, JSON.stringify(this.currentUser));
        } else {
            localStorage.removeItem(DB_SESSION);
        }
    }

    checkSession() {
        const session = localStorage.getItem(DB_SESSION);
        if (session) {
            this.currentUser = JSON.parse(session);
            if (this.currentUser.role === 'admin') {
                this.navigate('admin-dashboard');
            } else {
                this.navigate('user-dashboard');
            }
        } else {
            this.navigate('landing');
        }
    }

    // --- Routing System ---
    navigate(viewId) {
        // Hide all views
        document.querySelectorAll('.view').forEach(el => el.classList.add('hidden'));
        
        // Show target view
        const targetView = document.getElementById(`view-${viewId}`);
        if(targetView) targetView.classList.remove('hidden');

        // Nav actions visibility
        const navActions = document.getElementById('nav-actions');
        const userGreeting = document.getElementById('user-greeting');
        
        if (viewId.includes('dashboard')) {
            navActions.classList.remove('hidden');
            let name = this.currentUser.role === 'admin' ? 'Admin' : this.currentUser.fullname;
            userGreeting.innerText = `Hello, ${name}`;
        } else {
            navActions.classList.add('hidden');
        }

        // Run view-specific logic
        if (viewId === 'admin-dashboard') this.renderAdminDashboard();
        if (viewId === 'user-dashboard') this.renderUserDashboard();
    }

    toggleAuthTab(tab) {
        document.getElementById('form-user-login').classList.toggle('hidden', tab === 'signup');
        document.getElementById('form-user-signup').classList.toggle('hidden', tab === 'login');
        
        document.getElementById('tab-login').classList.toggle('active', tab === 'login');
        document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
    }

    // --- Authentication ---
    loginAdmin(e) {
        e.preventDefault();
        const user = document.getElementById('admin-username').value;
        const pass = document.getElementById('admin-password').value;
        
        if (user === 'admin' && pass === 'admin123') {
            this.currentUser = { role: 'admin', username: 'admin' };
            this.saveState();
            document.getElementById('admin-login-error').classList.add('hidden');
            this.navigate('admin-dashboard');
        } else {
            document.getElementById('admin-login-error').classList.remove('hidden');
        }
    }

    signupUser(e) {
        e.preventDefault();
        const fullname = document.getElementById('signup-fullname').value;
        const username = document.getElementById('signup-username').value;
        const password = document.getElementById('signup-password').value;

        const exists = this.users.find(u => u.username === username);
        if (exists) {
            document.getElementById('user-signup-error').classList.remove('hidden');
            document.getElementById('user-signup-success').classList.add('hidden');
            return;
        }

        this.users.push({ fullname, username, password, role: 'user' });
        this.saveState();
        
        document.getElementById('user-signup-error').classList.add('hidden');
        document.getElementById('user-signup-success').classList.remove('hidden');
        document.getElementById('form-user-signup').reset();
    }

    loginUser(e) {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        const user = this.users.find(u => u.username === username && u.password === password);
        if (user) {
            this.currentUser = { username: user.username, fullname: user.fullname, role: 'user' };
            this.saveState();
            document.getElementById('user-login-error').classList.add('hidden');
            this.navigate('user-dashboard');
        } else {
            document.getElementById('user-login-error').classList.remove('hidden');
        }
    }

    logout() {
        this.currentUser = null;
        this.saveState();
        // Clear inputs
        document.querySelectorAll('form').forEach(f => f.reset());
        this.navigate('landing');
    }

    // --- Admin Features ---
    addBook(e) {
        e.preventDefault();
        const title = document.getElementById('book-title').value;
        const author = document.getElementById('book-author').value;

        const newBook = {
            id: 'b' + Date.now(),
            title,
            author,
            status: 'available'
        };

        this.books.push(newBook);
        this.saveState();

        document.getElementById('add-book-success').classList.remove('hidden');
        document.getElementById('form-add-book').reset();
        
        setTimeout(() => {
            document.getElementById('add-book-success').classList.add('hidden');
        }, 3000);

        this.renderAdminDashboard();
    }

    deleteBook(id) {
        // If borrowed, cannot delete or force return? Let's force delete but alert
        const book = this.books.find(b => b.id === id);
        if (book.status === 'borrowed') {
            alert('Cannot delete a borrowed book. Must be returned first.');
            return;
        }

        this.books = this.books.filter(b => b.id !== id);
        this.saveState();
        this.renderAdminDashboard();
    }

    renderAdminDashboard(searchTerm = '') {
        // Stats
        const total = this.books.length;
        const available = this.books.filter(b => b.status === 'available').length;
        const borrowed = this.books.filter(b => b.status === 'borrowed').length;

        document.getElementById('stat-total-books').innerText = total;
        document.getElementById('stat-available-books').innerText = available;
        document.getElementById('stat-borrowed-books').innerText = borrowed;

        // All Books Table
        const tbodyBooks = document.getElementById('tbody-admin-books');
        tbodyBooks.innerHTML = '';
        
        this.books.filter(b => 
            b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
            b.author.toLowerCase().includes(searchTerm.toLowerCase())
        ).forEach(book => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${book.id}</td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td><span class="status-badge status-${book.status}">${book.status}</span></td>
                <td>
                    ${book.status === 'available' ? 
                        `<button class="btn btn-danger btn-outline" style="padding: 4px 8px; font-size: 0.8rem" onclick="app.deleteBook('${book.id}')">Delete</button>` : 
                        '-'
                    }
                </td>
            `;
            tbodyBooks.appendChild(tr);
        });

        // Borrowers Table
        const tbodyBorrowed = document.getElementById('tbody-admin-borrowed');
        tbodyBorrowed.innerHTML = '';

        this.borrows.forEach(borrow => {
            const tr = document.createElement('tr');
            const d = new Date(borrow.dueDate);
            const isOverdue = new Date() > d;
            
            tr.innerHTML = `
                <td>@${borrow.username}</td>
                <td>${borrow.bookId}</td>
                <td>${borrow.bookTitle}</td>
                <td>${new Date(borrow.borrowDate).toLocaleDateString()}</td>
                <td style="color: ${isOverdue ? 'var(--danger)' : 'inherit'}">
                    ${d.toLocaleDateString()} ${isOverdue ? '(OVERDUE)' : ''}
                </td>
            `;
            tbodyBorrowed.appendChild(tr);
        });
    }

    // --- User Features ---
    openBorrowModal(bookId) {
        const book = this.books.find(b => b.id === bookId);
        if (!book) return;

        // Check limits
        const userBorrows = this.borrows.filter(b => b.username === this.currentUser.username);
        if (userBorrows.length >= 3) {
            alert('Borrowing limit reached. You can only borrow up to 3 books.');
            return;
        }

        document.getElementById('borrow-book-title').innerText = `${book.title} by ${book.author}`;
        
        // Store temp ID in the form data
        document.getElementById('form-borrow-book').dataset.bookId = bookId;
        
        document.getElementById('modal-borrow').classList.remove('hidden');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    }

    confirmBorrow(e) {
        e.preventDefault();
        const bookId = document.getElementById('form-borrow-book').dataset.bookId;
        const days = parseInt(document.getElementById('borrow-days').value);
        
        const book = this.books.find(b => b.id === bookId);
        if (!book || book.status !== 'available') return;

        // Calculate dates
        const borrowDate = new Date().toISOString();
        const dueDateObj = new Date();
        dueDateObj.setDate(dueDateObj.getDate() + days);
        const dueDate = dueDateObj.toISOString();

        // Update book state
        book.status = 'borrowed';

        // Create borrow record
        this.borrows.push({
            id: 'br' + Date.now(),
            username: this.currentUser.username,
            bookId: book.id,
            bookTitle: book.title,
            borrowDate,
            dueDate
        });

        this.saveState();
        this.closeModal('modal-borrow');
        this.renderUserDashboard();
    }

    returnBook(borrowId) {
        const borrowRecord = this.borrows.find(b => b.id === borrowId);
        if (!borrowRecord) return;

        // Update book status
        const book = this.books.find(b => b.id === borrowRecord.bookId);
        if (book) book.status = 'available';

        // Remove borrow record
        this.borrows = this.borrows.filter(b => b.id !== borrowId);
        
        this.saveState();
        this.renderUserDashboard();
    }

    renderUserDashboard(searchTerm = '') {
        const myBorrows = this.borrows.filter(b => b.username === this.currentUser.username);
        
        // Alerts
        const alertsContainer = document.getElementById('user-alerts-container');
        alertsContainer.innerHTML = '';
        
        const now = new Date();
        myBorrows.forEach(b => {
            const dueDate = new Date(b.dueDate);
            const diffTime = dueDate - now;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 2 && diffDays >= 0) {
                alertsContainer.innerHTML += `<div class="alert">Warning: Your book "${b.bookTitle}" is due in ${diffDays} day(s).</div>`;
            } else if (diffDays < 0) {
                alertsContainer.innerHTML += `<div class="alert" style="border-color: var(--danger); color: var(--danger)">OVERDUE: Your book "${b.bookTitle}" is overdue by ${Math.abs(diffDays)} day(s)!</div>`;
            }
        });

        // Update limit text
        document.getElementById('user-borrow-count').innerText = myBorrows.length;

        // Render My Books
        const tbodyBorrowed = document.getElementById('tbody-user-borrowed');
        tbodyBorrowed.innerHTML = '';
        myBorrows.forEach(b => {
             const book = this.books.find(bk => bk.id === b.bookId);
             const author = book ? book.author : 'Unknown';
             const dueDateStr = new Date(b.dueDate).toLocaleDateString();
             const isOverdue = new Date() > new Date(b.dueDate);
             
             const tr = document.createElement('tr');
             tr.innerHTML = `
                 <td>${b.bookTitle}</td>
                 <td>${author}</td>
                 <td style="color: ${isOverdue ? 'var(--danger)' : 'inherit'}">${dueDateStr}</td>
                 <td><span class="status-badge ${isOverdue ? 'status-overdue' : 'status-borrowed'}">${isOverdue ? 'Overdue' : 'Active'}</span></td>
                 <td><button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.8rem" onclick="app.returnBook('${b.id}')">Return</button></td>
             `;
             tbodyBorrowed.appendChild(tr);
        });

        // Render Available Books
        const tbodyAvailable = document.getElementById('tbody-user-available');
        tbodyAvailable.innerHTML = '';

        this.books.filter(b => b.status === 'available' && (
            b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
            b.author.toLowerCase().includes(searchTerm.toLowerCase())
        )).forEach(book => {
             const tr = document.createElement('tr');
             tr.innerHTML = `
                 <td>${book.title}</td>
                 <td>${book.author}</td>
                 <td><button class="btn btn-outline" style="border-color: var(--accent-primary); color: var(--accent-primary); padding: 4px 8px; font-size: 0.8rem" onclick="app.openBorrowModal('${book.id}')">Borrow</button></td>
             `;
             tbodyAvailable.appendChild(tr);
        });
    }

    // --- Events Bindings ---
    bindEvents() {
        // Forms
        document.getElementById('form-admin-login').addEventListener('submit', (e) => this.loginAdmin(e));
        document.getElementById('form-user-login').addEventListener('submit', (e) => this.loginUser(e));
        document.getElementById('form-user-signup').addEventListener('submit', (e) => this.signupUser(e));
        document.getElementById('form-add-book').addEventListener('submit', (e) => this.addBook(e));
        document.getElementById('form-borrow-book').addEventListener('submit', (e) => this.confirmBorrow(e));
        
        // Search
        document.getElementById('search-admin-books').addEventListener('input', (e) => this.renderAdminDashboard(e.target.value));
        document.getElementById('search-user-books').addEventListener('input', (e) => this.renderUserDashboard(e.target.value));

        // Logout
        document.getElementById('btn-logout').addEventListener('click', () => this.logout());
    }
}

// Initialize application
const app = new LMSApp();
