let sports = [];
let teams = [];
let matches = [];
let socio = [];
let editingItem = null;

// Load from DB
async function fetchData() {
  try {
    const res = await fetch('admin.php?api=getAll');
    const data = await res.json();
    sports = data.sports || [];
    teams = data.teams || [];
    matches = data.matches || [];
    socio = data.socio || [];

    // Initialize missing properties for teams
    teams.forEach(team => {
      if (!team.totalScore) team.totalScore = 0;
      if (!team.wins) team.wins = 0;
      if (!team.losses) team.losses = 0;
      if (!team.captain) team.captain = 'N/A';
      if (!team.color) team.color = '#000000';
    });

    loadDashboard();
    loadSports();
    loadTeams();
    loadMatches();
    loadSocio(); // <-- Add this line
    renderMatchSummary(matches);
    populateSportsDropdown
();
    renderTop3Leaderboard(data.teams);
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}



function populateSportsDropdown() {
  const sportSelect = document.getElementById("matchSport");
  const categorySelect = document.getElementById("matchCategory");

  if (!sportSelect || !categorySelect) {
    console.error("Dropdown elements not found");
    return;
  }

  // Reset
  sportSelect.innerHTML = '<option value="">Select Sport</option>';
  categorySelect.innerHTML = '<option value="">Select Category</option>';

  // --- Group sports by name ---
  const grouped = {};
  sports.forEach(s => {
    const id = s.id || s.sportsId; // <-- handles both id and sportsId
    if (!id) return;

    const name = s.name || "Unnamed";
    const categories = s.categories || s.category || ""; // <-- handles categories/category

    if (!grouped[name]) grouped[name] = { id, categories: [] };

    if (categories) {
      categories.split(",").map(c => c.trim()).forEach(c => {
        if (c && !grouped[name].categories.includes(c)) {
          grouped[name].categories.push(c);
        }
      });
    }
  });

  console.log("Grouped sports:", grouped); // 🔎 see what the API gave

  // --- Populate sport dropdown ---
  Object.entries(grouped).forEach(([name, data]) => {
    const opt = document.createElement("option");
    opt.value = data.id; // save ID
    opt.textContent = name; // show name
    sportSelect.appendChild(opt);
  });

  // --- Listen for sport change ---
  sportSelect.addEventListener("change", function () {
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    const selectedName = this.options[this.selectedIndex].text;
    const data = grouped[selectedName];

    console.log("Selected sport:", selectedName, data); // 🔎 check selected

    if (data && data.categories.length > 0) {
      console.log("Categories for this sport:", data.categories); // 🔎 log categories
      data.categories.forEach(cat => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        categorySelect.appendChild(opt);
      });
    } else {
      console.log("No categories found for:", selectedName);
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "N/A";
      categorySelect.appendChild(opt);
    }
  });
}




//for debugging lng
console.log("Sports from API:", sports);







// Tabs
function showTab(tabName, event) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(tabName).classList.add('active');
  if (event) event.target.classList.add('active');

  // Hide status filters unless matches tab is shown
  const statusFilters = document.getElementById('matchStatusFilters');
  if (statusFilters) {
    statusFilters.style.display = (tabName === 'matches' && matchCategory) ? 'block' : 'none';
  }
}

// Dashboard
function loadDashboard() {
  document.getElementById('totalSports').textContent = sports.length;
  document.getElementById('totalSocio').textContent = socio.length;
  document.getElementById('totalTeams').textContent = teams.length;
  document.getElementById('totalMatches').textContent = matches.length;
  document.getElementById('completedMatches').textContent = matches.filter(m => m.status === 'completed').length;

  const leaderboard = document.getElementById('overallLeaderboard');
  const sortedTeams = [...teams].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
  leaderboard.innerHTML = sortedTeams.map((team, i) => `
    <div class="team-card rank-${i + 1 <= 3 ? i + 1 : ''}">
      <div class="rank-badge">${i + 1}</div>
      <div class="team-info">
        <h3>${team.name}</h3>
        <p>Captain: ${team.captain || 'N/A'}</p>
        <p>W:${team.wins || 0} - L:${team.losses || 0}</p>
      </div>
      <div class="team-score">${team.totalScore || 0}</div>
    </div>`).join('');
}

// Sports
function loadSports() {
  const grid = document.getElementById('sportsGrid');
  grid.innerHTML = sports.map(s => `
    <div class="card">
      <h3>${s.name}</h3>
      <p><strong>Category:</strong> ${s.category}</p>
      <button class="btn btn-warning" onclick="editSport(${s.id})"><i class="fas fa-edit"></i>Edit</button>
      <button class="btn btn-danger" onclick="deleteSport(${s.id})"><i class="fas fa-trash"></i>Delete</button>
    </div>`).join('');
}

async function saveSport(e) {
  e.preventDefault();
  try {
    const sport = {
      name: document.getElementById('sportName').value,
      category: document.getElementById('sportCategory').value,
      id: editingItem
    };

    if (editingItem) {
      await fetch('admin.php?api=updateSport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sport)
      });
    } else {
      await fetch('admin.php?api=addSport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sport)
      });
    }
    closeModal('sportModal');
    editingItem = null;
    fetchData();
  } catch (error) {
    console.error('Error saving sport:', error);
  }
}

function editSport(id) {
  const s = sports.find(x => x.sportsId == id);
  if (s) {
    document.getElementById('sportName').value = s.name;
    document.getElementById('sportCategory').value = s.category;
    document.getElementById('sportModalTitle').textContent = 'Edit Sport/Event';
    editingItem = id;
    openModal('sportModal');
  }
}

async function deleteSport(id) {
  if (confirm('Are you sure you want to delete this sport?')) {
    try {
      await fetch('admin.php?api=deleteSport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting sport:', error);
    }
  }
}

// Teams
function loadTeams() {
  const g = document.getElementById('teamsGrid');
  g.innerHTML = teams.map(t => `
    <div class="card">
      <h3>${t.name}</h3>
      <p><strong>Color:</strong> <span style="background-color: ${t.color}; padding: 2px 8px; border-radius: 3px;">${t.color}</span></p>
      <p><strong>Total Score:</strong> ${t.totalScore || 0}</p>
      <button class="btn btn-warning" onclick="editTeam(${t.id})"><i class="fas fa-edit"></i>Edit</button>
      <button class="btn btn-danger" onclick="deleteTeam(${t.id})"><i class="fas fa-trash"></i>Delete</button>
    </div>`).join('');
}

async function saveTeam(e) {
  e.preventDefault();
  try {
    const t = {
      name: document.getElementById('teamName').value,
      color: document.getElementById('teamColor').value,
      id: editingItem
    };

    if (editingItem) {
      await fetch('admin.php?api=updateTeam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(t)
      });
    } else {
      await fetch('admin.php?api=addTeam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(t)
      });
    }
    closeModal('teamModal');
    editingItem = null;
    fetchData();
  } catch (error) {
    console.error('Error saving team:', error);
  }
}

function editTeam(id) {
  const t = teams.find(x => x.id == id);
  if (t) {
    document.getElementById('teamName').value = t.name;
    document.getElementById('teamColor').value = t.color;
    document.getElementById('teamModalTitle').textContent = 'Edit Team';
    editingItem = id;
    openModal('teamModal');
  }
}

async function deleteTeam(id) {
  if (confirm('Are you sure you want to delete this team?')) {
    try {
      await fetch('admin.php?api=deleteTeam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting team:', error);
    }
  }
}

// Matches
function loadMatches() {
  const c = document.getElementById('matchesList');
  if (matches.length === 0) {
    c.innerHTML = '<div style="text-align: center; color: #6c757d; padding: 40px;">No matches scheduled. Click "Schedule Match" to get started.</div>';
  } else {
    c.innerHTML = matches.map(m => {
      const t1 = teams.find(t => t.id == m.team1Id)?.name || "TBD";
      const t2 = teams.find(t => t.id == m.team2Id)?.name || "TBD";
      const s = sports.find(s => s.id == m.sportsId)?.name || "Unknown";
      const c = sports.find(s => s.id == m.category)?.name || "N/A";
      const statusClass = m.status === 'completed' ? 'completed' : m.status === 'ongoing' ? 'ongoing' : 'scheduled';

      return `
        <div class="match-card ${statusClass}">
          <div class="match-teams">
            <strong>${t1}</strong> vs <strong>${t2}</strong>
            <span class="score">${m.score1 || 0} - ${m.score2 || 0}</span>
          </div>
          <div class="match-details">
            <span class="sport">${s}</span> @ <span>${c}</span> @ <span class="venue">${m.venue}</span> - <span class="date">${formatDate(m.date)}</span>
            <span class="status status-${statusClass}">${m.status}</span>
          </div>
          <div class="match-actions">
  ${m.status !== 'completed' ? `
    <button class="btn btn-warning" onclick="editMatch(${m.id})"><i class="fas fa-edit"></i>Edit</button>
    <button class="btn btn-info" onclick="quickUpdateMatch(${m.id})"><i class="fas fa-bolt"></i> Quick Update</button>
  ` : `
    <span style="color:#6c757d;font-size:0.85em;">Locked (Completed)</span>
  `}
  <button class="btn btn-danger" onclick="deleteMatch(${m.id})"><i class="fas fa-trash"></i>Delete</button>
</div>


          <!-- Hidden Quick Update Form -->
          <div id="quickUpdateForm-${m.id}" class="quick-update-form" style="display:none; margin-top:10px; padding:10px; background:#f9f9f9; border-radius:6px;">
            <label>Score ${t1}:</label>
            <input type="number" id="quickScore1-${m.id}" value="${m.score1 || 0}" style="width:60px; margin-right:10px;">
            <label>Score ${t2}:</label>
            <input type="number" id="quickScore2-${m.id}" value="${m.score2 || 0}" style="width:60px; margin-right:10px;">
            
            <label>Status:</label>
            <select id="quickStatus-${m.id}">
              <option value="scheduled" ${m.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="ongoing" ${m.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
              <option value="completed" ${m.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>

            <button class="btn btn-success" onclick="saveQuickUpdate(${m.id})"><i class="fas fa-check"></i> Save</button>
            <button class="btn btn-secondary" onclick="cancelQuickUpdate(${m.id})"><i class="fas fa-times"></i> Cancel</button>
          </div>
        </div>`;
    }).join('');
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function saveMatch(e) {
  e.preventDefault();
  try {
    const m = {
      sportsId: parseInt(document.getElementById('matchSport').value),
      team1Id: parseInt(document.getElementById('matchTeam1').value),
      team2Id: parseInt(document.getElementById('matchTeam2').value),
      date: document.getElementById('matchDateTime').value,
      venue: document.getElementById('matchVenue').value,
      id: editingItem,
    };

    if (m.team1Id === m.team2Id) {
      alert('Please select different teams for Team 1 and Team 2');
      return;
    }

    if (editingItem) {
      await fetch('admin.php?api=updateMatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(m)
      });
    } else {
      await fetch('admin.php?api=addMatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(m)
      });
    }

    closeModal('matchModal');
    editingItem = null;
    fetchData();
  } catch (error) {
    console.error('Error saving match:', error);
  }
}

function editMatch(id) {
  const m = matches.find(x => x.id == id);
  if (m) {
    document.getElementById('matchSport').value = m.sportsId;
    document.getElementById('matchCategory').value = m.category;
    document.getElementById('matchTeam1').value = m.team1Id;
    document.getElementById('matchTeam2').value = m.team2Id;
    document.getElementById('matchDateTime').value = m.date;
    document.getElementById('matchVenue').value = m.venue;
    document.getElementById('matchScore1').value = m.score1 || 0;
    document.getElementById('matchScore2').value = m.score2 || 0;
    document.getElementById('matchStatus').value = m.status || 'scheduled';
    editingItem = id;
    openModal('matchModal');
  }
}

async function deleteMatch(id) {
  if (confirm('Are you sure you want to delete this match?')) {
    try {
      await fetch('admin.php?api=deleteMatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting match:', error);
    }
  }
}

// Quick Update functions
function quickUpdateMatch(id) {
  const form = document.getElementById(`quickUpdateForm-${id}`);
  form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

async function saveQuickUpdate(id) {
  const match = matches.find(m => m.id == id);
  if (!match) return;

  const score1 = parseInt(document.getElementById(`quickScore1-${id}`).value) || 0;
  const score2 = parseInt(document.getElementById(`quickScore2-${id}`).value) || 0;
  const status = document.getElementById(`quickStatus-${id}`).value;

  const updatedMatch = {
    ...match,
    score1,
    score2,
    status
  };

  try {
    await fetch('admin.php?api=updateMatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedMatch)
    });
    fetchData();
  } catch (error) {
    console.error('Error saving quick update:', error);
  }
}

function cancelQuickUpdate(id) {
  const form = document.getElementById(`quickUpdateForm-${id}`);
  form.style.display = 'none';
}

// Modal utilities
function openModal(id) {
  document.getElementById(id).style.display = 'block';
  if (!editingItem) {
    if (id === 'sportModal') document.getElementById('sportModalTitle').textContent = 'Add Sport/Event';
    if (id === 'teamModal') document.getElementById('teamModalTitle').textContent = 'Add Team';
    if (id === 'matchModal') document.getElementById('matchModalTitle').textContent = 'Schedule Match';
    if (id === 'socioModal') document.getElementById('socioModalTitle').textContent = 'Add Socio Event';
  }
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
  editingItem = null;
  const form = document.getElementById(id).querySelector('form');
  if (form) form.reset();
}

// Close modal when clicking outside
window.onclick = function(event) {
  if (event.target.classList.contains('modal')) {
    event.target.style.display = 'none';
    editingItem = null;
    const form = event.target.querySelector('form');
    if (form) form.reset();
  }
}

// Open full leaderboard modal
function openLeaderboardModal() {
  document.getElementById("leaderboardModal").style.display = "flex";
  renderFullLeaderboard();
}

// Render only top 3 in dashboard
function renderTop3Leaderboard(teams) {
  let sorted = [...teams].sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore);
  let top3 = sorted.slice(0, 3);
  let container = document.getElementById("overallLeaderboard");
  container.innerHTML = "";

  top3.forEach((team, i) => {
    container.innerHTML += `
      <div class="team-card rank-${i+1}">
        <div class="rank-badge">#${i+1}</div>
        <div class="team-info">
          <h3>${team.name}</h3>
          <p>Wins: ${team.wins} | Losses: ${team.losses}</p>
        </div>
        <div class="team-score">${team.totalScore}</div>
      </div>`;
  });
}

// Render full leaderboard in modal
function renderFullLeaderboard() {
  fetch("admin.php?api=getAll")
    .then(res => res.json())
    .then(data => {
      let sorted = [...data.teams].sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore);
      let container = document.getElementById("fullLeaderboard");
      container.innerHTML = "";
      sorted.forEach((team, i) => {
        container.innerHTML += `
          <div class="team-card rank-${i+1}">
            <div class="rank-badge">#${i+1}</div>
            <div class="team-info">
              <h3>${team.name}</h3>
              <p>Wins: ${team.wins} | Losses: ${team.losses}</p>
            </div>
            <div class="team-score">${team.totalScore}</div>
          </div>`;
      });
    });
}

function renderMatchSummary(matches) {
  const ongoingList = document.getElementById("ongoingList");
  const scheduledList = document.getElementById("scheduledList");
  const completedList = document.getElementById("completedList");

  // clear old
  ongoingList.innerHTML = "";
  scheduledList.innerHTML = "";
  completedList.innerHTML = "";

  // sort by date
  let sorted = [...matches].sort((a, b) => new Date(a.date) - new Date(b.date));

  // filter by status
  let ongoing = sorted.filter(m => m.status === "ongoing");
  let scheduled = sorted.filter(m => m.status === "scheduled");
  let completed = sorted.filter(m => m.status === "completed");

  const teamName = id => teams.find(t => t.id == id)?.name || "TBD";
  const sportName = id => sports.find(s => s.id == id)?.name || "Unknown";

  // Ongoing → only 3
  ongoing.slice(0, 3).forEach(m => {
    ongoingList.innerHTML += `
      <p>
        <strong>${teamName(m.team1Id)}</strong> ${m.score1 ?? 0} - ${m.score2 ?? 0} <strong>${teamName(m.team2Id)}</strong>
        <small> (${sportName(m.sportsId)})</small>
      </p>`;
  });

  // Scheduled → only 3
  scheduled.slice(0, 3).forEach(m => {
    scheduledList.innerHTML += `
      <p>
        <strong>${teamName(m.team1Id)}</strong> vs <strong>${teamName(m.team2Id)}</strong>
        <small>@ ${m.venue} • ${new Date(m.date).toLocaleString()}</small>
      </p>`;
  });

  // Completed → only 3
  completed.slice(0, 3).forEach(m => {
    completedList.innerHTML += `
      <p>
        <strong>${teamName(m.team1Id)}</strong> ${m.score1} - ${m.score2} <strong>${teamName(m.team2Id)}</strong>
        <small> (${sportName(m.sportsId)})</small>
      </p>`;
  });
}

// Socio
function loadSocio() {
  const grid = document.getElementById('socioGrid');
  grid.innerHTML = socio.map(e => `
    <div class="card">
      <h3>${e.name}</h3>
      <p><strong>Category:</strong> ${e.category}</p>
      <button class="btn btn-warning" onclick="editSocio(${e.id})"><i class="fas fa-edit"></i>Edit</button>
      <button class="btn btn-danger" onclick="deleteSocio(${e.id})"><i class="fas fa-trash"></i>Delete</button>
    </div>
  `).join('');
}

async function saveSocio(e) {
  e.preventDefault();
  try {
    const socioItem = {
      name: document.getElementById('socioName').value,
      category: document.getElementById('socioCategory').value,
      id: editingItem
    };

    if (editingItem) {
      await fetch('admin.php?api=updateSocio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(socioItem)
      });
    } else {
      await fetch('admin.php?api=addSocio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(socioItem)
      });
    }
    closeModal('socioModal');
    editingItem = null;
    fetchData();
  } catch (error) {
    console.error('Error saving socio:', error);
  }
}

function editSocio(id) {
  const s = socio.find(x => x.id == id);
  if (s) {
    document.getElementById('socioName').value = s.name;
    document.getElementById('socioCategory').value = s.category;
    document.getElementById('socioModalTitle').textContent = 'Edit Socio Event';
    editingItem = id;
    openModal('socioModal');
  }
}

async function deleteSocio(id) {
  if (confirm('Are you sure you want to delete this socio event?')) {
    try {
      await fetch('admin.php?api=deleteSocio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting socio:', error);
    }
  }
}

let matchCategory = 'sports'; // Default
let matchStatus = 'ongoing';  // Default

function setMatchCategory(category) {
  matchCategory = category;
  // Show status filter buttons
  document.getElementById('matchStatusFilters').style.display = 'block';
  // Highlight active category
  document.querySelectorAll('.match-category-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === category);
  });
  // Reset status to 'ongoing' when switching category
  setMatchStatus('ongoing');
}

function setMatchStatus(status) {
  matchStatus = status;
  // Highlight active status
  document.querySelectorAll('.match-status-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.status === status);
  });
  renderFilteredMatches();
}

function renderFilteredMatches() {
  const container = document.getElementById('filteredMatchesList');
  let filtered = matches.filter(m => {
    // Filter by status
    if (String(m.status).toLowerCase() !== matchStatus) return false;
    // Filter by category and foreign key
    if (matchCategory === 'sports') {
      return m.sportId && sports.some(s => s.id == m.sportId);
    } else if (matchCategory === 'socio') {
      return m.socioId && socio.some(s => s.id == m.socioId);
    }
    return false;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align:center;color:#6c757d;padding:40px;">No matches found for this filter.</div>`;
    return;
  }

  container.innerHTML = filtered.map(m => {
    const t1 = teams.find(t => t.id == m.team1Id)?.name || "TBD";
    const t2 = teams.find(t => t.id == m.team2Id)?.name || "TBD";
    let s = "";
    if (matchCategory === 'sports') {
      s = sports.find(s => s.id == m.sportId)?.name || "Unknown";
      c = sports.find(c=> c.id == m.sportId)?.name || "Unknown";
    } else if (matchCategory === 'socio') {
      s = socio.find(s => s.id == m.socioId)?.name || "Unknown";
    }
    const statusClass = m.status === 'completed' ? 'completed' : m.status === 'ongoing' ? 'ongoing' : 'scheduled';

    return `
      <div class="match-card ${statusClass}">
        <div class="match-teams">
          <strong>${t1}</strong> vs <strong>${t2}</strong>
          <span class="score">${m.score1 || 0} - ${m.score2 || 0}</span>
        </div>
        <div class="match-details">
          <span class="sport">${s}</span> @ <span> ${c} </span> @ <span class="venue">${m.venue}</span> - <span class="date">${formatDate(m.date)}</span>
          <span class="status status-${statusClass}">${m.status}</span>
        </div>
        <div class="match-actions">
          ${m.status !== 'completed' ? `
            <button class="btn btn-warning" onclick="editMatch(${m.id})"><i class="fas fa-edit"></i>Edit</button>
            <button class="btn btn-info" onclick="quickUpdateMatch(${m.id})"><i class="fas fa-bolt"></i> Quick Update</button>
          ` : `
            <span style="color:#6c757d;font-size:0.85em;">Locked (Completed)</span>
          `}
          <button class="btn btn-danger" onclick="deleteMatch(${m.id})"><i class="fas fa-trash"></i>Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

// Call this when opening the modal for Sports
function openAddMatchModalForSports() {
  document.getElementById('matchModalTitle').textContent = 'Add Sports Match';
  document.getElementById('sportDropdownGroup').style.display = '';
  document.getElementById('socioDropdownGroup').style.display = 'none';
  populateSportsDropdown();
  openModal('matchModal');
}

// Call this when opening the modal for Socio
function openAddMatchModalForSocio() {
  document.getElementById('matchModalTitle').textContent = 'Add Socio Match';
  document.getElementById('sportDropdownGroup').style.display = 'none';
  document.getElementById('socioDropdownGroup').style.display = '';
  populateSocioDropdown();
  openModal('matchModal');
}

// Populate sports dropdown
function populateSportsDropdown() {
  const sportSelect = document.getElementById('matchSport');
  sportSelect.innerHTML = '<option value="">Select Sport</option>';
  sports.forEach(sport => {
    sportSelect.innerHTML += `<option value="${sport.id}">${sport.name}</option>`;
  });
}

// Populate socio dropdown
function populateSocioDropdown() {
  const socioSelect = document.getElementById('matchSocio');
  socioSelect.innerHTML = '<option value="">Select Socio Event</option>';
  socio.forEach(s => {
    socioSelect.innerHTML += `<option value="${s.id}">${s.name}</option>`;
  });
}

// Update saveMatch to use correct foreign key
async function saveMatch(e) {
  e.preventDefault();
  try {
    let m = {
      team1Id: parseInt(document.getElementById('matchTeam1').value),
      team2Id: parseInt(document.getElementById('matchTeam2').value),
      date: document.getElementById('matchDateTime').value,
      venue: document.getElementById('matchVenue').value,
      id: editingItem,
    };

    // Determine if this is a sports or socio match
    if (document.getElementById('sportDropdownGroup').style.display !== 'none') {
      m.sportsId = parseInt(document.getElementById('matchSport').value);
      m.socioId = null;
    } else {
      m.socioId = parseInt(document.getElementById('matchSocio').value);
      m.sportsId = null;
    }

    if (m.team1Id === m.team2Id) {
      alert('Please select different teams for Team 1 and Team 2');
      return;
    }

    if (editingItem) {
      await fetch('admin.php?api=updateMatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(m)
      });
    } else {
      await fetch('admin.php?api=addMatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(m)
      });
    }

    closeModal('matchModal');
    editingItem = null;
    fetchData();
  } catch (error) {
    console.error('Error saving match:', error);
  }
}

document.getElementById('addMatchBtn').onclick = function() {
  if (matchCategory === 'sports') {
    openAddMatchModalForSports();
  } else if (matchCategory === 'socio') {
    openAddMatchModalForSocio();
  } else {
    alert('Please select a category first.');
  }
};

// Call this after fetching data
function loadMatches() {
  setMatchCategory(matchCategory); // This will also call renderFilteredMatches
}



document.addEventListener('DOMContentLoaded', fetchData);
