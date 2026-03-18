const diagnoses = [
  [1, 'Respiratory Tract Infection', 'Medical'],
  [2, 'Acute Watery Diarrhea', 'Medical'],
  [3, 'Acute Bloody Diarrhea', 'Medical'],
  [4, 'Acute Viral Hepatitis', 'Medical'],
  [5, 'Other GI Diseases', 'Medical'],
  [6, 'Scabies', 'Medical'],
  [7, 'Skin Infection', 'Medical'],
  [8, 'Other Skin Diseases', 'Medical'],
  [9, 'Genitourinary Diseases', 'Medical'],
  [10, 'Musculoskeletal Diseases', 'Medical'],
  [11, 'Hypertension', 'Medical'],
  [12, 'Diabetes', 'Medical'],
  [13, 'Epilepsy', 'Medical'],
  [14, 'Eye Diseases', 'Medical'],
  [15, 'ENT Diseases', 'Medical'],
  [16, 'Other Medical Diseases', 'Medical'],
  [17, 'Fracture', 'Surgical'],
  [18, 'Burn', 'Surgical'],
  [19, 'Gunshot Wound (GSW)', 'Surgical'],
  [20, 'Other Wound', 'Surgical'],
  [21, 'Other Surgical', 'Surgical']
].map(([id, name, category]) => ({ id, name, category }));

const ageGroups = ['<5', '5-14', '15-17', '≥18'];
const genders = ['Male', 'Female'];
const dispositions = ['Discharged', 'Admitted', 'Referred to ED', 'Referred out'];
const wwOptions = ['WW', 'Non-WW'];

const $ = (id) => document.getElementById(id);
const getRecords = () => JSON.parse(localStorage.getItem('opd_records_v16') || '[]');
const setRecords = (records) => localStorage.setItem('opd_records_v16', JSON.stringify(records));
const getDoctor = () => localStorage.getItem('opd_doctor_name_v16') || '';
const setDoctor = (name) => localStorage.setItem('opd_doctor_name_v16', name);
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const state = {
  selectedDate: new Date().toISOString().slice(0, 10),
  editingId: null,
  gender: '',
  ageGroup: '',
  diagnoses: [],
  wwStatus: '',
  disposition: ''
};

function renderChoices(containerId, items, currentValue, onClick, allowDisabled = false) {
  const el = $(containerId);
  el.innerHTML = '';
  items.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'chip' + (currentValue === item ? ' active' : '');
    btn.textContent = item;
    btn.type = 'button';
    btn.onclick = () => onClick(item);
    el.appendChild(btn);
  });
}

function renderDiagnoses() {
  const grid = $('diagnosisGrid');
  grid.innerHTML = '';
  diagnoses.forEach(dx => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'diagnosis-card' + (state.diagnoses.includes(dx.id) ? ' active' : '');
    btn.innerHTML = `<div class="diagnosis-name">${dx.id}. ${dx.name}</div><div class="diagnosis-cat">${dx.category}</div>`;
    btn.onclick = () => toggleDiagnosis(dx.id);
    grid.appendChild(btn);
  });
}

function renderWw() {
  const surgicalSelected = state.diagnoses.some(id => diagnoses.find(d => d.id === id)?.category === 'Surgical');
  const el = $('wwGroup');
  el.innerHTML = '';
  wwOptions.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (state.wwStatus === item ? ' active' : '') + (!surgicalSelected ? ' disabled' : '');
    btn.textContent = item;
    if (surgicalSelected) btn.onclick = () => { state.wwStatus = item; renderWw(); renderSummary(); };
    el.appendChild(btn);
  });
  if (!surgicalSelected) state.wwStatus = '';
}

function resetForm() {
  state.editingId = null;
  state.gender = '';
  state.ageGroup = '';
  state.diagnoses = [];
  state.wwStatus = '';
  state.disposition = '';
  $('patientId').value = '';
  renderAllInputs();
}

function renderAllInputs() {
  renderChoices('genderGroup', genders, state.gender, (v) => { state.gender = v; renderAllInputs(); });
  renderChoices('ageGroup', ageGroups, state.ageGroup, (v) => { state.ageGroup = v; renderAllInputs(); });
  renderChoices('dispositionGroup', dispositions, state.disposition, (v) => { state.disposition = v; renderAllInputs(); });
  renderDiagnoses();
  renderWw();
}

function toggleDiagnosis(id) {
  if (state.diagnoses.includes(id)) {
    state.diagnoses = state.diagnoses.filter(x => x !== id);
  } else {
    if (state.diagnoses.length >= 2) {
      alert('You can choose up to 2 diagnoses only.');
      return;
    }
    state.diagnoses.push(id);
  }
  renderAllInputs();
}

function currentDayRecords() {
  return getRecords().filter(r => r.date === state.selectedDate && r.doctorName === getDoctor());
}

function summarize(records) {
  const summary = {
    total: records.length,
    male: 0,
    female: 0,
    medical: 0,
    surgical: 0,
    ww: 0,
    nonWw: 0,
    ageGender: {},
    pathology: {},
    dispositions: {}
  };

  ageGroups.forEach(age => summary.ageGender[age] = { Male: 0, Female: 0 });
  diagnoses.forEach(dx => summary.pathology[dx.name] = 0);
  dispositions.forEach(d => summary.dispositions[d] = 0);

  records.forEach(r => {
    if (r.gender === 'Male') summary.male += 1;
    if (r.gender === 'Female') summary.female += 1;
    if (summary.ageGender[r.ageGroup]?.[r.gender] !== undefined) summary.ageGender[r.ageGroup][r.gender] += 1;
    if (r.disposition) summary.dispositions[r.disposition] += 1;
    r.diagnoses.forEach(id => {
      const dx = diagnoses.find(d => d.id === id);
      if (!dx) return;
      summary.pathology[dx.name] += 1;
      if (dx.category === 'Medical') summary.medical += 1;
      if (dx.category === 'Surgical') summary.surgical += 1;
    });
    if (r.wwStatus === 'WW') summary.ww += 1;
    if (r.wwStatus === 'Non-WW') summary.nonWw += 1;
  });
  return summary;
}

function renderSummary() {
  const records = currentDayRecords();
  const s = summarize(records);

  $('statsGrid').innerHTML = [
    ['Total', s.total],
    ['Male', s.male],
    ['Female', s.female],
    ['Medical Dx', s.medical],
    ['Surgical Dx', s.surgical],
    ['WW / Non-WW', `${s.ww} / ${s.nonWw}`]
  ].map(([label, value]) => `<div class="stat-card"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`).join('');

  $('ageSummary').innerHTML = `
    <div class="summary-head">Age Group</div><div class="summary-head">Male</div><div class="summary-head">Female</div>
    ${ageGroups.map(age => `<div>${age}</div><div>${s.ageGender[age].Male}</div><div>${s.ageGender[age].Female}</div>`).join('')}
  `;

  $('pathologySummary').innerHTML = diagnoses.map(dx => `<div class="summary-item"><span>${dx.id}. ${dx.name}</span><strong>${s.pathology[dx.name]}</strong></div>`).join('');
  $('dispositionSummary').innerHTML = dispositions.map(d => `<div class="summary-item"><span>${d}</span><strong>${s.dispositions[d]}</strong></div>`).join('');

  renderRecordsTable(records);
}

function renderRecordsTable(records = currentDayRecords()) {
  $('dailyRecordCount').textContent = `${records.length} record(s) for ${state.selectedDate}`;
  const tbody = $('recordsTable');
  tbody.innerHTML = '';
  records.sort((a,b)=>a.time.localeCompare(b.time)).forEach(r => {
    const tr = document.createElement('tr');
    const dxNames = r.diagnoses.map(id => diagnoses.find(d => d.id === id)?.name).filter(Boolean).join(' + ');
    const cat = r.diagnoses.some(id => diagnoses.find(d => d.id === id)?.category === 'Surgical') ? 'Surgical' : 'Medical';
    tr.innerHTML = `
      <td>${r.time}</td>
      <td>${r.patientId}</td>
      <td>${r.gender}</td>
      <td>${r.ageGroup}</td>
      <td>${dxNames}</td>
      <td>${cat}</td>
      <td>${r.wwStatus || '-'}</td>
      <td>${r.disposition}</td>
      <td><button class="ghost small" data-edit="${r.id}">Edit</button></td>
      <td><button class="ghost small" data-del="${r.id}">Delete</button></td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('[data-edit]').forEach(btn => btn.onclick = () => loadForEdit(btn.dataset.edit));
  tbody.querySelectorAll('[data-del]').forEach(btn => btn.onclick = () => deleteRecord(btn.dataset.del));
}

function validateForm() {
  const patientId = $('patientId').value.trim();
  if (!getDoctor()) return 'Please enter doctor name first.';
  if (!patientId) return 'Patient ID is required.';
  if (!state.gender) return 'Gender is required.';
  if (!state.ageGroup) return 'Age group is required.';
  if (!state.diagnoses.length) return 'At least one diagnosis is required.';
  if (!state.disposition) return 'Disposition is required.';
  const hasSurgical = state.diagnoses.some(id => diagnoses.find(d => d.id === id)?.category === 'Surgical');
  if (hasSurgical && !state.wwStatus) return 'Choose WW or Non-WW for surgical cases.';
  return '';
}

function saveRecord() {
  const error = validateForm();
  if (error) return alert(error);
  const patientId = $('patientId').value.trim();
  const records = getRecords();
  const existingSameDay = records.find(r => r.date === state.selectedDate && r.doctorName === getDoctor() && r.patientId === patientId && r.id !== state.editingId);
  if (existingSameDay && !confirm('This patient ID already exists today for this doctor. Save anyway?')) return;

  const record = {
    id: state.editingId || uid(),
    date: state.selectedDate,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    doctorName: getDoctor(),
    patientId,
    gender: state.gender,
    ageGroup: state.ageGroup,
    diagnoses: [...state.diagnoses],
    wwStatus: state.wwStatus,
    disposition: state.disposition
  };

  let next = records;
  if (state.editingId) next = records.map(r => r.id === state.editingId ? record : r);
  else next = [...records, record];
  setRecords(next);
  resetForm();
  renderSummary();
  switchTab('summary');
}

function loadForEdit(id) {
  const record = getRecords().find(r => r.id === id);
  if (!record) return;
  state.editingId = record.id;
  state.selectedDate = record.date;
  $('workDate').value = record.date;
  $('patientId').value = record.patientId;
  state.gender = record.gender;
  state.ageGroup = record.ageGroup;
  state.diagnoses = [...record.diagnoses];
  state.wwStatus = record.wwStatus;
  state.disposition = record.disposition;
  renderAllInputs();
  renderSummary();
  switchTab('entry');
}

function deleteRecord(id) {
  if (!confirm('Delete this record?')) return;
  setRecords(getRecords().filter(r => r.id !== id));
  renderSummary();
}

function exportDayXlsx() {
  const doctor = getDoctor();
  const records = currentDayRecords();
  if (!doctor) return alert('Please set doctor name first.');
  if (!records.length) return alert('No records for selected day.');
  const s = summarize(records);

  const lineList = records.map(r => ({
    Date: r.date,
    Time: r.time,
    Doctor: r.doctorName,
    'Patient ID': r.patientId,
    Gender: r.gender,
    'Age Group': r.ageGroup,
    'Diagnosis 1': diagnoses.find(d => d.id === r.diagnoses[0])?.name || '',
    'Diagnosis 2': diagnoses.find(d => d.id === r.diagnoses[1])?.name || '',
    Category: r.diagnoses.some(id => diagnoses.find(d => d.id === id)?.category === 'Surgical') ? 'Surgical' : 'Medical',
    WW: r.wwStatus || '',
    Disposition: r.disposition
  }));

  const summaryRows = [
    ['Date', state.selectedDate],
    ['Doctor', doctor],
    ['Total records', s.total],
    ['Male', s.male],
    ['Female', s.female],
    ['Medical diagnoses', s.medical],
    ['Surgical diagnoses', s.surgical],
    ['WW', s.ww],
    ['Non-WW', s.nonWw],
    [],
    ['Age x Gender', '', ''],
    ['Age Group', 'Male', 'Female'],
    ...ageGroups.map(age => [age, s.ageGender[age].Male, s.ageGender[age].Female]),
    [],
    ['Pathology', 'Count'],
    ...diagnoses.map(dx => [dx.name, s.pathology[dx.name]]),
    [],
    ['Disposition', 'Count'],
    ...dispositions.map(d => [d, s.dispositions[d]])
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lineList), 'Line List');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Daily Summary');
  const safeDoctor = doctor.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '');
  XLSX.writeFile(wb, `OPD_${state.selectedDate}_${safeDoctor}.xlsx`);
}

function backupJson() {
  const blob = new Blob([JSON.stringify({ doctorName: getDoctor(), records: getRecords() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `OPD_Backup_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function restoreJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.doctorName) setDoctor(data.doctorName);
      if (Array.isArray(data.records)) setRecords(data.records);
      updateDoctorUi();
      renderSummary();
      alert('Backup restored successfully.');
    } catch {
      alert('Invalid backup file.');
    }
  };
  reader.readAsText(file);
}

function updateDoctorUi() {
  const doctor = getDoctor();
  $('doctorDisplay').textContent = doctor || 'Not set';
}

function switchTab(name) {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.toggle('active', panel.id === name));
  if (name !== 'entry') renderSummary();
}

function initDoctorDialog() {
  const dialog = $('doctorDialog');
  $('settingsBtn').onclick = () => {
    $('doctorNameInput').value = getDoctor();
    dialog.showModal();
  };
  $('saveDoctorBtn').onclick = (e) => {
    e.preventDefault();
    const name = $('doctorNameInput').value.trim();
    if (!name) return alert('Enter doctor name.');
    setDoctor(name);
    updateDoctorUi();
    dialog.close();
    renderSummary();
  };
  if (!getDoctor()) setTimeout(() => dialog.showModal(), 350);
}

function init() {
  $('workDate').value = state.selectedDate;
  $('workDate').onchange = (e) => { state.selectedDate = e.target.value; renderSummary(); };
  $('saveBtn').onclick = saveRecord;
  $('resetBtn').onclick = resetForm;
  $('exportXlsxBtn').onclick = exportDayXlsx;
  $('backupBtn').onclick = backupJson;
  $('restoreInput').onchange = (e) => e.target.files[0] && restoreJson(e.target.files[0]);
  document.querySelectorAll('.tab').forEach(tab => tab.onclick = () => switchTab(tab.dataset.tab));
  updateDoctorUi();
  initDoctorDialog();
  renderAllInputs();
  renderSummary();
}

init();
