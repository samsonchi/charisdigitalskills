(() => {
  const ADMIN_PASSWORD = 'password123';

  let tutorApplications = [];
  let siwesApplications = [];
  let studentRegistrations = [];

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function showInlineError(message) {
    const errorEl = $('errorMsg');
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }

  function setStatus(message, tone = 'neutral') {
    const adminStatus = $('adminStatus');
    if (adminStatus) {
      adminStatus.textContent = message;
    }

    const dashboardStatus = $('dashboardStatus');
    if (!dashboardStatus) return;

    if (!message) {
      dashboardStatus.textContent = '';
      dashboardStatus.classList.add('hidden');
      dashboardStatus.className = 'hidden mb-6 rounded-lg border border-outline-variant bg-white px-4 py-3 text-sm text-on-surface-variant';
      return;
    }

    dashboardStatus.textContent = message;
    dashboardStatus.classList.remove('hidden');
    dashboardStatus.className = 'mb-6 rounded-lg border px-4 py-3 text-sm';

    if (tone === 'error') {
      dashboardStatus.classList.add('border-red-200', 'bg-red-50', 'text-red-700');
    } else if (tone === 'success') {
      dashboardStatus.classList.add('border-green-200', 'bg-green-50', 'text-green-700');
    } else {
      dashboardStatus.classList.add('border-outline-variant', 'bg-white', 'text-on-surface-variant');
    }
  }

  function clearInlineError() {
    const errorEl = $('errorMsg');
    if (!errorEl) return;
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }

  function showScreen(screen) {
    const loginScreen = $('loginScreen');
    const dashboardScreen = $('dashboardScreen');

    if (screen === 'dashboard') {
      loginScreen?.classList.add('hidden');
      dashboardScreen?.classList.remove('hidden');
    } else {
      dashboardScreen?.classList.add('hidden');
      loginScreen?.classList.remove('hidden');
    }
  }

  function markJsReady() {
    setText('jsStatus', 'JS ready');
  }

  function isLoggedIn() {
    return localStorage.getItem('adminLoggedIn') === 'true';
  }

  function setLoggedIn(value) {
    if (value) localStorage.setItem('adminLoggedIn', 'true');
    else localStorage.removeItem('adminLoggedIn');
  }

  async function fetchAdminData() {
    const tutorsBody = $('tutorsList');
    const siwesBody = $('siwesList');
    const studentsBody = $('studentsList');

    setStatus('Loading admin data...', 'neutral');
    console.info('[admin] fetching admin data');

    try {
      const response = await fetch('/api/admin-data', {
        headers: {
          'x-admin-password': ADMIN_PASSWORD,
        },
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message = payload?.error || `Request failed (${response.status})`;
        throw new Error(message);
      }

      tutorApplications = Array.isArray(payload.tutors) ? payload.tutors : [];
      siwesApplications = Array.isArray(payload.siwes) ? payload.siwes : [];
      studentRegistrations = Array.isArray(payload.students) ? payload.students : [];

      renderTutorTable();
      renderSiwesTable();
      renderStudentTable();
      setStatus(`Loaded ${tutorApplications.length} tutor applications, ${siwesApplications.length} SIWES applications, and ${studentRegistrations.length} student registrations.`, 'success');
      console.info('[admin] data loaded', {
        tutors: tutorApplications.length,
        siwes: siwesApplications.length,
        students: studentRegistrations.length,
      });
    } catch (e) {
      console.error('Admin data fetch failed:', e);
      const message =
        window.CharisApi?.handleFetchError?.(e, e?.message) ||
        (e && e.message) ||
        'Failed to load admin data.';
      setStatus(message, 'error');
      if (tutorsBody) {
        tutorsBody.innerHTML = `<tr><td colspan="6" class="px-6 py-4 text-center text-red-600">Error loading data: ${message}</td></tr>`;
      }
      if (siwesBody) {
        siwesBody.innerHTML = `<tr><td colspan="6" class="px-6 py-4 text-center text-red-600">Error loading data: ${message}</td></tr>`;
      }
      if (studentsBody) {
        studentsBody.innerHTML = `<tr><td colspan="6" class="px-6 py-4 text-center text-red-600">Error loading data: ${message}</td></tr>`;
      }
    }
  }

  function showTab(tab) {
    const tutorsContent = $('tutorsTab-content');
    const siwesContent = $('siwesTab-content');
    const studentsContent = $('studentsTab-content');
    const tutorsTab = $('tutorsTab');
    const siwesTab = $('siwesTab');
    const studentsTab = $('studentsTab');

    tutorsContent?.classList.add('hidden');
    siwesContent?.classList.add('hidden');
    studentsContent?.classList.add('hidden');

    tutorsTab?.classList.remove('border-b-2', 'border-secondary-container', 'text-secondary-container');
    siwesTab?.classList.remove('border-b-2', 'border-secondary-container', 'text-secondary-container');
    studentsTab?.classList.remove('border-b-2', 'border-secondary-container', 'text-secondary-container');

    tutorsTab?.classList.add('opacity-50', 'text-on-surface');
    siwesTab?.classList.add('opacity-50', 'text-on-surface');
    studentsTab?.classList.add('opacity-50', 'text-on-surface');

    if (tab === 'siwes') {
      siwesContent?.classList.remove('hidden');
      siwesTab?.classList.remove('opacity-50', 'text-on-surface');
      siwesTab?.classList.add('border-b-2', 'border-secondary-container', 'text-secondary-container');
    } else if (tab === 'students') {
      studentsContent?.classList.remove('hidden');
      studentsTab?.classList.remove('opacity-50', 'text-on-surface');
      studentsTab?.classList.add('border-b-2', 'border-secondary-container', 'text-secondary-container');
    } else {
      tutorsContent?.classList.remove('hidden');
      tutorsTab?.classList.remove('opacity-50', 'text-on-surface');
      tutorsTab?.classList.add('border-b-2', 'border-secondary-container', 'text-secondary-container');
    }
  }

  function logout() {
    setLoggedIn(false);
    const passwordEl = $('passwordInput');
    if (passwordEl) passwordEl.value = '';
    clearInlineError();
    showScreen('login');
    showTab('tutors');
  }

  async function refreshDashboardData() {
    await fetchAdminData();
  }



  function renderTutorTable() {
    const tbody = $('tutorsList');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!tutorApplications.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-4 text-center text-on-surface opacity-50">No tutor applications yet</td></tr>';
      return;
    }

    tbody.innerHTML = tutorApplications
      .map((tutor) => {
        const status = ((tutor.status ?? 'pending') + '').trim() || 'pending';
        const statusColor =
          status === 'approved'
            ? 'bg-green-100 text-green-800'
            : status === 'rejected'
              ? 'bg-red-100 text-red-800'
              : 'bg-yellow-100 text-yellow-800';

        return `
          <tr class="hover:bg-surface-container-low transition-colors">
            <td class="px-6 py-4 font-medium">${tutor.full_name || 'N/A'}</td>
            <td class="px-6 py-4">${tutor.email || 'N/A'}</td>
            <td class="px-6 py-4">${tutor.qualification || 'N/A'}</td>
            <td class="px-6 py-4">${tutor.experience || 'N/A'}</td>
            <td class="px-6 py-4">
              <span class="px-3 py-1 rounded-full text-sm font-bold ${statusColor}">
                ${status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </td>
            <td class="px-6 py-4 flex flex-wrap gap-3">
              <button type="button" data-action="view-tutor" data-id="${tutor.id}" class="text-secondary-container hover:underline font-bold">View</button>
              ${
                tutor.cv_path
                  ? `<button type="button" data-action="download-cv" data-id="${tutor.id}" class="text-primary hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">download</span>CV</button>`
                  : '<span class="text-on-surface opacity-40 text-sm">No CV</span>'
              }
              <button type="button" data-action="delete-tutor" data-id="${tutor.id}" class="text-red-600 hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">delete</span>Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderSiwesTable() {
    const tbody = $('siwesList');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!siwesApplications.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-4 text-center text-on-surface opacity-50">No SIWES applications yet</td></tr>';
      return;
    }

    tbody.innerHTML = siwesApplications
      .map((application) => {
        const status = ((application.status ?? 'new') + '').trim() || 'new';
        const statusColor =
          status === 'approved'
            ? 'bg-green-100 text-green-800'
            : status === 'rejected'
              ? 'bg-red-100 text-red-800'
              : 'bg-yellow-100 text-yellow-800';

        return `
          <tr class="hover:bg-surface-container-low transition-colors">
            <td class="px-6 py-4 font-medium">${application.full_name || 'N/A'}</td>
            <td class="px-6 py-4">${application.school_name || 'N/A'}</td>
            <td class="px-6 py-4">${application.program || 'N/A'}</td>
            <td class="px-6 py-4">${application.preferred_schedule || 'N/A'}</td>
            <td class="px-6 py-4">
              <span class="px-3 py-1 rounded-full text-sm font-bold ${statusColor}">
                ${status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </td>
            <td class="px-6 py-4 flex flex-wrap gap-3">
              <button type="button" data-action="view-siwes" data-id="${application.id}" class="text-secondary-container hover:underline font-bold">View</button>
              ${
                application.receipt_path
                  ? `<button type="button" data-action="download-siwes-receipt" data-id="${application.id}" class="text-primary hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">download</span>Receipt</button>`
                  : '<span class="text-on-surface opacity-40 text-sm">No receipt</span>'
              }
              <button type="button" data-action="delete-siwes" data-id="${application.id}" class="text-red-600 hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">delete</span>Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderStudentTable() {
    const tbody = $('studentsList');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!studentRegistrations.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-4 text-center text-on-surface opacity-50">No student registrations yet</td></tr>';
      return;
    }

    tbody.innerHTML = studentRegistrations
      .map((student) => {
        const status = ((student.status ?? 'new') + '').trim() || 'new';
        const statusColor =
          status === 'active' || status === 'new'
            ? 'bg-green-100 text-green-800'
            : status === 'completed'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-yellow-100 text-yellow-800';

        const regDate = new Date(student.created_at).toLocaleDateString();

        return `
          <tr class="hover:bg-surface-container-low transition-colors">
            <td class="px-6 py-4 font-medium">${student.full_name || 'N/A'}</td>
            <td class="px-6 py-4">${student.email || 'N/A'}</td>
            <td class="px-6 py-4">${student.course || 'N/A'}</td>
            <td class="px-6 py-4">${regDate}</td>
            <td class="px-6 py-4">
              <span class="px-3 py-1 rounded-full text-sm font-bold ${statusColor}">
                ${status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </td>
            <td class="px-6 py-4 flex flex-wrap gap-3">
              <button type="button" data-action="view-student" data-id="${student.id}" class="text-secondary-container hover:underline font-bold">View</button>
              ${
                student.receipt_path || student.receipt_url
                  ? `<button type="button" data-action="download-receipt" data-id="${student.id}" class="text-primary hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">download</span>Receipt</button>`
                  : '<span class="text-on-surface opacity-40 text-sm">No receipt</span>'
              }
              <button type="button" data-action="delete-student" data-id="${student.id}" class="text-red-600 hover:underline font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">delete</span>Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function viewTutorDetailsById(id) {
    const tutor = tutorApplications.find((t) => String(t.id) === String(id));
    if (!tutor) return;

    alert(`
TUTOR APPLICATION DETAILS
═════════════════════════

Name: ${tutor.full_name || 'N/A'}
Email: ${tutor.email || 'N/A'}
Phone: ${tutor.phone || 'N/A'}

Qualification: ${tutor.qualification || 'N/A'}
Experience: ${tutor.experience || 'N/A'}
Teaching Experience: ${tutor.teaching_experience || 'N/A'}

Skills: ${tutor.skills || 'N/A'}
Certifications: ${tutor.certifications || 'N/A'}
Portfolio: ${tutor.portfolio_url || 'N/A'}

Bio: ${tutor.bio || 'N/A'}
Salary Expectation: ${tutor.salary_expectation || 'N/A'}

Status: ${tutor.status ?? 'pending'}
Applied: ${tutor.created_at ? new Date(tutor.created_at).toLocaleDateString() : 'N/A'}
    `);
  }

  function viewSiwesDetailsById(id) {
    const application = siwesApplications.find((item) => String(item.id) === String(id));
    if (!application) return;

    alert(`
SIWES APPLICATION DETAILS
══════════════════════════

Name: ${application.full_name || 'N/A'}
Email: ${application.email || 'N/A'}
Phone: ${application.phone || 'N/A'}

School: ${application.school_name || 'N/A'}
Department: ${application.department || 'N/A'}
Level: ${application.level || 'N/A'}
Matric Number: ${application.matric_number || 'N/A'}

Program: ${application.program || 'N/A'}
Training Mode: ${application.training_mode || 'N/A'}
Preferred Schedule: ${application.preferred_schedule || 'N/A'}
Payment Option: ${application.payment_option || 'N/A'}
Payment Reference: ${application.payment_reference || 'N/A'}

Message: ${application.message || 'N/A'}
Status: ${application.status ?? 'new'}
Applied: ${application.created_at ? new Date(application.created_at).toLocaleDateString() : 'N/A'}
    `);
  }

  async function downloadAdminFile(type, id) {
    const label = type === 'cv' ? 'CV' : type === 'siwes-receipt' ? 'SIWES receipt' : 'receipt';
    setStatus(`Preparing ${label} download...`, 'neutral');

    try {
      const response = await fetch(`/api/admin-file?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, {
        headers: { 'x-admin-password': ADMIN_PASSWORD },
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload?.error || `Download failed (${response.status})`);
      }

      if (!payload.url) {
        throw new Error('Download link was not returned.');
      }

      const link = document.createElement('a');
      link.href = payload.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (payload.filename) {
        link.download = payload.filename;
      }
      document.body.appendChild(link);
      link.click();
      link.remove();

      setStatus('Download started.', 'success');
    } catch (e) {
      const message =
        window.CharisApi?.handleFetchError?.(e, e?.message) ||
        (e && e.message) ||
        'Download failed.';
      setStatus(message, 'error');
    }
  }

  async function deleteAdminRecord(type, id) {
    const label = type === 'tutor' ? 'tutor application' : type === 'siwes' ? 'SIWES application' : 'student registration';
    const confirmed = window.confirm(`Delete this ${label}? This cannot be undone.`);
    if (!confirmed) return;

    setStatus(`Deleting ${label}...`, 'neutral');

    try {
      const response = await fetch(`/api/admin-data?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-password': ADMIN_PASSWORD },
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload?.error || `Delete failed (${response.status})`);
      }

      setStatus(`Deleted ${label} successfully.`, 'success');
      await refreshDashboardData();
    } catch (e) {
      const message =
        window.CharisApi?.handleFetchError?.(e, e?.message) ||
        (e && e.message) ||
        'Delete failed.';
      setStatus(message, 'error');
    }
  }

  async function exportAdminRecords() {
    setStatus('Preparing Excel export...', 'neutral');

    try {
      const response = await fetch('/api/admin-export', {
        headers: { 'x-admin-password': ADMIN_PASSWORD },
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || `Export failed (${response.status})`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `charis-digital-records-${new Date().toISOString().slice(0, 10)}.xls`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      setStatus('Excel export started.', 'success');
    } catch (e) {
      const message =
        window.CharisApi?.handleFetchError?.(e, e?.message) ||
        (e && e.message) ||
        'Export failed.';
      setStatus(message, 'error');
    }
  }

  function viewStudentDetailsById(id) {
    const student = studentRegistrations.find((s) => String(s.id) === String(id));
    if (!student) return;

    alert(`
STUDENT REGISTRATION DETAILS
════════════════════════════

Name: ${student.full_name || 'N/A'}
Email: ${student.email || 'N/A'}
Phone: ${student.phone || 'N/A'}

Course: ${student.course || 'N/A'}
Mode: ${student.mode || 'N/A'}
Session: ${student.session || 'N/A'}

Date of Birth: ${student.dob || 'N/A'}
Gender: ${student.gender || 'N/A'}
Address: ${student.address || 'N/A'}

Payment Plan: ${student.payment_plan || 'N/A'}
Referral: ${student.referral || 'N/A'}

Status: ${student.status ?? 'new'}
Registered: ${student.created_at ? new Date(student.created_at).toLocaleDateString() : 'N/A'}

Message: ${student.message || 'N/A'}
    `);
  }

  function handleLogin() {
    clearInlineError();

    const passwordEl = $('passwordInput');
    const password = (passwordEl?.value || '').trim();

    console.info('[admin] login attempt');

    if (password !== ADMIN_PASSWORD) {
      showInlineError('Invalid password!');
      setStatus('Invalid admin password.', 'error');
      if (passwordEl) passwordEl.value = '';
      return;
    }

    setLoggedIn(true);
    setStatus('Login successful. Loading dashboard...', 'success');
    console.info('[admin] login successful');
    showScreen('dashboard');

    setTimeout(() => {
      refreshDashboardData();
    }, 50);
  }

  function checkLoginStatus() {
    if (!isLoggedIn()) return;

    setStatus('Restored existing admin session.', 'success');
    showScreen('dashboard');
    setTimeout(() => {
      refreshDashboardData();
    }, 50);
  }

  function bindEvents() {
    const loginBtn = $('loginBtn');
    const exportBtn = $('exportBtn');
    const logoutBtn = $('logoutBtn');
    const passwordEl = $('passwordInput');

    loginBtn?.addEventListener('click', handleLogin);
    exportBtn?.addEventListener('click', exportAdminRecords);

    passwordEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleLogin();
      }
    });

    logoutBtn?.addEventListener('click', logout);

    $('tutorsTab')?.addEventListener('click', () => showTab('tutors'));
    $('siwesTab')?.addEventListener('click', () => showTab('siwes'));
    $('studentsTab')?.addEventListener('click', () => showTab('students'));

    $('tutorsList')?.addEventListener('click', (e) => {
      const viewBtn = e.target?.closest?.('button[data-action="view-tutor"]');
      const downloadBtn = e.target?.closest?.('button[data-action="download-cv"]');
      const deleteBtn = e.target?.closest?.('button[data-action="delete-tutor"]');
      const viewId = viewBtn?.getAttribute?.('data-id');
      const downloadId = downloadBtn?.getAttribute?.('data-id');
      const deleteId = deleteBtn?.getAttribute?.('data-id');
      if (viewBtn && viewId) viewTutorDetailsById(viewId);
      if (downloadBtn && downloadId) downloadAdminFile('cv', downloadId);
      if (deleteBtn && deleteId) deleteAdminRecord('tutor', deleteId);
    });

    $('siwesList')?.addEventListener('click', (e) => {
      const viewBtn = e.target?.closest?.('button[data-action="view-siwes"]');
      const downloadBtn = e.target?.closest?.('button[data-action="download-siwes-receipt"]');
      const deleteBtn = e.target?.closest?.('button[data-action="delete-siwes"]');
      const viewId = viewBtn?.getAttribute?.('data-id');
      const downloadId = downloadBtn?.getAttribute?.('data-id');
      const deleteId = deleteBtn?.getAttribute?.('data-id');
      if (viewBtn && viewId) viewSiwesDetailsById(viewId);
      if (downloadBtn && downloadId) downloadAdminFile('siwes-receipt', downloadId);
      if (deleteBtn && deleteId) deleteAdminRecord('siwes', deleteId);
    });

    $('studentsList')?.addEventListener('click', (e) => {
      const viewBtn = e.target?.closest?.('button[data-action="view-student"]');
      const downloadBtn = e.target?.closest?.('button[data-action="download-receipt"]');
      const deleteBtn = e.target?.closest?.('button[data-action="delete-student"]');
      const viewId = viewBtn?.getAttribute?.('data-id');
      const downloadId = downloadBtn?.getAttribute?.('data-id');
      const deleteId = deleteBtn?.getAttribute?.('data-id');
      if (viewBtn && viewId) viewStudentDetailsById(viewId);
      if (downloadBtn && downloadId) downloadAdminFile('receipt', downloadId);
      if (deleteBtn && deleteId) deleteAdminRecord('student', deleteId);
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    markJsReady();
    bindEvents();
    checkLoginStatus();
    showTab('tutors');
  });
})();
