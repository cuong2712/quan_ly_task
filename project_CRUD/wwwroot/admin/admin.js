(function(){
  const apiBase = '/api/admin';
  let token = '';
  let users = [];
  let departments = [];

  const $ = (id) => document.getElementById(id);

  function setStatus(msg, isError){
    const el = $('status');
    el.textContent = msg;
    el.style.color = isError ? 'crimson' : 'green';
  }

  async function api(path, opts = {}){
    opts.headers = opts.headers || {};
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    opts.headers['Content-Type'] = 'application/json';
    const res = await fetch(apiBase + path, opts);
    const json = await res.json().catch(()=>null);
    if (!res.ok) throw new Error((json && json.message) || res.statusText || 'Error');
    return json;
  }

  async function loadDepartments(){
    try{
      const resp = await api('/departments', { method: 'GET' });
      departments = resp.data || resp;
      const sel = $('filterDepartment');
      const newDept = $('newDepartment');
      sel.innerHTML = '<option value="">-- Tất cả phòng ban --</option>';
      newDept.innerHTML = '<option value="">-- Chọn phòng ban (nếu có) --</option>';
      departments.forEach(d => {
        const opt = document.createElement('option'); opt.value = d.id; opt.textContent = d.name; sel.appendChild(opt);
        const opt2 = document.createElement('option'); opt2.value = d.id; opt2.textContent = d.name; newDept.appendChild(opt2);
      });
      setStatus('Danh sách phòng ban đã tải.');
    }catch(e){ setStatus('Không thể tải phòng ban: '+ e.message, true); }
  }

  async function loadUsers(){
    try{
      const resp = await api('/users', { method: 'GET' });
      users = resp.data || resp;
      renderUsers(users);
      populateManagers();
      setStatus('Danh sách người dùng đã tải.');
    }catch(e){ setStatus('Không thể tải người dùng: '+ e.message, true); }
  }

  function renderUsers(list){
    const tbody = document.querySelector('#usersTable tbody');
    tbody.innerHTML = '';
    list.forEach(u =>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${u.id}</td><td>${u.username}</td><td>${u.role}</td><td>${u.isActive}</td><td>${u.departmentName||''}</td><td>${u.managerName||''}</td>`;
      tbody.appendChild(tr);
    });
  }

  function populateManagers(){
    const sel = $('newManager');
    sel.innerHTML = '<option value="">-- Chọn quản lý (nếu có) --</option>';
    users.filter(u => u.role === 'Manager').forEach(m =>{
      const opt = document.createElement('option'); opt.value = m.id; opt.textContent = `${m.username} (${m.departmentName||'--'})`; sel.appendChild(opt);
    });
  }

  function applyFilter(){
    const name = $('filterName').value.trim().toLowerCase();
    const id = $('filterId').value.trim();
    const manager = $('filterManager').value.trim().toLowerCase();
    const dept = $('filterDepartment').value;
    let out = users;
    if (name) out = out.filter(u => u.username.toLowerCase().includes(name));
    if (id) out = out.filter(u => String(u.id) === id);
    if (manager) out = out.filter(u => (u.managerName||'').toLowerCase().includes(manager));
    if (dept) out = out.filter(u => String(u.departmentId) === dept);
    renderUsers(out);
  }

  function clearFilter(){
    $('filterName').value=''; $('filterId').value=''; $('filterManager').value=''; $('filterDepartment').value=''; renderUsers(users);
  }

  // Modal helpers
  function openModal(id){ $(id).style.display = 'block'; }
  function closeModal(id){ $(id).style.display = 'none'; }

  async function createDepartment(){
    const name = $('deptName').value.trim();
    const desc = $('deptDesc').value.trim();
    if (!name) return setStatus('Tên phòng ban bắt buộc', true);
    try{
      await api('/departments', { method: 'POST', body: JSON.stringify({ name, description: desc }) });
      setStatus('Tạo phòng ban thành công');
      closeModal('deptModal');
      await loadDepartments();
    }catch(e){ setStatus('Tạo phòng ban thất bại: '+ e.message, true); }
  }

  async function createUser(){
    const username = $('newUsername').value.trim();
    const password = $('newPassword').value;
    const role = $('newRole').value;
    const departmentId = $('newDepartment').value ? Number($('newDepartment').value) : null;
    const managerId = $('newManager').value ? Number($('newManager').value) : null;
    if (!username) return setStatus('Vui lòng nhập tên đăng nhập.', true);
    if (username.length > 50) return setStatus('Tên đăng nhập không được vượt quá 50 ký tự.', true);
    if (!password || password.length < 6) return setStatus('Mật khẩu phải chứa ít nhất 6 ký tự.', true);

    const hasUpper = /[A-Z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasForbiddenChar = /[.,]/.test(password);

    if (!hasUpper || !hasDigit || hasForbiddenChar) {
      return setStatus('Mật khẩu phải chứa ít nhất 1 chữ in hoa, 1 chữ số và KHÔNG chứa dấu chấm (.) hoặc dấu phẩy (,).', true);
    }

    if (!departmentId) {
      return setStatus('Vui lòng chọn phòng ban cho tài khoản.', true);
    }

    try{
      await api('/users', { method: 'POST', body: JSON.stringify({ username, password, role, departmentId, managerId }) });
      setStatus('Tạo người dùng thành công');
      closeModal('userModal');
      await loadUsers();
    }catch(e){ setStatus('Tạo user thất bại: '+ e.message, true); }
  }

  // Wire up UI
  document.addEventListener('click', (e)=>{
    if (e.target.matches('#applyFilter')) applyFilter();
    if (e.target.matches('#clearFilter')) clearFilter();
    if (e.target.matches('#refreshBtn')) { loadDepartments(); loadUsers(); }
    if (e.target.matches('#openCreateDept')) openModal('deptModal');
    if (e.target.matches('#openCreateUser')) openModal('userModal');
    if (e.target.matches('.close')) closeModal(e.target.getAttribute('data-target'));
    if (e.target.matches('#createDeptBtn')) createDepartment();
    if (e.target.matches('#createUserBtn')) createUser();
    if (e.target.matches('#setToken')){ token = $('token').value.trim(); setStatus('Token đã được cập nhật.'); }
  });

  // Close modal on click outside
  window.addEventListener('click', (e)=>{
    ['deptModal','userModal'].forEach(id=>{
      const el = $(id);
      if (el && e.target === el) el.style.display = 'none';
    });
  });

  // Init load
  (async function init(){
    await loadDepartments();
    await loadUsers();
  })();
})();