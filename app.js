// Global Variables and Configuration
let currentUser = null;
let requests = JSON.parse(localStorage.getItem('almohaisani_requests')) || [];
let users = JSON.parse(localStorage.getItem('almohaisani_users')) || [];
let requestCounter = parseInt(localStorage.getItem('almohaisani_counter')) || 1001;
let emergencyTimers = {};
let charts = {};

// System Configuration
const systemConfig = {
  roles: {
    manager: { label: 'مسؤول', level: 5, dashboard: 'executive' },
    admin: { label: 'مدير نظام', level: 4, dashboard: 'admin' },
    supervisor: { label: 'مشرف فريق', level: 3, dashboard: 'supervisor' },
    employee: { label: 'موظف', level: 2, dashboard: 'employee' },
    agent: { label: 'خدمة عملاء', level: 1, dashboard: 'simple' }
  },
  departments: {
    emergency: { name: 'الطوارئ', color: '#dc3545', icon: '🚨' },
    complaint: { name: 'الشكاوى', color: '#ffc107', icon: '📝' },
    request: { name: 'الطلبات', color: '#0d6efd', icon: '📋' },
    inquiry: { name: 'الاستفسارات', color: '#198754', icon: '❓' }
  },
  delaySettings: JSON.parse(localStorage.getItem('almohaisani_delay_settings')) || {
    emergency: { value: 5, unit: 'minutes' },
    complaint: { value: 2, unit: 'hours' },
    request: { value: 1, unit: 'days' },
    inquiry: { value: 4, unit: 'hours' }
  }
};

// Initialize default users if none exist
function initializeDefaultUsers() {
  if (users.length === 0) {
    users = [
      {
        id: 1,
        username: 'admin',
        password: 'admin123',
        fullName: 'مدير النظام',
        role: 'admin',
        departments: ['emergency', 'complaint', 'request', 'inquiry'],
        lastActivity: new Date().toISOString(),
        active: true
      },
      {
        id: 2,
        username: 'manager',
        password: 'manager123',
        fullName: 'المسؤول العام',
        role: 'manager',
        departments: ['emergency', 'complaint', 'request', 'inquiry'],
        lastActivity: new Date().toISOString(),
        active: true
      }
    ];
    localStorage.setItem('almohaisani_users', JSON.stringify(users));
  }
}

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
  console.log('Application initializing...');
  initializeDefaultUsers();
  checkAuthStatus();
  setupEventListeners();
});

// DOM Elements
function getDOMElements() {
  return {
    loginScreen: document.getElementById('loginScreen'),
    mainApp: document.getElementById('mainApp'),
    loginForm: document.getElementById('loginForm'),
    logoutBtn: document.getElementById('logoutBtn'),
    currentUserName: document.getElementById('currentUserName'),
    currentUserRole: document.getElementById('currentUserRole')
  };
}

// Authentication Functions
function checkAuthStatus() {
  console.log('Checking auth status...');
  const savedUser = localStorage.getItem('almohaisani_current_user');
  if (savedUser) {
    try {
      currentUser = JSON.parse(savedUser);
      console.log('Found saved user:', currentUser.username);
      showMainApp();
    } catch (e) {
      console.error('Error parsing saved user:', e);
      localStorage.removeItem('almohaisani_current_user');
      showLoginScreen();
    }
  } else {
    console.log('No saved user found');
    showLoginScreen();
  }
}

function showLoginScreen() {
  console.log('Showing login screen');
  const elements = getDOMElements();
  if (elements.loginScreen) elements.loginScreen.classList.remove('hidden');
  if (elements.mainApp) elements.mainApp.classList.add('hidden');
}

function showMainApp() {
  console.log('Showing main app');
  const elements = getDOMElements();
  if (elements.loginScreen) elements.loginScreen.classList.add('hidden');
  if (elements.mainApp) elements.mainApp.classList.remove('hidden');
  
  setTimeout(() => {
    updateUserInterface();
    loadDashboard();
    initializeCharts();
  }, 100);
}

function handleLogin(username, password) {
  console.log('Attempting login for:', username);
  console.log('Available users:', users.map(u => ({ username: u.username, active: u.active })));
  
  const user = users.find(u => u.username === username && u.password === password && u.active);
  
  if (user) {
    console.log('Login successful for:', user.username);
    currentUser = user;
    user.lastActivity = new Date().toISOString();
    localStorage.setItem('almohaisani_current_user', JSON.stringify(user));
    localStorage.setItem('almohaisani_users', JSON.stringify(users));
    showMainApp();
    return true;
  } else {
    console.log('Login failed - user not found or invalid credentials');
    return false;
  }
}

function logout() {
  console.log('Logging out');
  currentUser = null;
  localStorage.removeItem('almohaisani_current_user');
  showLoginScreen();
}

// Event Listeners Setup
function setupEventListeners() {
  console.log('Setting up event listeners...');

  // Login form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
      console.log('Login form submitted');
      e.preventDefault();
      
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value.trim();
      
      console.log('Login attempt with username:', username);
      
      if (!username || !password) {
        alert('يرجى إدخال اسم المستخدم وكلمة المرور');
        return;
      }
      
      if (handleLogin(username, password)) {
        console.log('Login successful, redirecting...');
      } else {
        alert('اسم المستخدم أو كلمة المرور غير صحيحة');
      }
    });
  } else {
    console.error('Login form not found!');
  }

  // Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  // Navigation tabs
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const tabId = this.dataset.tab;
      switchTab(tabId);
    });
  });

  // Request form
  const requestForm = document.getElementById('requestForm');
  if (requestForm) {
    requestForm.addEventListener('submit', handleRequestSubmit);
  }

  const resetFormBtn = document.getElementById('resetForm');
  if (resetFormBtn) {
    resetFormBtn.addEventListener('click', resetRequestForm);
  }

  // Search functionality
  const searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', performSearch);
  }

  const clearSearchBtn = document.getElementById('clearSearch');
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', clearSearch);
  }

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') performSearch();
    });
  }

  // User management
  const addUserBtn = document.getElementById('addUserBtn');
  if (addUserBtn) {
    addUserBtn.addEventListener('click', showAddUserModal);
  }

  const closeAddUserModalBtn = document.getElementById('closeAddUserModal');
  if (closeAddUserModalBtn) {
    closeAddUserModalBtn.addEventListener('click', hideAddUserModal);
  }

  const addUserForm = document.getElementById('addUserForm');
  if (addUserForm) {
    addUserForm.addEventListener('submit', handleAddUser);
  }

  const addDeptToUserBtn = document.getElementById('addDepartmentToUser');
  if (addDeptToUserBtn) {
    addDeptToUserBtn.addEventListener('click', addDepartmentSelection);
  }

  // Chart time filter
  const chartTimeFilter = document.getElementById('chartTimeFilter');
  if (chartTimeFilter) {
    chartTimeFilter.addEventListener('change', function() {
      const customDate = document.getElementById('customDateRange');
      if (customDate) {
        if (this.value === 'custom') {
          customDate.classList.remove('hidden');
        } else {
          customDate.classList.add('hidden');
        }
      }
      updateCharts();
    });
  }

  // Export functionality
  const exportExcelBtn = document.getElementById('exportExcelBtn');
  if (exportExcelBtn) {
    exportExcelBtn.addEventListener('click', exportToExcel);
  }

  const exportRequestsBtn = document.getElementById('exportRequestsBtn');
  if (exportRequestsBtn) {
    exportRequestsBtn.addEventListener('click', exportRequestsToExcel);
  }

  const printRequestsBtn = document.getElementById('printRequestsBtn');
  if (printRequestsBtn) {
    printRequestsBtn.addEventListener('click', printRequests);
  }

  // Modal close handlers
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', function() {
      const modal = this.closest('.modal');
      if (modal) modal.classList.add('hidden');
    });
  });

  // Modal backdrop clicks
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', function(e) {
      if (e.target === this || e.target.classList.contains('modal-backdrop')) {
        this.classList.add('hidden');
      }
    });
  });
}

// User Interface Updates
function updateUserInterface() {
  if (!currentUser) return;

  console.log('Updating UI for user:', currentUser.username);

  const currentUserName = document.getElementById('currentUserName');
  const currentUserRole = document.getElementById('currentUserRole');
  
  if (currentUserName) currentUserName.textContent = currentUser.fullName;
  if (currentUserRole) currentUserRole.textContent = systemConfig.roles[currentUser.role].label;

  // Show/hide admin-only elements
  const adminElements = document.querySelectorAll('.admin-only');
  adminElements.forEach(el => {
    if (currentUser.role === 'admin' || currentUser.role === 'manager') {
      el.style.display = '';
    } else {
      el.style.display = 'none';
    }
  });

  // Configure dashboard based on role
  const personalStats = document.getElementById('personalStats');
  const overallStats = document.getElementById('overallStats');
  const personalChart = document.getElementById('personalChart');

  if (currentUser.role === 'manager' || currentUser.role === 'admin') {
    if (personalStats) personalStats.style.display = 'block';
    if (overallStats) overallStats.style.display = 'block';
    if (personalChart) personalChart.classList.remove('hidden');
  } else {
    if (personalStats) personalStats.style.display = 'block';
    if (overallStats) overallStats.style.display = 'none';
    if (personalChart) personalChart.classList.remove('hidden');
  }
}

// Tab Navigation
function switchTab(tabId) {
  console.log('Switching to tab:', tabId);
  
  // Update navigation
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  const activeBtn = document.querySelector(`[data-tab="${tabId}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  // Update content
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  const activeContent = document.getElementById(`${tabId}Tab`);
  if (activeContent) activeContent.classList.add('active');

  // Load specific tab data
  switch(tabId) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'requests':
      loadRequests();
      break;
    case 'users':
      loadUsers();
      break;
    case 'departments':
      loadDepartments();
      break;
    case 'settings':
      loadSettings();
      break;
  }
}

// Dashboard Functions
function loadDashboard() {
  console.log('Loading dashboard...');
  updateStatistics();
  updateCharts();
  checkEmergencyAlerts();
}

function updateStatistics() {
  if (!currentUser) return;

  // Personal statistics
  const myRequests = requests.filter(r => r.assignedTo === currentUser.id);
  const mySolved = myRequests.filter(r => r.status === 'resolved');
  const myPending = myRequests.filter(r => r.status === 'pending');
  const performanceRate = myRequests.length ? Math.round((mySolved.length / myRequests.length) * 100) : 0;

  const myAssignedEl = document.getElementById('myAssignedRequests');
  const mySolvedEl = document.getElementById('mySolvedRequests');
  const myPendingEl = document.getElementById('myPendingRequests');
  const myPerformanceEl = document.getElementById('myPerformanceRate');

  if (myAssignedEl) myAssignedEl.textContent = myRequests.length;
  if (mySolvedEl) mySolvedEl.textContent = mySolved.length;
  if (myPendingEl) myPendingEl.textContent = myPending.length;
  if (myPerformanceEl) myPerformanceEl.textContent = `${performanceRate}%`;

  // Overall statistics (for managers)
  if (currentUser.role === 'manager' || currentUser.role === 'admin') {
    const total = requests.length;
    const emergency = requests.filter(r => r.type === 'emergency').length;
    const complaint = requests.filter(r => r.type === 'complaint').length;
    const inquiry = requests.filter(r => r.type === 'inquiry').length;

    const totalEl = document.getElementById('totalRequests');
    const urgentEl = document.getElementById('urgentRequests');
    const complaintEl = document.getElementById('complaintRequests');
    const inquiryEl = document.getElementById('inquiryRequests');

    if (totalEl) totalEl.textContent = total;
    if (urgentEl) urgentEl.textContent = emergency;
    if (complaintEl) complaintEl.textContent = complaint;
    if (inquiryEl) inquiryEl.textContent = inquiry;
  }
}

function checkEmergencyAlerts() {
  const emergencyRequests = requests.filter(r => r.type === 'emergency' && r.status !== 'resolved');
  const alertsContainer = document.getElementById('emergencyAlerts');
  const alertText = document.getElementById('emergencyAlertText');

  if (emergencyRequests.length > 0 && alertsContainer && alertText) {
    const overdueCount = emergencyRequests.filter(r => isRequestOverdue(r)).length;
    if (overdueCount > 0) {
      alertText.textContent = `تحذير: يوجد ${overdueCount} طلب طوارئ متأخر!`;
      alertsContainer.classList.remove('hidden');
    } else {
      alertsContainer.classList.add('hidden');
    }
  } else if (alertsContainer) {
    alertsContainer.classList.add('hidden');
  }
}

function isRequestOverdue(request) {
  const delayConfig = systemConfig.delaySettings[request.type];
  if (!delayConfig) return false;

  const requestTime = new Date(request.timestamp);
  const now = new Date();
  const diffMs = now - requestTime;

  let thresholdMs;
  switch(delayConfig.unit) {
    case 'minutes':
      thresholdMs = delayConfig.value * 60 * 1000;
      break;
    case 'hours':
      thresholdMs = delayConfig.value * 60 * 60 * 1000;
      break;
    case 'days':
      thresholdMs = delayConfig.value * 24 * 60 * 60 * 1000;
      break;
    default:
      return false;
  }

  return diffMs > thresholdMs;
}

// Request Management Functions
function handleRequestSubmit(e) {
  e.preventDefault();

  if (!currentUser) {
    alert('يرجى تسجيل الدخول أولاً');
    return;
  }

  const requestData = {
    id: requestCounter++,
    number: `REQ-${String(requestCounter - 1).padStart(4, '0')}`,
    customerMobile: document.getElementById('customerMobile').value,
    customerName: document.getElementById('customerName').value,
    businessName: document.getElementById('businessName').value,
    customerLocation: document.getElementById('customerLocation').value,
    type: document.getElementById('requestType').value,
    priority: document.getElementById('priority').value,
    description: document.getElementById('description').value,
    status: 'pending',
    createdBy: currentUser.id,
    createdByName: currentUser.fullName,
    assignedTo: null,
    timestamp: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  };

  requests.unshift(requestData);
  localStorage.setItem('almohaisani_requests', JSON.stringify(requests));
  localStorage.setItem('almohaisani_counter', requestCounter);

  alert(`تم إنشاء الطلب رقم ${requestData.number} بنجاح`);
  resetRequestForm();
  updateStatistics();
  if (document.getElementById('requestsTab').classList.contains('active')) {
    loadRequests();
  }
}

function resetRequestForm() {
  const form = document.getElementById('requestForm');
  if (form) form.reset();
}

function loadRequests() {
  const tbody = document.getElementById('requestsTableBody');
  const noRequestsMsg = document.getElementById('noRequestsMessage');

  if (!tbody || !noRequestsMsg) return;

  if (requests.length === 0) {
    tbody.innerHTML = '';
    noRequestsMsg.classList.remove('hidden');
    return;
  }

  noRequestsMsg.classList.add('hidden');
  
  // Filter requests based on user role and departments
  let displayRequests = requests;
  if (currentUser && currentUser.role !== 'manager' && currentUser.role !== 'admin') {
    displayRequests = requests.filter(r => 
      currentUser.departments.includes(r.type) || r.assignedTo === currentUser.id
    );
  }

  tbody.innerHTML = displayRequests.map(request => {
    const typeConfig = systemConfig.departments[request.type];
    return `
      <tr>
        <td><strong>${request.number}</strong></td>
        <td>${request.customerName}</td>
        <td>${request.customerMobile}</td>
        <td><span class="request-status ${request.type}">${typeConfig ? typeConfig.name : request.type}</span></td>
        <td><span class="priority-badge ${request.priority}">${getPriorityLabel(request.priority)}</span></td>
        <td><span class="status-badge ${request.status}">${getStatusLabel(request.status)}</span></td>
        <td>${formatDate(request.timestamp)}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-action btn-view" onclick="viewRequest(${request.id})">عرض</button>
            ${request.type === 'emergency' ? `<button class="btn-action btn-timer" onclick="startEmergencyTimer(${request.id})">موقت</button>` : ''}
            <button class="btn-action btn-edit" onclick="editRequest(${request.id})">تعديل</button>
            ${canDeleteRequest(request) ? `<button class="btn-action btn-delete" onclick="deleteRequest(${request.id})">حذف</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function performSearch() {
  const searchType = document.getElementById('searchType');
  const searchInput = document.getElementById('searchInput');
  const filterType = document.getElementById('filterType');

  if (!searchType || !searchInput || !filterType) return;

  const searchTypeValue = searchType.value;
  const searchTerm = searchInput.value.trim().toLowerCase();
  const filterTypeValue = filterType.value;

  if (!searchTerm) {
    loadRequests();
    return;
  }

  let filteredRequests = requests;

  // Apply type filter
  if (filterTypeValue !== 'all') {
    filteredRequests = filteredRequests.filter(r => r.type === filterTypeValue);
  }

  // Apply search filter
  switch(searchTypeValue) {
    case 'requestNumber':
      filteredRequests = filteredRequests.filter(r => 
        r.number.toLowerCase().includes(searchTerm)
      );
      break;
    case 'mobile':
      filteredRequests = filteredRequests.filter(r => 
        r.customerMobile.includes(searchTerm)
      );
      break;
    case 'name':
      filteredRequests = filteredRequests.filter(r => 
        r.customerName.toLowerCase().includes(searchTerm)
      );
      break;
  }

  displayFilteredRequests(filteredRequests);
}

function clearSearch() {
  const searchInput = document.getElementById('searchInput');
  const filterType = document.getElementById('filterType');
  
  if (searchInput) searchInput.value = '';
  if (filterType) filterType.value = 'all';
  
  loadRequests();
}

function displayFilteredRequests(filteredRequests) {
  const tbody = document.getElementById('requestsTableBody');
  const noRequestsMsg = document.getElementById('noRequestsMessage');

  if (!tbody || !noRequestsMsg) return;

  if (filteredRequests.length === 0) {
    tbody.innerHTML = '';
    noRequestsMsg.classList.remove('hidden');
    return;
  }

  noRequestsMsg.classList.add('hidden');
  tbody.innerHTML = filteredRequests.map(request => {
    const typeConfig = systemConfig.departments[request.type];
    return `
      <tr>
        <td><strong>${request.number}</strong></td>
        <td>${request.customerName}</td>
        <td>${request.customerMobile}</td>
        <td><span class="request-status ${request.type}">${typeConfig ? typeConfig.name : request.type}</span></td>
        <td><span class="priority-badge ${request.priority}">${getPriorityLabel(request.priority)}</span></td>
        <td><span class="status-badge ${request.status}">${getStatusLabel(request.status)}</span></td>
        <td>${formatDate(request.timestamp)}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-action btn-view" onclick="viewRequest(${request.id})">عرض</button>
            ${request.type === 'emergency' ? `<button class="btn-action btn-timer" onclick="startEmergencyTimer(${request.id})">موقت</button>` : ''}
            <button class="btn-action btn-edit" onclick="editRequest(${request.id})">تعديل</button>
            ${canDeleteRequest(request) ? `<button class="btn-action btn-delete" onclick="deleteRequest(${request.id})">حذف</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Request Action Functions
function viewRequest(requestId) {
  const request = requests.find(r => r.id === requestId);
  if (!request) return;

  const modal = document.getElementById('requestModal');
  const title = document.getElementById('requestModalTitle');
  const body = document.getElementById('requestModalBody');

  if (!modal || !title || !body) return;

  title.textContent = `تفاصيل الطلب ${request.number}`;
  body.innerHTML = `
    <div class="request-details">
      <div class="detail-row">
        <strong>رقم الطلب:</strong> ${request.number}
      </div>
      <div class="detail-row">
        <strong>اسم الشخص:</strong> ${request.customerName}
      </div>
      <div class="detail-row">
        <strong>رقم الجوال:</strong> ${request.customerMobile}
      </div>
      <div class="detail-row">
        <strong>اسم العمل:</strong> ${request.businessName}
      </div>
      <div class="detail-row">
        <strong>الموقع:</strong> ${request.customerLocation}
      </div>
      <div class="detail-row">
        <strong>نوع الطلب:</strong> <span class="request-status ${request.type}">${systemConfig.departments[request.type] ? systemConfig.departments[request.type].name : request.type}</span>
      </div>
      <div class="detail-row">
        <strong>الأولوية:</strong> <span class="priority-badge ${request.priority}">${getPriorityLabel(request.priority)}</span>
      </div>
      <div class="detail-row">
        <strong>الحالة:</strong> <span class="status-badge ${request.status}">${getStatusLabel(request.status)}</span>
      </div>
      <div class="detail-row">
        <strong>الوصف:</strong> ${request.description}
      </div>
      <div class="detail-row">
        <strong>تاريخ الإنشاء:</strong> ${formatDateTime(request.timestamp)}
      </div>
      <div class="detail-row">
        <strong>أنشأ بواسطة:</strong> ${request.createdByName}
      </div>
      ${request.assignedTo ? `
      <div class="detail-row">
        <strong>مسند إلى:</strong> ${getUserName(request.assignedTo)}
      </div>` : ''}
    </div>
  `;

  modal.classList.remove('hidden');
}

function startEmergencyTimer(requestId) {
  const request = requests.find(r => r.id === requestId);
  if (!request || request.type !== 'emergency') return;

  const modal = document.getElementById('emergencyTimerModal');
  const body = document.getElementById('emergencyModalBody');
  const timerDisplay = document.getElementById('emergencyTimer');

  if (!modal || !body || !timerDisplay) return;

  body.innerHTML = `
    <div class="emergency-details">
      <h4>${request.number} - ${request.customerName}</h4>
      <p><strong>الوصف:</strong> ${request.description}</p>
      <p><strong>رقم الجوال:</strong> ${request.customerMobile}</p>
      <p><strong>الموقع:</strong> ${request.customerLocation}</p>
    </div>
  `;

  // Start timer
  const startTime = Date.now();
  emergencyTimers[requestId] = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const hours = Math.floor(elapsed / 3600000);
    const minutes = Math.floor((elapsed % 3600000) / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    
    timerDisplay.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, 1000);

  modal.classList.remove('hidden');

  // Handle resolve button
  const resolveBtn = document.getElementById('resolveEmergency');
  if (resolveBtn) {
    resolveBtn.onclick = () => {
      if (emergencyTimers[requestId]) {
        clearInterval(emergencyTimers[requestId]);
        delete emergencyTimers[requestId];
      }
      
      // Update request status
      request.status = 'resolved';
      request.resolvedAt = new Date().toISOString();
      request.resolvedBy = currentUser.id;
      localStorage.setItem('almohaisani_requests', JSON.stringify(requests));
      
      modal.classList.add('hidden');
      loadRequests();
      updateStatistics();
      alert('تم حل طلب الطوارئ بنجاح');
    };
  }

  // Handle close button
  const closeBtn = document.getElementById('closeEmergencyModal');
  if (closeBtn) {
    closeBtn.onclick = () => {
      if (emergencyTimers[requestId]) {
        clearInterval(emergencyTimers[requestId]);
        delete emergencyTimers[requestId];
      }
      modal.classList.add('hidden');
    };
  }
}

// User Management Functions
function loadUsers() {
  const tbody = document.getElementById('usersTableBody');
  if (!tbody) return;
  
  tbody.innerHTML = users.map(user => `
    <tr>
      <td>${user.username}</td>
      <td>${user.fullName}</td>
      <td><span class="role-badge ${user.role}">${systemConfig.roles[user.role] ? systemConfig.roles[user.role].label : user.role}</span></td>
      <td>${user.departments.map(d => systemConfig.departments[d] ? systemConfig.departments[d].name : d).join(', ')}</td>
      <td>${formatDate(user.lastActivity)}</td>
      <td>
        <div class="action-buttons">
          <button class="btn-action btn-edit" onclick="editUser(${user.id})">تعديل</button>
          ${user.id !== currentUser.id ? `<button class="btn-action btn-delete" onclick="deleteUser(${user.id})">حذف</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function showAddUserModal() {
  const modal = document.getElementById('addUserModal');
  const departmentsSelection = document.getElementById('departmentsSelection');
  
  if (!modal || !departmentsSelection) return;
  
  // Clear previous selections
  departmentsSelection.innerHTML = '';
  
  modal.classList.remove('hidden');
}

function hideAddUserModal() {
  const modal = document.getElementById('addUserModal');
  const form = document.getElementById('addUserForm');
  
  if (modal) modal.classList.add('hidden');
  if (form) form.reset();
}

function addDepartmentSelection() {
  const selection = document.getElementById('departmentsSelection');
  if (!selection) return;

  const select = document.createElement('select');
  select.className = 'form-control department-select';
  select.innerHTML = `
    <option value="">اختر قسم</option>
    ${Object.entries(systemConfig.departments).map(([key, dept]) => 
      `<option value="${key}">${dept.name}</option>`
    ).join('')}
  `;

  const wrapper = document.createElement('div');
  wrapper.className = 'selected-department';
  wrapper.appendChild(select);
  
  const removeBtn = document.createElement('button');
  removeBtn.textContent = '×';
  removeBtn.className = 'remove-department';
  removeBtn.type = 'button';
  removeBtn.onclick = () => wrapper.remove();
  
  wrapper.appendChild(removeBtn);
  selection.appendChild(wrapper);
}

function handleAddUser(e) {
  e.preventDefault();

  const username = document.getElementById('newUsername').value;
  const password = document.getElementById('newPassword').value;
  const fullName = document.getElementById('newFullName').value;
  const role = document.getElementById('newUserRole').value;
  
  // Get selected departments
  const departmentSelects = document.querySelectorAll('.department-select');
  const departments = Array.from(departmentSelects)
    .map(select => select.value)
    .filter(value => value);

  // Validation
  if (users.find(u => u.username === username)) {
    alert('اسم المستخدم موجود بالفعل');
    return;
  }

  const newUser = {
    id: Date.now(),
    username,
    password,
    fullName,
    role,
    departments,
    lastActivity: new Date().toISOString(),
    active: true
  };

  users.push(newUser);
  localStorage.setItem('almohaisani_users', JSON.stringify(users));
  
  hideAddUserModal();
  loadUsers();
  alert('تم إضافة المستخدم بنجاح');
}

// Department Management Functions
function loadDepartments() {
  const container = document.getElementById('departmentsGrid');
  if (!container) return;
  
  container.innerHTML = Object.entries(systemConfig.departments).map(([key, dept]) => `
    <div class="department-card">
      <div class="department-header">
        <div class="department-name">${dept.name}</div>
        <div class="department-icon">${dept.icon}</div>
      </div>
      <div class="department-stats">
        <p>الطلبات النشطة: ${requests.filter(r => r.type === key && r.status !== 'resolved').length}</p>
        <p>إجمالي الطلبات: ${requests.filter(r => r.type === key).length}</p>
      </div>
      <div class="department-actions">
        <button class="btn btn--outline btn--sm" onclick="editDepartment('${key}')">تعديل</button>
      </div>
    </div>
  `).join('');
}

// Settings Functions
function loadSettings() {
  const delaySettings = document.getElementById('delaySettings');
  if (!delaySettings) return;
  
  delaySettings.innerHTML = Object.entries(systemConfig.delaySettings).map(([key, setting]) => `
    <div class="delay-setting-item">
      <label>${systemConfig.departments[key] ? systemConfig.departments[key].name : key}</label>
      <input type="number" value="${setting.value}" min="1" 
             onchange="updateDelaySetting('${key}', 'value', this.value)">
      <select onchange="updateDelaySetting('${key}', 'unit', this.value)">
        <option value="minutes" ${setting.unit === 'minutes' ? 'selected' : ''}>دقائق</option>
        <option value="hours" ${setting.unit === 'hours' ? 'selected' : ''}>ساعات</option>
        <option value="days" ${setting.unit === 'days' ? 'selected' : ''}>أيام</option>
      </select>
    </div>
  `).join('');
}

function updateDelaySetting(type, property, value) {
  systemConfig.delaySettings[type][property] = property === 'value' ? parseInt(value) : value;
  localStorage.setItem('almohaisani_delay_settings', JSON.stringify(systemConfig.delaySettings));
}

// Chart Functions
function initializeCharts() {
  // Only initialize if Chart.js is loaded
  if (typeof Chart === 'undefined') {
    console.log('Chart.js not loaded, skipping chart initialization');
    return;
  }

  // Requests overview chart
  const ctx1 = document.getElementById('requestsChart');
  if (ctx1) {
    charts.requests = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: ['طوارئ', 'شكاوى', 'طلبات', 'استفسارات'],
        datasets: [{
          data: [0, 0, 0, 0],
          backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'توزيع الطلبات حسب النوع'
          }
        }
      }
    });
  }

  // Personal performance chart
  const ctx2 = document.getElementById('personalPerformanceChart');
  if (ctx2) {
    charts.personal = new Chart(ctx2, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'الطلبات المحلولة',
          data: [],
          borderColor: '#1FB8CD',
          backgroundColor: 'rgba(31, 184, 205, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'أدائي الشخصي'
          }
        }
      }
    });
  }
}

function updateCharts() {
  if (typeof Chart === 'undefined') return;

  const timeFilter = document.getElementById('chartTimeFilter');
  if (!timeFilter) return;

  let filteredRequests = getFilteredRequestsByTime(timeFilter.value);

  // Update requests chart
  if (charts.requests) {
    const emergency = filteredRequests.filter(r => r.type === 'emergency').length;
    const complaint = filteredRequests.filter(r => r.type === 'complaint').length;
    const request = filteredRequests.filter(r => r.type === 'request').length;
    const inquiry = filteredRequests.filter(r => r.type === 'inquiry').length;

    charts.requests.data.datasets[0].data = [emergency, complaint, request, inquiry];
    charts.requests.update();
  }

  // Update personal performance chart
  if (charts.personal && currentUser) {
    const myRequests = filteredRequests.filter(r => r.assignedTo === currentUser.id);
    const dailyData = getDailyPerformanceData(myRequests);
    
    charts.personal.data.labels = dailyData.labels;
    charts.personal.data.datasets[0].data = dailyData.data;
    charts.personal.update();
  }
}

function getFilteredRequestsByTime(timeFilter) {
  const now = new Date();
  let startDate;

  switch(timeFilter) {
    case '24h':
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case 'custom':
      const dateFrom = document.getElementById('dateFrom');
      const dateTo = document.getElementById('dateTo');
      if (dateFrom && dateTo && dateFrom.value && dateTo.value) {
        return requests.filter(r => {
          const requestDate = new Date(r.timestamp).toISOString().split('T')[0];
          return requestDate >= dateFrom.value && requestDate <= dateTo.value;
        });
      }
      return requests;
    default:
      return requests;
  }

  return requests.filter(r => new Date(r.timestamp) >= startDate);
}

function getDailyPerformanceData(requests) {
  const dailyStats = {};
  const labels = [];
  const data = [];

  requests.forEach(request => {
    const date = new Date(request.timestamp).toISOString().split('T')[0];
    if (!dailyStats[date]) {
      dailyStats[date] = { total: 0, resolved: 0 };
    }
    dailyStats[date].total++;
    if (request.status === 'resolved') {
      dailyStats[date].resolved++;
    }
  });

  Object.keys(dailyStats).sort().forEach(date => {
    labels.push(formatDate(date));
    data.push(dailyStats[date].resolved);
  });

  return { labels, data };
}

// Export Functions
function exportToExcel() {
  const data = [
    ['رقم الطلب', 'اسم الشخص', 'رقم الجوال', 'اسم العمل', 'الموقع', 'النوع', 'الأولوية', 'الحالة', 'التاريخ', 'المنشئ'],
    ...requests.map(r => [
      r.number,
      r.customerName,
      r.customerMobile,
      r.businessName,
      r.customerLocation,
      systemConfig.departments[r.type] ? systemConfig.departments[r.type].name : r.type,
      getPriorityLabel(r.priority),
      getStatusLabel(r.status),
      formatDateTime(r.timestamp),
      r.createdByName
    ])
  ];

  const csvContent = data.map(row => row.join(',')).join('\n');
  downloadCSV(csvContent, 'almohaisani_requests.csv');
}

function exportRequestsToExcel() {
  exportToExcel();
}

function printRequests() {
  window.print();
}

function downloadCSV(content, filename) {
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Utility Functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ar-SA');
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  return `${date.toLocaleDateString('ar-SA')} ${date.toLocaleTimeString('ar-SA')}`;
}

function getPriorityLabel(priority) {
  const labels = {
    high: 'عالية',
    medium: 'متوسطة',
    low: 'منخفضة'
  };
  return labels[priority] || priority;
}

function getStatusLabel(status) {
  const labels = {
    pending: 'معلق',
    in_progress: 'قيد المعالجة',
    resolved: 'محلول',
    cancelled: 'ملغي'
  };
  return labels[status] || status;
}

function getUserName(userId) {
  const user = users.find(u => u.id === userId);
  return user ? user.fullName : 'غير محدد';
}

function canDeleteRequest(request) {
  return currentUser && (currentUser.role === 'admin' || currentUser.role === 'manager' || request.createdBy === currentUser.id);
}

// Global function declarations for onclick handlers
window.viewRequest = viewRequest;
window.editRequest = (id) => console.log('Edit request:', id);
window.deleteRequest = (id) => {
  if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
    requests = requests.filter(r => r.id !== id);
    localStorage.setItem('almohaisani_requests', JSON.stringify(requests));
    loadRequests();
    updateStatistics();
  }
};
window.startEmergencyTimer = startEmergencyTimer;
window.editUser = (id) => console.log('Edit user:', id);
window.deleteUser = (id) => {
  if (confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
    users = users.filter(u => u.id !== id);
    localStorage.setItem('almohaisani_users', JSON.stringify(users));
    loadUsers();
  }
};
window.editDepartment = (key) => console.log('Edit department:', key);
window.updateDelaySetting = updateDelaySetting;