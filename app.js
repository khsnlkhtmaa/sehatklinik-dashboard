const STORAGE_KEY = "sehatklinik-patients";
const form = document.getElementById("patientForm");
const birthDateInput = document.getElementById("birthDate");
const ageInput = document.getElementById("age");
const tableBody = document.getElementById("patientTable");
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");
let patients = loadPatients();
let noticeTimer;

birthDateInput.max = new Date().toISOString().split("T")[0];

document.getElementById("todayDate").textContent =
  new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());

function loadPatients() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function calculateAge(dateString) {
  if (!dateString) return null;

  const birth = new Date(`${dateString}T00:00:00`);
  const today = new Date();
  if (Number.isNaN(birth.getTime()) || birth > today) return null;

  let age = today.getFullYear() - birth.getFullYear();
  const birthdayHasPassed =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());

  if (!birthdayHasPassed) age--;
  return age;
}

birthDateInput.addEventListener("input", () => {
  const age = calculateAge(birthDateInput.value);
  ageInput.value = age === null ? "" : `${age} tahun`;
});

form.addEventListener("reset", () => {
  setTimeout(() => {
    ageInput.value = "";
  }, 0);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const age = calculateAge(formData.get("birthDate"));
  if (age === null) {
    showNotice("Tanggal lahir tidak valid.");
    return;
  }

  const patient = {
    id: createId(),
    name: String(formData.get("name")).trim(),
    nik: String(formData.get("nik")).trim(),
    birthDate: String(formData.get("birthDate")),
    age,
    gender: String(formData.get("gender")),
    phone: String(formData.get("phone")).trim(),
    address: String(formData.get("address")).trim(),
    registeredAt: new Date().toISOString()
  };

  patients.unshift(patient);
  savePatients();
  renderPatients(searchInput.value);
  form.reset();
  ageInput.value = "";
  showNotice("Data pasien berhasil disimpan.");
});

searchInput.addEventListener("input", () => renderPatients(searchInput.value));

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-id]");
  if (!button) return;

  const patient = patients.find((item) => item.id === button.dataset.deleteId);
  if (!patient) return;

  if (window.confirm(`Hapus data pasien ${patient.name}?`)) {
    patients = patients.filter((item) => item.id !== patient.id);
    savePatients();
    renderPatients(searchInput.value);
    showNotice("Data pasien telah dihapus.");
  }
});

function createId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function savePatients() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  } catch {
    showNotice("Data gagal disimpan. Periksa ruang penyimpanan browser.");
  }
}

function formatDate(dateString) {
  if (!dateString) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(dateString));
}

function makeCell(text, className = "") {
  const cell = document.createElement("td");
  if (className) cell.className = className;
  cell.textContent = text || "—";
  return cell;
}

function renderPatients(query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase("id");
  const visiblePatients = patients.filter((patient) =>
    patient.name.toLocaleLowerCase("id").includes(normalizedQuery) ||
    (patient.nik || "").toLocaleLowerCase("id").includes(normalizedQuery)
  );

  tableBody.replaceChildren();

  visiblePatients.forEach((patient) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const name = document.createElement("div");
    name.className = "patient-name";
    name.textContent = patient.name;

    const id = document.createElement("div");
    id.className = "patient-id";
    id.textContent = patient.nik ? `NIK: ${patient.nik}` : "NIK belum diisi";

    nameCell.append(name, id);
    row.appendChild(nameCell);

    const recalculatedAge = calculateAge(patient.birthDate);
    row.appendChild(makeCell(`${recalculatedAge ?? patient.age} tahun`));

    const genderCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "gender-badge";
    badge.textContent = patient.gender;
    genderCell.appendChild(badge);
    row.appendChild(genderCell);

    row.appendChild(makeCell(patient.phone));
    row.appendChild(makeCell(formatDate(patient.registeredAt)));

    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.dataset.deleteId = patient.id;
    deleteButton.textContent = "Hapus";
    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);

    tableBody.appendChild(row);
  });

  emptyState.hidden = visiblePatients.length > 0;
  emptyState.textContent = patients.length === 0
    ? "Belum ada data pasien. Tambahkan pasien melalui formulir di atas."
    : "Pasien tidak ditemukan.";

  document.getElementById("totalPatients").textContent = patients.length;
  document.getElementById("malePatients").textContent =
    patients.filter((patient) => patient.gender === "Laki-laki").length;
  document.getElementById("femalePatients").textContent =
    patients.filter((patient) => patient.gender === "Perempuan").length;
}

function showNotice(message) {
  const notice = document.getElementById("notice");
  notice.textContent = message;
  notice.classList.add("show");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove("show"), 2600);
}

renderPatients();
