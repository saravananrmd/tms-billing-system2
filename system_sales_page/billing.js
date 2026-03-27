// billing.js
// --- User Management Shared Logic ---
const defaultUsers = [
    { username: 'admin', password: 'admin123', role: 'admin' },
    { username: 'user1', password: 'pass1', role: 'cashier' },
    { username: 'user2', password: 'pass2', role: 'cashier' },
    { username: 'user3', password: 'pass3', role: 'cashier' }
];

let usersList = JSON.parse(localStorage.getItem('tms_users')) || defaultUsers;
let billsList = JSON.parse(localStorage.getItem('tms_bills')) || [];

// Authentication Check & Overlay Management
document.addEventListener('DOMContentLoaded', () => {
    const loginOverlay = document.getElementById('loginOverlay');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const adminPanelBtn = document.getElementById('adminPanelBtn');
    const reportsBtn = document.getElementById('reportsBtn');
    const stockReportBtn = document.getElementById('stockReportBtn');

    // Check if already logged in
    const authStatus = sessionStorage.getItem('tms_auth');
    const currentUser = sessionStorage.getItem('tms_user');
    const currentRole = sessionStorage.getItem('tms_role');

    if (authStatus === 'true') {
        loginOverlay.style.display = 'none';
        
        // Update User Badge
        const userBadge = document.getElementById('userBadge');
        if (userBadge) {
            userBadge.innerHTML = `<i class="fas fa-user-circle"></i> ${currentUser} (${currentRole})`;
        }

        if (currentRole === 'admin') {
            if (adminPanelBtn) adminPanelBtn.style.display = 'inline-flex';
            if (reportsBtn) reportsBtn.style.display = 'inline-flex';
            if (stockReportBtn) stockReportBtn.style.display = 'inline-flex';
        }
    } else {
        if (loginOverlay) {
            loginOverlay.style.display = 'flex';
            // Trigger animation for the login card (fix for blank screen)
            const loginCard = loginOverlay.querySelector('.login-card');
            if (loginCard) {
                setTimeout(() => loginCard.classList.add('is-visible'), 100);
            }
        }
    }

    // Handle Login
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('username').value.trim();
            const pass = document.getElementById('password').value;

            const foundUser = usersList.find(u => u.username === user && u.password === pass);

            if (foundUser) {
                sessionStorage.setItem('tms_auth', 'true');
                sessionStorage.setItem('tms_user', foundUser.username);
                sessionStorage.setItem('tms_role', foundUser.role);
                
                loginOverlay.style.display = 'none';
                
                // Show admin buttons if applicable
                if (foundUser.role === 'admin') {
                    if (adminPanelBtn) adminPanelBtn.style.display = 'inline-flex';
                    if (reportsBtn) reportsBtn.style.display = 'inline-flex';
                    if (stockReportBtn) stockReportBtn.style.display = 'inline-flex';
                }
                
                window.location.reload(); // Refresh to apply role changes
            } else {
                loginError.style.display = 'block';
                document.getElementById('password').value = '';
            }
        });
    }
});

function handleLogout() {
    sessionStorage.removeItem('tms_auth');
    sessionStorage.removeItem('tms_user');
    sessionStorage.removeItem('tms_role');
    window.location.reload(); // Reload to show login overlay again
}

/* =========================================
   USER MANAGEMENT (Admin Only)
========================================= */

function openUserManagement() {
    document.getElementById('userManagementModal').style.display = 'flex';
    renderUserTable();
}

function closeUserManagement() {
    document.getElementById('userManagementModal').style.display = 'none';
}

function renderUserTable() {
    const header = document.querySelector('#userManagementModal .modal-header h2');
    if (header) header.innerHTML = '<i class="fas fa-users"></i> User Management';
    
    const body = document.querySelector('#userManagementModal .modal-body');
    if (!body) return;

    // Rebuild the User Table structure
    body.innerHTML = `
        <div style="max-height: 300px; overflow-y: auto;">
            <table class="invoice-table ui-table">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Password</th>
                        <th>Role</th>
                        <th style="width: 100px;">Actions</th>
                    </tr>
                </thead>
                <tbody id="userTableBody">
                </tbody>
            </table>
        </div>
    `;

    // Ensure the "Add User" footer is visible
    const addRow = body.nextElementSibling;
    if (addRow && addRow.classList.contains('add-inventory-row')) addRow.style.display = 'flex';

    const tbody = document.getElementById('userTableBody');
    usersList.forEach((u, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(u.username)}</td>
            <td>••••••••</td>
            <td><span class="badge ${u.role === 'admin' ? 'admin-badge' : 'cashier-badge'}">${u.role.toUpperCase()}</span></td>
            <td>
                <button class="edit-btn" onclick="editUserPassword(${index})" title="Edit Password">
                    <i class="fas fa-key"></i>
                </button>
                ${u.username !== 'admin' ? `
                <button class="remove-btn" onclick="removeUser(${index})" title="Remove User">
                    <i class="fas fa-user-minus"></i>
                </button>` : ''}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function addNewUser() {
    const nameInput = document.getElementById('newUserName');
    const passInput = document.getElementById('newUserPass');
    const roleInput = document.getElementById('newUserRole');
    
    const username = nameInput.value.trim();
    const password = passInput.value;
    const role = roleInput.value;
    
    if(!username || !password) {
        alert("Please enter both username and password.");
        return;
    }

    if(usersList.find(u => u.username === username)) {
        alert("Username already exists.");
        return;
    }
    
    usersList.push({ username, password, role });
    localStorage.setItem('tms_users', JSON.stringify(usersList));
    
    nameInput.value = '';
    passInput.value = '';
    
    renderUserTable();
}

function removeUser(index) {
    if(confirm('Are you sure you want to remove this user?')) {
        usersList.splice(index, 1);
        localStorage.setItem('tms_users', JSON.stringify(usersList));
        renderUserTable();
    }
}

function editUserPassword(index) {
    const newPass = prompt("Enter new password for " + usersList[index].username + ":");
    if (newPass && newPass.trim().length > 0) {
        usersList[index].password = newPass.trim();
        localStorage.setItem('tms_users', JSON.stringify(usersList));
        alert("Password updated successfully!");
        renderUserTable();
    }
}

/* =========================================
   BILL PERSISTENCE & REPORTS
========================================= */

function saveBill() {
    if (invoiceItems.length === 0) return;

    const billData = {
        id: Date.now(),
        invoiceNo: document.getElementById('displayInvoiceNo').innerText,
        date: new Date().toLocaleString(),
        customer: document.getElementById('customerName').value.trim() || 'Guest',
        phone: document.getElementById('customerPhone').value.trim(),
        items: [...invoiceItems],
        total: parseFloat(document.getElementById('displayTotal').innerText),
        payment: document.getElementById('paymentMethod').value,
        createdBy: sessionStorage.getItem('tms_user') || 'Unknown'
    };

    billsList.push(billData);
    localStorage.setItem('tms_bills', JSON.stringify(billsList));

    // Update Stock Levels
    invoiceItems.forEach(item => {
        const invItem = inventoryList.find(i => i.name === item.name);
        if (invItem) {
            invItem.stock = Math.max(0, invItem.stock - item.qty);
        }
    });
    localStorage.setItem('billingInventory', JSON.stringify(inventoryList));
    loadInventoryDropdown(); // Refresh dropdown to show potentially updated info
}

function openReports() {
    // We'll use the same Modal structure but switch content
    document.getElementById('userManagementModal').style.display = 'flex';
    // Switch to Reports View
    renderReportsTable();
}

function renderReportsTable() {
    const header = document.querySelector('#userManagementModal .modal-header h2');
    header.innerHTML = '<i class="fas fa-file-invoice-dollar"></i> Billing Reports';
    
    const body = document.querySelector('#userManagementModal .modal-body');
    
    // Create filter UI
    let userFilterHtml = `<div style="margin-bottom: 1.5rem; display: flex; flex-wrap: wrap; gap: 15px; align-items: flex-end; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);">
        <div style="flex: 1; min-width: 120px;">
            <label style="display:block; font-size:0.8rem; margin-bottom:5px; color:var(--text-muted);">User:</label>
            <select id="reportUserFilter" onchange="filterReports()" style="width:100%; padding: 8px; background: #222; color: white; border: 1px solid #444; border-radius: 4px;">
                <option value="all">All Users</option>
                ${usersList.map(u => `<option value="${u.username}">${u.username}</option>`).join('')}
            </select>
        </div>
        <div style="flex: 1; min-width: 150px;">
            <label style="display:block; font-size:0.8rem; margin-bottom:5px; color:var(--text-muted);">From Date:</label>
            <input type="date" id="reportStartDate" onchange="filterReports()" style="width:100%; padding: 8px; background: #222; color: white; border: 1px solid #444; border-radius: 4px;">
        </div>
        <div style="flex: 1; min-width: 150px;">
            <label style="display:block; font-size:0.8rem; margin-bottom:5px; color:var(--text-muted);">To Date:</label>
            <input type="date" id="reportEndDate" onchange="filterReports()" style="width:100%; padding: 8px; background: #222; color: white; border: 1px solid #444; border-radius: 4px;">
        </div>
        <div style="display:flex; gap: 8px;">
            <button class="btn btn-secondary sm" onclick="renderUserTable()"><i class="fas fa-users"></i> Back</button>
        </div>
    </div>`;

    body.innerHTML = userFilterHtml + `
        <div style="max-height: 400px; overflow-y: auto;">
            <table class="invoice-table ui-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Inv #</th>
                        <th>User</th>
                        <th>Customer</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody id="reportsTableBody">
                </tbody>
            </table>
        </div>
        <div id="reportSummary" style="margin-top: 1rem; text-align: right; font-weight: bold; font-size: 1.2rem; color: var(--accent-primary);">
        </div>
    `;
    
    // Hide the "Add User" footer part
    const addRow = body.nextElementSibling;
    if (addRow && addRow.classList.contains('add-inventory-row')) addRow.style.display = 'none';

    filterReports();
}

function resetReportHeader() {
    // This is now handled within renderUserTable itself
}

function filterReports() {
    const userFilter = document.getElementById('reportUserFilter').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    const tbody = document.getElementById('reportsTableBody');
    tbody.innerHTML = '';
    
    let totalSales = 0;
    
    // Convert filter dates to timestamps for comparison
    const startTs = startDate ? new Date(startDate).setHours(0,0,0,0) : null;
    const endTs = endDate ? new Date(endDate).setHours(23,59,59,999) : null;

    const filteredBills = billsList.filter(b => {
        // User filter
        const userMatch = (userFilter === 'all' || b.createdBy === userFilter);
        
        // Date range filter (using b.id which is a timestamp)
        let dateMatch = true;
        if (startTs && b.id < startTs) dateMatch = false;
        if (endTs && b.id > endTs) dateMatch = false;
        
        return userMatch && dateMatch;
    });
    
    filteredBills.forEach(b => {
        totalSales += b.total;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-size: 0.8rem;">${b.date}</td>
            <td>${b.invoiceNo}</td>
            <td><span class="badge ${b.createdBy === 'admin' ? 'admin-badge' : 'cashier-badge'}">${b.createdBy}</span></td>
            <td>${escapeHtml(b.customer)}</td>
            <td>₹${b.total.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
    
    document.getElementById('reportSummary').innerHTML = `
        <div style="border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">
            <span style="color: var(--text-muted); font-size: 0.9rem;">Record Count: ${filteredBills.length}</span>
            <br>
            Total Sales: ₹${totalSales.toFixed(2)}
        </div>
    `;
}

function openStockReport() {
    document.getElementById('userManagementModal').style.display = 'flex';
    renderStockReport();
}

function renderStockReport() {
    const header = document.querySelector('#userManagementModal .modal-header h2');
    header.innerHTML = '<i class="fas fa-boxes"></i> Inventory Stock Report';
    
    const body = document.querySelector('#userManagementModal .modal-body');
    
    body.innerHTML = `
        <div style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <p style="color: var(--text-muted);">Current stock levels across all items.</p>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-primary sm" onclick="printLowStockReport()"><i class="fas fa-print"></i> Print Low Stock</button>
                <button class="btn btn-secondary sm" onclick="renderUserTable()"><i class="fas fa-users"></i> Back</button>
            </div>
        </div>
        <div style="max-height: 400px; overflow-y: auto;">
            <table class="invoice-table ui-table">
                <thead>
                    <tr>
                        <th>Item Name</th>
                        <th style="width: 100px;">Price</th>
                        <th style="width: 100px;">Current Stock</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="stockTableBody">
                </tbody>
            </table>
        </div>
    `;
    
    // Hide add user row
    const addRow = body.nextElementSibling;
    if (addRow && addRow.classList.contains('add-inventory-row')) addRow.style.display = 'none';

    const tbody = document.getElementById('stockTableBody');
    inventoryList.forEach(item => {
        const tr = document.createElement('tr');
        const status = item.stock <= 5 ? '<span class="badge" style="background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid #ef4444;">LOW STOCK</span>' : '<span class="badge" style="background: rgba(34, 197, 94, 0.2); color: #22c55e; border: 1px solid #22c55e;">IN STOCK</span>';
        
        tr.innerHTML = `
            <td>${escapeHtml(item.name)}</td>
            <td>₹${item.price.toFixed(2)}</td>
            <td style="font-weight: bold; color: ${item.stock <= 5 ? '#ef4444' : 'var(--text-main)'}">${item.stock}</td>
            <td>${status}</td>
        `;
        tbody.appendChild(tr);
    });
}

function printLowStockReport() {
    const lowStockItems = inventoryList.filter(item => item.stock <= 5);
    if (lowStockItems.length === 0) {
        alert("No low stock items found at this time.");
        return;
    }

    const printContainer = document.getElementById('printableReport');
    const today = new Date().toLocaleString();

    let html = `
        <div class="print-report-header" style="text-align: center; margin-bottom: 20px;">
            <h1 style="margin: 0; color: #000; font-size: 24pt;">TMS SYSTEMS | LOW STOCK REPORT</h1>
            <p style="margin: 5pt 0; color: #666;">Generated on: ${today}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px; font-family: 'Outfit', sans-serif;">
            <thead>
                <tr style="background: #f0f0f0; border-bottom: 2px solid #000;">
                    <th style="padding: 10pt; text-align: left; border: 1px solid #ccc;">Item Description</th>
                    <th style="padding: 10pt; text-align: center; border: 1px solid #ccc;">Price (₹)</th>
                    <th style="padding: 10pt; text-align: center; border: 1px solid #ccc;">Stock</th>
                    <th style="padding: 10pt; text-align: center; border: 1px solid #ccc;">Status</th>
                </tr>
            </thead>
            <tbody>
    `;

    lowStockItems.forEach(item => {
        html += `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10pt; border: 1px solid #ccc;">${escapeHtml(item.name)}</td>
                <td style="padding: 10pt; text-align: center; border: 1px solid #ccc;">₹${item.price.toFixed(2)}</td>
                <td style="padding: 10pt; text-align: center; border: 1px solid #ccc; font-weight: bold; color: #d00;">${item.stock}</td>
                <td style="padding: 10pt; text-align: center; border: 1px solid #ccc; color: #d00; font-weight: bold;">LOW STOCK</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
        <div style="margin-top: 40px; text-align: center; font-size: 9pt; color: #888; border-top: 1px solid #eee; padding-top: 10px;">
            <p>Authorized Inventory Procurement Report - TMS Systems</p>
        </div>
    `;

    printContainer.innerHTML = html;

    // Trigger print
    document.body.classList.add('printing-report');
    
    // Small timeout to allow styles/content to settle
    setTimeout(() => {
        window.print();
        document.body.classList.remove('printing-report');
    }, 100);
}

let invoiceItems = [];
let invoiceNo = Math.floor(Math.random() * 9000) + 1000;

// Default Inventory with Stock
const defaultInventory = [
    { name: "Seagate 1TB Desktop HDD", price: 3500, stock: 15 },
    { name: "WD Blue 1TB Desktop HDD", price: 3600, stock: 10 },
    { name: "Toshiba 1TB Desktop HDD", price: 3400, stock: 12 },
    { name: "Crucial 500GB NVMe SSD", price: 2800, stock: 20 },
    { name: "Kingston 500GB NVMe SSD", price: 2900, stock: 18 },
    { name: "Samsung 1TB NVMe M.2 SSD", price: 7500, stock: 8 },
    { name: "Dell 22 inch FHD Monitor", price: 6500, stock: 5 },
    { name: "LG 24 inch IPS Monitor", price: 8500, stock: 7 },
    { name: "Samsung 27 inch Curved Monitor", price: 12000, stock: 4 },
    { name: "Acer 22 inch FHD Monitor", price: 6200, stock: 6 },
    { name: "Lenovo 24 inch IPS Monitor", price: 8200, stock: 5 },
    { name: "BenQ 27 inch Gaming Monitor", price: 13500, stock: 3 },
    { name: "Crucial 8GB DDR4 RAM", price: 1500, stock: 25 },
    { name: "Corsair 16GB DDR4 RAM", price: 3200, stock: 12 },
    { name: "Kingston 32GB DDR4 RAM", price: 6500, stock: 6 },
    { name: "Adata XPG 8GB DDR4 RAM", price: 1700, stock: 15 },
    { name: "G.Skill Trident 16GB DDR4 RAM", price: 3600, stock: 10 }
];

let inventoryList = JSON.parse(localStorage.getItem('billingInventory')) || defaultInventory;

document.addEventListener('DOMContentLoaded', () => {
    // Role-based UI restriction: Only admin can edit inventory
    const editInvBtn = document.getElementById('editInvBtn');
    const currentRole = sessionStorage.getItem('tms_role');
    if (editInvBtn && currentRole !== 'admin') {
        editInvBtn.style.display = 'none';
    }

    // Set Date & Invoice No
    const today = new Date();
    document.getElementById('displayDate').innerText = today.toLocaleDateString();
    updateDocumentType(); // Initialize prefix and type
    
    // Load dynamic dropdown
    loadInventoryDropdown();

    // Live update customer details
    document.getElementById('customerName').addEventListener('input', function(e) {
        document.getElementById('displayCustomerName').innerText = e.target.value || '---';
    });

    document.getElementById('customerPhone').addEventListener('input', function(e) {
        document.getElementById('displayCustomerPhone').innerText = e.target.value;
    });

    // Payment method live update
    document.getElementById('paymentMethod').addEventListener('change', function(e) {
        document.getElementById('displayPaymentMethod').innerText = e.target.value;
        toggleTransactionField();
    });

    // Transaction ID live update
    document.getElementById('transactionId').addEventListener('input', function(e) {
        document.getElementById('displayTransactionId').innerText = e.target.value || '---';
    });
});

function toggleTransactionField() {
    const paymentMethod = document.getElementById('paymentMethod').value;
    const transField = document.getElementById('transactionField');
    const displayTransRow = document.getElementById('displayTransactionRow');

    if (paymentMethod === 'GPay' || paymentMethod === 'Bank Transfer') {
        transField.style.display = 'block';
        displayTransRow.style.display = 'block';
    } else {
        transField.style.display = 'none';
        displayTransRow.style.display = 'none';
        document.getElementById('transactionId').value = '';
        document.getElementById('displayTransactionId').innerText = '---';
    }
}

function updateDocumentType() {
    const type = document.getElementById('documentType').value;
    const displayMode = type === 'Invoice' ? 'TAX INVOICE' : 'QUOTATION';
    const prefix = type === 'Invoice' ? 'INV' : 'QTN';
    
    document.getElementById('displayDocumentType').innerText = displayMode;
    document.getElementById('displayInvoiceNo').innerText = `${prefix}-${invoiceNo}`;
}

function addItem() {
    const nameInput = document.getElementById('itemName');
    const priceInput = document.getElementById('itemPrice');
    const qtyInput = document.getElementById('itemQty');

    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    const qty = parseInt(qtyInput.value);

    if (!name || isNaN(price) || price < 0 || isNaN(qty) || qty < 1) {
        alert('Please enter valid item details.');
        return;
    }

    const itemTotal = price * qty;
    
    invoiceItems.push({
        id: Date.now(),
        name,
        price,
        qty,
        total: itemTotal
    });

    // Clear inputs
    nameInput.value = '';
    priceInput.value = '';
    qtyInput.value = '1';
    
    nameInput.focus();
    renderTable();
}

function removeItem(id) {
    invoiceItems = invoiceItems.filter(item => item.id !== id);
    renderTable();
}

function editItem(id) {
    const itemIndex = invoiceItems.findIndex(item => item.id === id);
    if (itemIndex > -1) {
        const item = invoiceItems[itemIndex];
        
        // Populate inputs
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemPrice').value = item.price;
        document.getElementById('itemQty').value = item.qty;
        
        // Remove from array so user can save the edited version as a new item
        invoiceItems.splice(itemIndex, 1);
        renderTable();
        
        // Reset preset dropdown to reflect custom edit mode
        document.getElementById('itemPreset').value = '';
        
        // Focus the name input to continue editing
        document.getElementById('itemName').focus();
    }
}

function renderTable() {
    const tbody = document.getElementById('invoiceTableBody');
    tbody.innerHTML = '';

    let grandTotal = 0;

    invoiceItems.forEach((item, index) => {
        grandTotal += item.total;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td>₹${item.price.toFixed(2)}</td>
            <td>${item.qty}</td>
            <td>₹${item.total.toFixed(2)}</td>
            <td class="no-print">
                <button class="edit-btn" onclick="editItem(${item.id})" title="Edit Item">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="remove-btn" onclick="removeItem(${item.id})" title="Remove Item">
                    <i class="fas fa-times"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('displayTotal').innerText = grandTotal.toFixed(2);
}

function clearInvoice() {
    if (confirm('Are you sure you want to clear all items and details?')) {
        invoiceItems = [];
        renderTable();
        
        document.getElementById('customerName').value = '';
        document.getElementById('customerPhone').value = '';
        document.getElementById('displayCustomerName').innerText = '---';
        document.getElementById('displayCustomerPhone').innerText = '';
        
        document.getElementById('paymentMethod').value = 'Cash';
        document.getElementById('displayPaymentMethod').innerText = 'Cash';
        toggleTransactionField();
        
        // Generate new invoice number
        invoiceNo = Math.floor(Math.random() * 9000) + 1000;
        updateDocumentType();
    }
}

function printInvoice() {
    if (invoiceItems.length === 0) {
        alert('Please add at least one item to print the invoice.');
        return;
    }
    
    // Check if customer name exists
    const customer = document.getElementById('customerName').value.trim();
    if (!customer) {
        if(!confirm('Customer name is empty. Print anyway?')) return;
    }

    // Save before printing
    saveBill();

    // Trigger browser print
    window.print();
}

// Utility to prevent XSS in dynamic rendering
function escapeHtml(unsafe) {
    return String(unsafe)
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

/* =========================================
   INVENTORY MANAGEMENT
========================================= */

function loadInventoryDropdown() {
    const select = document.getElementById('itemPreset');
    select.innerHTML = '<option value="">-- Custom Entry --</option>';
    
    inventoryList.forEach(inv => {
        const opt = document.createElement('option');
        opt.value = inv.name;
        opt.setAttribute('data-price', inv.price);
        opt.innerText = `${inv.name} (₹${inv.price})`;
        select.appendChild(opt);
    });
}

function applyPresetItem() {
    const preset = document.getElementById('itemPreset');
    if (preset.value !== "") {
        const option = preset.options[preset.selectedIndex];
        document.getElementById('itemName').value = option.value;
        document.getElementById('itemPrice').value = option.getAttribute('data-price');
        document.getElementById('itemQty').value = 1;
    }
}

function openInventory() {
    document.getElementById('inventoryModal').style.display = 'flex';
    renderInventoryTable();
}

function closeInventory() {
    document.getElementById('inventoryModal').style.display = 'none';
}

function renderInventoryTable() {
    const tbody = document.getElementById('inventoryTableBody');
    tbody.innerHTML = '';
    
    inventoryList.forEach((inv, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="inv-name-input" value="${escapeHtml(inv.name)}" data-index="${index}"></td>
            <td><input type="number" class="inv-price-input" value="${inv.price}" min="0" data-index="${index}"></td>
            <td><input type="number" class="inv-stock-input" value="${inv.stock || 0}" min="0" data-index="${index}"></td>
            <td>
                <button class="remove-btn" onclick="removeInventoryItem(${index})" title="Remove">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function addInventoryItem() {
    const nameInput = document.getElementById('newInvName');
    const priceInput = document.getElementById('newInvPrice');
    const stockInput = document.getElementById('newInvStock');
    
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    const stock = parseInt(stockInput.value) || 0;
    
    if(!name || isNaN(price) || price < 0) {
        alert("Please enter a valid item name and price.");
        return;
    }
    
    inventoryList.push({ name, price, stock });
    nameInput.value = '';
    priceInput.value = '';
    stockInput.value = '';
    
    renderInventoryTable();
}

function removeInventoryItem(index) {
    if(confirm('Remove this item from inventory?')) {
        inventoryList.splice(index, 1);
        renderInventoryTable();
    }
}

function saveInventory() {
    // Read all inputs from the table
    const nameInputs = document.querySelectorAll('.inv-name-input');
    const priceInputs = document.querySelectorAll('.inv-price-input');
    const stockInputs = document.querySelectorAll('.inv-stock-input');
    
    const updatedList = [];
    
    for(let i = 0; i < nameInputs.length; i++) {
        const name = nameInputs[i].value.trim();
        const price = parseFloat(priceInputs[i].value);
        const stock = parseInt(stockInputs[i].value) || 0;
        
        if(name && !isNaN(price) && price >= 0) {
            updatedList.push({ name, price, stock });
        }
    }
    
    inventoryList = updatedList;
    localStorage.setItem('billingInventory', JSON.stringify(inventoryList));
    
    loadInventoryDropdown();
    closeInventory();
}
