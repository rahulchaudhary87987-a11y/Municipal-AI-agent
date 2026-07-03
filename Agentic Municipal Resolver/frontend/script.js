// ═══════════════════════════════════════════════════════
//   AGENTIC MUNICIPAL RESOLVER — Frontend Script
//   Features: AI classify, Camera capture, GPS detection
//   Auth: User & Department login system
// ═══════════════════════════════════════════════════════

const API_BASE    = 'http://localhost:3000/api';
let classifyTimer  = null;
let cameraStream   = null;
let facingMode     = 'environment';
let capturedBlob   = null;

// ─── Auth State ──────────────────────────────────────────────────────────────
let currentUser = null;
let authToken   = localStorage.getItem('authToken') || null;

function getAuthHeaders() {
  return authToken ? { 'Authorization': `Bearer ${authToken}` } : {};
}

function updateAuthUI() {
  const navAuth = document.getElementById('nav-auth');
  if (!navAuth) return;

  if (currentUser) {
    const roleLabel = currentUser.role === 'department' ? 'DEPT' : 'USER';
    navAuth.innerHTML = `
      <div class="user-badge">
        <span>${escapeHtml(currentUser.name)}</span>
        <span class="role-tag">${roleLabel}</span>
        <a href="#" onclick="logout()" style="color:var(--text-muted);margin-left:4px;font-size:11px">Logout</a>
      </div>
    `;
  } else {
    navAuth.innerHTML = `<a href="#" onclick="showAuthModal()" id="nav-login">🔐 Login</a>`;
  }
}

async function checkAuth() {
  if (!authToken) {
    currentUser = null;
    updateAuthUI();
    return;
  }
  try {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getAuthHeaders() });
    const json = await res.json();
    if (json.success) {
      currentUser = json.user;
    } else {
      currentUser = null;
      authToken = null;
      localStorage.removeItem('authToken');
    }
  } catch {
    currentUser = null;
  }
  updateAuthUI();
}

// ─── Auth Modal ──────────────────────────────────────────────────────────────
function showAuthModal() {
  document.getElementById('auth-modal').classList.add('active');
  showLoginForm();
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.remove('active');
}

function showLoginForm() {
  document.getElementById('auth-login-form').style.display = 'block';
  document.getElementById('auth-register-form').style.display = 'none';
  document.getElementById('auth-modal-title').textContent = '🔐 Login';
}

function showRegisterForm() {
  document.getElementById('auth-login-form').style.display = 'none';
  document.getElementById('auth-register-form').style.display = 'block';
  document.getElementById('auth-modal-title').textContent = '📝 Register';
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) return showToast('error', 'Required', 'Email and password are required.');

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const json = await res.json();

    if (json.success) {
      authToken = json.token;
      currentUser = json.user;
      localStorage.setItem('authToken', authToken);
      updateAuthUI();
      closeAuthModal();
      showToast('success', 'Welcome!', `Logged in as ${currentUser.name}`);
      if (currentUser.role === 'department') showPage('dashboard');
      else showPage('home');
    } else {
      showToast('error', 'Login Failed', json.message);
    }
  } catch {
    showToast('error', 'Error', 'Could not connect to server.');
  }
}

async function register() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  if (!name || !email || !password) return showToast('error', 'Required', 'All fields are required.');
  if (password.length < 6) return showToast('error', 'Too Short', 'Password must be at least 6 characters.');

  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role: 'user' })
    });
    const json = await res.json();

    if (json.success) {
      authToken = json.token;
      currentUser = json.user;
      localStorage.setItem('authToken', authToken);
      updateAuthUI();
      closeAuthModal();
      showToast('success', 'Welcome!', `Account created for ${currentUser.name}`);
      showPage('home');
    } else {
      showToast('error', 'Registration Failed', json.message);
    }
  } catch {
    showToast('error', 'Error', 'Could not connect to server.');
  }
}

function logout() {
  currentUser = null;
  authToken = null;
  localStorage.removeItem('authToken');
  updateAuthUI();
  showToast('info', 'Logged Out', 'See you soon!');
  showPage('home');
  return false;
}

// ─── Page Navigation ─────────────────────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  const navEl = document.getElementById(`nav-${page}`);
  if (navEl) navEl.classList.add('active');
  if (page === 'home')      loadHomeStats();
  if (page === 'dashboard') loadComplaints();
  if (page === 'submit')    checkAuthForSubmit();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return false;
}

function checkAuthForSubmit() {
  if (!currentUser) {
    showAuthModal();
    showToast('info', 'Login Required', 'Please login to submit a complaint.');
  }
}

// ─── Camera System ────────────────────────────────────────────────────────────

async function openCamera() {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile) {
    document.getElementById('f-photo-camera').click();
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    const video = document.getElementById('camera-video');
    video.srcObject = cameraStream;
    await video.play();

    document.getElementById('camera-viewfinder').style.display  = 'block';
    document.getElementById('photo-source-btns').style.display  = 'none';
    document.getElementById('photo-preview-area').style.display = 'none';

  } catch (err) {
    if (err.name === 'NotAllowedError') {
      showToast('error', 'Camera Blocked', 'Please allow camera access in your browser settings.');
    } else if (err.name === 'NotFoundError') {
      showToast('info', 'No Camera Found', 'Opening file picker instead...');
      document.getElementById('f-photo-gallery').click();
    } else {
      showToast('error', 'Camera Error', 'Could not open camera. Use gallery instead.');
      document.getElementById('f-photo-gallery').click();
    }
  }
}

async function flipCamera() {
  facingMode = facingMode === 'environment' ? 'user' : 'environment';
  stopCameraStream();
  await openCamera();
}

function capturePhoto() {
  const video  = document.getElementById('camera-video');
  const canvas = document.getElementById('camera-canvas');

  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');

  if (facingMode === 'user') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const flash = document.createElement('div');
  flash.className = 'camera-flash';
  document.querySelector('.camera-box').appendChild(flash);
  setTimeout(() => flash.remove(), 400);

  canvas.toBlob((blob) => {
    capturedBlob = blob;
    const url    = URL.createObjectURL(blob);
    showPhotoPreview(url);
    closeCamera();
    showToast('success', 'Photo Captured!', 'Looking great — ready to submit.');
  }, 'image/jpeg', 0.92);
}

function stopCameraStream() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
}

function closeCamera() {
  stopCameraStream();
  document.getElementById('camera-viewfinder').style.display = 'none';
  document.getElementById('photo-source-btns').style.display = 'grid';
}

function handlePhotoSelected(input) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('error', 'File Too Large', 'Photo must be under 5MB.');
    input.value = '';
    return;
  }

  capturedBlob = file;
  const url    = URL.createObjectURL(file);
  showPhotoPreview(url);
  showToast('success', 'Photo Selected', `${file.name} ready to upload`);
}

function showPhotoPreview(url) {
  document.getElementById('photo-source-btns').style.display  = 'none';
  document.getElementById('photo-preview-area').style.display = 'block';
  document.getElementById('photo-preview').src = url;
}

function retakePhoto() {
  capturedBlob = null;
  document.getElementById('f-photo-camera').value  = '';
  document.getElementById('f-photo-gallery').value = '';
  document.getElementById('photo-preview-area').style.display = 'none';
  document.getElementById('photo-source-btns').style.display  = 'grid';
  stopCameraStream();
  document.getElementById('camera-viewfinder').style.display = 'none';
}

function removePhoto() {
  retakePhoto();
  showToast('info', 'Photo Removed', 'You can add a new photo anytime.');
}

// ─── GPS Detection ────────────────────────────────────────────────────────────
function detectGPS() {
  const btn      = document.getElementById('gps-btn');
  const statusEl = document.getElementById('gps-status');
  const coordsEl = document.getElementById('gps-coords');
  const addrEl   = document.getElementById('gps-address');

  if (!navigator.geolocation) {
    statusEl.innerHTML = '<span class="gps-error">❌ GPS not supported by your browser</span>';
    return;
  }

  btn.disabled    = true;
  btn.textContent = '⏳ Detecting...';
  statusEl.innerHTML = '📡 Accessing your device GPS sensor...';

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const acc = Math.round(pos.coords.accuracy);

      document.getElementById('f-lat').value = lat;
      document.getElementById('f-lng').value = lng;

      coordsEl.textContent   = `📌 Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)} (±${acc}m accuracy)`;
      coordsEl.style.display = 'block';
      addrEl.style.display   = 'block';
      addrEl.textContent     = 'Fetching address...';

      try {
        const geoRes  = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
          { headers: { 'Accept-Language': 'en' } }
        );
        const geoData = await geoRes.json();
        if (geoData && geoData.display_name) {
          addrEl.textContent = '📍 ' + geoData.display_name;
          document.getElementById('f-location').value = geoData.display_name.substring(0, 250);
        } else {
          addrEl.textContent = `Coordinates captured (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
        }
      } catch {
        addrEl.textContent = `GPS coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      }

      statusEl.innerHTML = '<span class="gps-success">✅ GPS location captured successfully!</span>';
      showToast('success', 'GPS Detected', `±${acc}m accuracy`);

      btn.disabled    = false;
      btn.textContent = '✅ Re-detect GPS';
    },
    (err) => {
      const msg = {
        1: 'Permission denied. Allow location access in browser settings.',
        2: 'GPS signal unavailable. Try outdoors.',
        3: 'GPS timed out. Please try again.'
      };
      statusEl.innerHTML = `<span class="gps-error">❌ ${msg[err.code] || 'GPS error'}</span>`;
      showToast('error', 'GPS Failed', msg[err.code] || 'Could not detect location.');
      btn.disabled    = false;
      btn.textContent = '📡 Detect My GPS Location';
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

// ─── AI Auto-Classify ─────────────────────────────────────────────────────────
function handleDescriptionInput(textarea) {
  document.getElementById('char-count').textContent = textarea.value.length;
  clearTimeout(classifyTimer);
  if (textarea.value.trim().length < 5) {
    document.getElementById('ai-classify-box').style.display = 'none';
    return;
  }
  classifyTimer = setTimeout(() => autoClassify(textarea.value), 500);
}

async function autoClassify(text) {
  try {
    const res  = await fetch(`${API_BASE}/classify`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ description: text })
    });
    const json = await res.json();
    if (json.success) {
      document.getElementById('ai-classify-box').style.display  = 'flex';
      document.getElementById('ai-classify-result').textContent = json.issueType;
    }
  } catch { /* silent */ }
}

// ─── Submit Complaint ─────────────────────────────────────────────────────────
async function submitComplaint() {
  if (!currentUser) {
    showAuthModal();
    showToast('info', 'Login Required', 'Please login to submit a complaint.');
    return;
  }

  const name        = document.getElementById('f-name').value.trim();
  const location    = document.getElementById('f-location').value.trim();
  const description = document.getElementById('f-desc').value.trim();
  const lat         = document.getElementById('f-lat').value;
  const lng         = document.getElementById('f-lng').value;

  if (!name)                    return showToast('error', 'Required', 'Please enter your name.');
  if (!description)             return showToast('error', 'Required', 'Please describe the problem.');
  if (description.length < 10)  return showToast('error', 'Too Short', 'Description needs at least 10 characters.');
  if (!location)                return showToast('error', 'Required', 'Please enter a location or use GPS.');

  const btn = document.getElementById('submit-btn');
  btn.disabled    = true;
  btn.textContent = '⏳ Submitting...';

  try {
    const formData = new FormData();
    formData.append('name',        name);
    formData.append('description', description);
    formData.append('location',    location);
    if (lat) formData.append('latitude',  lat);
    if (lng) formData.append('longitude', lng);
    if (capturedBlob) {
      const filename = capturedBlob.name || `photo-${Date.now()}.jpg`;
      formData.append('photo', capturedBlob, filename);
    }

    const res  = await fetch(`${API_BASE}/complaint`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData
    });
    const json = await res.json();

    if (json.success) {
      const c = json.data;
      showToast('success', 'Submitted!',
        `Ticket ${c.ticketId} | AI: ${c.issueType} | ${c.priority.level} Priority`);
      showTicketModal(c);
      resetForm();
    } else {
      showToast('error', 'Failed', json.message);
    }
  } catch {
    showToast('error', 'Connection Error', 'Make sure backend is running on port 3000.');
  } finally {
    btn.disabled    = false;
    btn.textContent = '⚡ Submit to AI Agent';
  }
}

function resetForm() {
  document.getElementById('f-name').value     = '';
  document.getElementById('f-location').value = '';
  document.getElementById('f-desc').value     = '';
  document.getElementById('f-lat').value      = '';
  document.getElementById('f-lng').value      = '';
  document.getElementById('char-count').textContent = '0';
  document.getElementById('ai-classify-box').style.display  = 'none';
  document.getElementById('gps-status').innerHTML  = 'Click the button to detect your exact GPS coordinates';
  document.getElementById('gps-status').className  = 'gps-status';
  document.getElementById('gps-coords').style.display  = 'none';
  document.getElementById('gps-address').style.display = 'none';
  document.getElementById('gps-btn').textContent = '📡 Detect My GPS Location';
  document.getElementById('gps-btn').disabled    = false;
  retakePhoto();
}

// ─── Ticket Modal after submit ────────────────────────────────────────────────
function showTicketModal(c) {
  document.getElementById('modal-ticket-id').textContent = c.ticketId;
  document.getElementById('modal-body').innerHTML = `
    ${c.photoPath ? `<img src="http://localhost:3000${c.photoPath}" class="modal-photo" alt="Issue photo"/>` : ''}
    <div class="ai-summary-box">
      <span class="ai-label">🤖 AI Agent Decision</span>
      ${c.aiSummary}
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Ticket ID</span>
      <span class="ticket-value" style="color:var(--accent);font-weight:700">${c.ticketId}</span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Reporter</span>
      <span class="ticket-value">${escapeHtml(c.name)}</span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">AI Issue Type</span>
      <span class="ticket-value" style="font-weight:700">${escapeHtml(c.issueType)}</span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Location</span>
      <span class="ticket-value">📍 ${escapeHtml(c.location)}</span>
    </div>
    ${c.latitude ? `
    <div class="ticket-detail-row">
      <span class="ticket-label">GPS</span>
      <span class="ticket-value">
        <a href="https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}&zoom=17"
           target="_blank" class="gps-link">
          🗺️ View on Map (${parseFloat(c.latitude).toFixed(5)}, ${parseFloat(c.longitude).toFixed(5)})
        </a>
      </span>
    </div>` : ''}
    <div class="ticket-detail-row">
      <span class="ticket-label">Department</span>
      <span class="ticket-value">${c.department.emoji} ${c.department.dept}</span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Priority</span>
      <span class="ticket-value" style="color:${c.priority.color};font-weight:700">
        ${c.priority.icon} ${c.priority.level}
      </span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Est. Resolution</span>
      <span class="ticket-value">${c.estimatedResolutionDays} working day(s)</span>
    </div>
    <div class="ticket-detail-row">
      <span class="ticket-label">Status</span>
      <span class="ticket-value"><span class="badge badge-status-Pending">Pending</span></span>
    </div>`;
  openModal();
}

// ─── Load Dashboard ───────────────────────────────────────────────────────────
async function loadComplaints() {
  const status   = document.getElementById('filter-status')?.value   || 'All';
  const priority = document.getElementById('filter-priority')?.value || 'All';
  const sortBy   = document.getElementById('filter-sort')?.value     || 'newest';
  const container = document.getElementById('complaints-container');
  container.innerHTML = '<div class="loading"><div class="spinner"></div> Loading complaints...</div>';

  if (!currentUser) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🔐</span>
        <h3>LOGIN REQUIRED</h3>
        <p>Please login to view complaints.</p>
        <button class="btn btn-primary" onclick="showAuthModal()">Login</button>
      </div>`;
    return;
  }

  try {
    const params = new URLSearchParams({ status, priority, sortBy });
    const res    = await fetch(`${API_BASE}/complaints?${params}`, { headers: getAuthHeaders() });
    const json   = await res.json();
    if (!json.success) throw new Error(json.message);

    const s = json.stats;
    document.getElementById('d-total').textContent    = s.total      || 0;
    document.getElementById('d-pending').textContent  = s.pending    || 0;
    document.getElementById('d-progress').textContent = s.inProgress || 0;
    document.getElementById('d-resolved').textContent = s.resolved   || 0;
    document.getElementById('d-critical').textContent = s.critical   || 0;

    // Show department banner for department users
    if (currentUser.role === 'department') {
      const existing = document.querySelector('.dept-banner');
      if (!existing) {
        const deptBanner = document.createElement('div');
        deptBanner.className = 'dept-banner';
        deptBanner.innerHTML = `
          <div class="dept-banner-icon">🏢</div>
          <div>
            <div class="dept-banner-text">${currentUser.department}</div>
            <div class="dept-banner-sub">Viewing complaints assigned to your department</div>
          </div>
        `;
        const statsEl = document.querySelector('.dashboard-stats');
        if (statsEl) statsEl.parentNode.insertBefore(deptBanner, statsEl.nextSibling);
      }
    }

    if (json.data.length === 0) {
      const emptyMsg = currentUser.role === 'department'
        ? 'No complaints assigned to your department yet.'
        : 'You have not submitted any complaints yet.';
      container.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📋</span>
          <h3>NO COMPLAINTS FOUND</h3>
          <p>${emptyMsg}</p>
          ${currentUser.role === 'user' ? '<button class="btn btn-primary" onclick="showPage(\'submit\')">📷 Report an Issue</button>' : ''}
        </div>`;
      return;
    }

    container.innerHTML = `<div class="complaints-list">${json.data.map(renderCard).join('')}</div>`;
  } catch {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">⚠️</span>
        <h3>CONNECTION ERROR</h3>
        <p>Make sure the backend server is running on port 3000.</p>
        <button class="btn btn-secondary" onclick="loadComplaints()">↻ Try Again</button>
      </div>`;
  }
}

function renderCard(c) {
  const statusClass = c.status.replace(/ /g, '-');
  return `
    <div class="complaint-card priority-${c.priority.level}" onclick="openTicketDetail('${c.ticketId}')">
      <div class="card-top">
        <div class="card-ticket">🎫 ${c.ticketId}</div>
        <div class="card-badges">
          <span class="badge badge-status-${statusClass}">${c.status}</span>
          <span class="badge badge-priority">${c.priority.icon} ${c.priority.level}</span>
          ${c.photoPath ? '<span class="badge badge-has-photo">📷 Photo</span>'  : ''}
          ${c.latitude  ? '<span class="badge badge-has-gps">📡 GPS</span>'      : ''}
        </div>
      </div>
      <div class="card-middle">
        <div class="card-issue-type">${escapeHtml(c.issueType)}</div>
        <div class="card-dept">${c.department.emoji} ${c.department.dept}</div>
      </div>
      <div class="card-desc">${escapeHtml(c.description)}</div>
      <div class="card-bottom">
        <div class="card-meta">
          <span>👤 ${escapeHtml(c.name)}</span>
          <span>📍 ${escapeHtml(c.location)}</span>
          <span>🕒 ${formatRelativeTime(c.submittedAt)}</span>
        </div>
        <div class="card-actions" onclick="event.stopPropagation()">
          <select class="status-select" onchange="updateStatus('${c.ticketId}', this.value)">
            <option value="">Update Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="On Hold">On Hold</option>
            <option value="Rejected">Rejected</option>
          </select>
          <button class="btn btn-danger btn-sm" onclick="deleteComplaint('${c.ticketId}')">🗑</button>
        </div>
      </div>
    </div>`;
}

// ─── Update Status ────────────────────────────────────────────────────────────
async function updateStatus(ticketId, status) {
  if (!status) return;
  try {
    const res  = await fetch(`${API_BASE}/update-status`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body:    JSON.stringify({ ticketId, status, note: 'Status updated via dashboard' })
    });
    const json = await res.json();
    if (json.success) {
      showToast('success', 'Status Updated', `${ticketId} → "${status}"`);
      loadComplaints();
    } else {
      showToast('error', 'Update Failed', json.message);
    }
  } catch {
    showToast('error', 'Error', 'Could not update status.');
  }
}

// ─── Delete ───────────────────────────────────────────────────────────────────
async function deleteComplaint(ticketId) {
  if (!confirm(`Delete ticket ${ticketId}? This cannot be undone.`)) return;
  try {
    const res  = await fetch(`${API_BASE}/complaint/${ticketId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const json = await res.json();
    if (json.success) {
      showToast('info', 'Deleted', `Ticket ${ticketId} removed.`);
      loadComplaints();
    } else {
      showToast('error', 'Delete Failed', json.message);
    }
  } catch {
    showToast('error', 'Error', 'Could not delete complaint.');
  }
}

// ─── Ticket Detail Modal ──────────────────────────────────────────────────────
async function openTicketDetail(ticketId) {
  try {
    const res  = await fetch(`${API_BASE}/complaint/${ticketId}`, { headers: getAuthHeaders() });
    const json = await res.json();
    if (!json.success) return showToast('error', 'Error', 'Could not load ticket.');

    const c = json.data;
    document.getElementById('modal-ticket-id').textContent = c.ticketId;

    const timelineHtml = (c.statusHistory || []).map(h => `
      <div class="timeline-item">
        <div class="timeline-dot"></div>
        <div class="timeline-content">
          <div class="timeline-status">${h.status}</div>
          <div class="timeline-time">${formatDateTime(h.timestamp)}</div>
          ${h.note ? `<div class="timeline-note">${escapeHtml(h.note)}</div>` : ''}
        </div>
      </div>`).join('');

    document.getElementById('modal-body').innerHTML = `
      ${c.photoPath ? `<img src="http://localhost:3000${c.photoPath}" class="modal-photo" alt="Issue photo"/>` : ''}
      <div class="ai-summary-box">
        <span class="ai-label">🤖 AI Agent Analysis</span>
        ${c.aiSummary}
      </div>
      <div class="ticket-detail-row"><span class="ticket-label">Reporter</span><span class="ticket-value">${escapeHtml(c.name)}</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Issue Type</span><span class="ticket-value" style="font-weight:700">${escapeHtml(c.issueType)}</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Description</span><span class="ticket-value">${escapeHtml(c.description)}</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Location</span><span class="ticket-value">📍 ${escapeHtml(c.location)}</span></div>
      ${c.latitude ? `
      <div class="ticket-detail-row"><span class="ticket-label">GPS</span><span class="ticket-value"><a href="https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}&zoom=17" target="_blank" class="gps-link">🗺️ View on Map (${parseFloat(c.latitude).toFixed(5)}, ${parseFloat(c.longitude).toFixed(5)})</a></span></div>` : ''}
      <div class="ticket-detail-row"><span class="ticket-label">Department</span><span class="ticket-value">${c.department.emoji} ${c.department.dept}</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Priority</span><span class="ticket-value" style="color:${c.priority.color};font-weight:700">${c.priority.icon} ${c.priority.level}</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Est. Resolution</span><span class="ticket-value">${c.estimatedResolutionDays} working day(s)</span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Status</span><span class="ticket-value"><span class="badge badge-status-${c.status.replace(/ /g,'-')}">${c.status}</span></span></div>
      <div class="ticket-detail-row"><span class="ticket-label">Submitted</span><span class="ticket-value">${formatDateTime(c.submittedAt)}</span></div>
      ${timelineHtml ? `<div style="margin-top:20px"><div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--text-muted);font-family:var(--font-ui);font-weight:700;margin-bottom:12px">STATUS HISTORY</div><div class="status-timeline">${timelineHtml}</div></div>` : ''}`;
    openModal();
  } catch {
    showToast('error', 'Error', 'Could not load ticket details.');
  }
}

// ─── Modal Utilities ──────────────────────────────────────────────────────────
function openModal() {
  document.getElementById('ticket-modal').classList.add('active');
}

function closeModal() {
  document.getElementById('ticket-modal').classList.remove('active');
}

// ─── Home Stats ───────────────────────────────────────────────────────────────
async function loadHomeStats() {
  try {
    const res  = await fetch(`${API_BASE}/complaints`, { headers: getAuthHeaders() });
    const json = await res.json();
    if (!json.success) return;
    document.getElementById('stat-total').textContent    = json.stats.total    || 0;
    document.getElementById('stat-pending').textContent  = json.stats.pending  || 0;
    document.getElementById('stat-progress').textContent = json.stats.inProgress || 0;
    document.getElementById('stat-resolved').textContent = json.stats.resolved || 0;
    document.getElementById('stat-critical').textContent = json.stats.critical || 0;
  } catch { /* silent */ }
}

// ─── Toast System ─────────────────────────────────────────────────────────────
function showToast(type, title, message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
    </div>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatRelativeTime(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  checkAuth().then(() => {
    loadHomeStats();
  });
});

