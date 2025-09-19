function openListModal(title, type) {
  const modal = document.getElementById("listModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalList = document.getElementById("modalList");
  
  if (!modal || !modalTitle || !modalList) {
    console.error("List modal elements not found");
    return;
  }

  modalTitle.textContent = title;
  let itemsHtml = "";

  

  // Teams
  if (type === "teams") {
    itemsHtml = teams.map(t => `
      <div class="card">
        <h3>${t.name}</h3>
        <p><strong>Color:</strong> 
          <span style="background:${t.color || '#000'};color:#fff;padding:2px 6px;border-radius:3px;">
            ${t.color || 'N/A'}
          </span>
        </p>
        <p><strong>Wins:</strong> ${t.wins || 0} | <strong>Losses:</strong> ${t.losses || 0}</p>
        <p><strong>Total Score:</strong> ${t.totalScore || 0}</p>
      </div>
    `).join('');
  }


// Sports
// Sports
if (type === "sports") {
  itemsHtml = sports.map(e => `
    <div class="card">
      <h3>${e.name}</h3>
      <p><strong>Categories:</strong> ${e.categories && e.categories.trim() ? e.categories : 'N/A'}</p>
    </div>
  `).join('');
}



  // Matches
  if (["matches", "completed", "ongoing", "scheduled"].includes(type)) {
    const filteredMatches = matches.filter(m => {
      if (type === "completed") return String(m.status).toLowerCase() === "completed";
      if (type === "ongoing") return String(m.status).toLowerCase() === "ongoing";
      if (type === "scheduled") return String(m.status).toLowerCase() === "scheduled";
      return true;
    });

    itemsHtml = filteredMatches.map(m => {
      const t1 = teams.find(t => t.id == m.team1Id)?.name || "TBD";
      const t2 = teams.find(t => t.id == m.team2Id)?.name || "TBD";
      const s = sports.find(s => s.id == m.sportId)?.name || "Unknown";
      const formattedDate = formatDate(m.date);
      return `
        <div class="card">
          <h3>${t1} vs ${t2}</h3>
          <p><strong>Sport:</strong> ${s}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Status:</strong> ${m.status}</p>
          <p><strong>Score:</strong> ${m.score1 || 0}-${m.score2 || 0}</p>
        </div>
      `;
    }).join('');
  }

  // Socio-Cultural
  if (type === "socio") {
    itemsHtml = socio.map(e => `
      <div class="card">
        <h3>${e.name}</h3>
        <p><strong>Category:</strong> ${e.category || 'N/A'}</p>
      </div>
    `).join('');
  }

  // Events
  if (type === "events") {
    itemsHtml = events.map(ev => {
      const socioName = socio.find(s => s.id == ev.socioId)?.name || "Unknown";
      return `
        <div class="card">
          <h3>${socioName}</h3>
          <p><strong>Score:</strong> ${ev.score || 0}</p>
          <p><strong>Rank:</strong> ${ev.rank || 'N/A'}</p>
        </div>
      `;
    }).join('');
  }

  modalList.innerHTML = itemsHtml || "<div class='card'>No records available</div>";
  modal.style.display = "flex";
}

function closeListModal() {
  const modal = document.getElementById("listModal");
  if (modal) modal.style.display = "none";
}

function formatDate(dateString) {
  if (!dateString) return 'No date';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + 
           date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Invalid date';
  }
}
