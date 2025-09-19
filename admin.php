<?php
$dsn = "mysql:host=localhost;port=3307;dbname=intramurals_db;charset=utf8mb4";
$user = "root";

// Try multiple passwords that are commonly used in XAMPP setups
$passwords_to_try = ["@dminpassword", "loleris1234", "", "root", "password"];
$pdo = null;
$connection_errors = [];

foreach ($passwords_to_try as $pass) {
    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
        // If we get here, connection was successful
        break;
    } catch (PDOException $e) {
        $connection_errors[] = "Password '$pass': " . $e->getMessage();
        
        // If this is NOT the auth plugin error, stop trying (it's a different issue)
        if (strpos($e->getMessage(), 'auth_gssapi_client') === false && 
            strpos($e->getMessage(), 'Access denied') === false) {
            break;
        }
        continue;
    }
}

// If all attempts failed, show helpful error message
if (!$pdo) {
    $last_error = end($connection_errors);
    
    // Check if this is the specific authentication plugin error
    if (strpos($last_error, 'auth_gssapi_client') !== false) {
        $error_message = "
        <div style='font-family: Arial, sans-serif; max-width: 700px; margin: 50px auto; padding: 20px; background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; border-radius: 5px;'>
            <h2 style='margin-top: 0;'>🔧 MySQL Authentication Error</h2>
            <p><strong>Issue:</strong> Your MySQL server is using an authentication plugin that's incompatible with PHP.</p>
            
            <div style='background: #fff3cd; color: #856404; padding: 15px; border: 1px solid #ffeaa7; border-radius: 3px; margin: 15px 0;'>
                <strong>Tried passwords:</strong> @dminpassword, loleris1234, (empty), root, password<br>
                <strong>All failed with the same authentication error.</strong>
            </div>
            
            <h3>🚀 Quick Fix Steps:</h3>
            <ol style='line-height: 1.6;'>
                <li><strong>Open XAMPP Control Panel</strong></li>
                <li><strong>Stop MySQL</strong> (click Stop button next to MySQL)</li>
                <li><strong>Wait 10 seconds</strong></li>
                <li><strong>Start MySQL</strong> (click Start button next to MySQL)</li>
                <li><strong>Refresh this page</strong></li>
            </ol>
            
            <h3>🔧 Alternative Solutions:</h3>
            <ul style='line-height: 1.6;'>
                <li><strong>Reset to empty password:</strong> In XAMPP, often the root password should be empty</li>
                <li><strong>Check XAMPP setup:</strong> Make sure you're using the correct MySQL configuration</li>
                <li><strong>Reinstall XAMPP:</strong> If other methods fail, reinstall XAMPP with default settings</li>
            </ul>
            
            <details style='margin-top: 20px;'>
                <summary style='cursor: pointer; font-weight: bold;'>📋 Technical Details (Click to expand)</summary>
                <div style='margin-top: 10px; font-family: monospace; font-size: 12px; background: #f8f9fa; padding: 10px; border-radius: 3px;'>
                    " . implode('<br>', array_map('htmlspecialchars', $connection_errors)) . "
                </div>
            </details>
        </div>";
        die($error_message);
    } else {
        // For other database errors, show a generic message
        die("Database connection failed: " . htmlspecialchars($last_error));
    }
}

$api = $_GET['api'] ?? '';
$data = json_decode(file_get_contents("php://input"), true);

if ($api) {
  switch ($api) {
    case 'getAll':
      $sports = $pdo->query("
        SELECT name,
              GROUP_CONCAT(DISTINCT category ORDER BY category SEPARATOR ',') AS categories
        FROM sports
        WHERE category IS NOT NULL AND category <> ''
        GROUP BY name
        UNION
        SELECT name, '' AS categories
        FROM sports
        WHERE (category IS NULL OR category = '')
        GROUP BY name
        ORDER BY name ASC
      ")->fetchAll();



      $teams   = $pdo->query("SELECT * FROM teams ORDER BY id DESC")->fetchAll();
      $matches = $pdo->query("SELECT * FROM matches ORDER BY id DESC")->fetchAll();
      $socio   = $pdo->query("SELECT * FROM socio ORDER BY socioId DESC")->fetchAll(); 
      echo json_encode([
        "sports" => $sports,
        "teams" => $teams,
        "matches" => $matches,
        "socio" => $socio 
      ]);
      break;

    case 'addSport':
      $stmt = $pdo->prepare("INSERT INTO sports (name, category) VALUES (?, ?)");
      $stmt->execute([$data['name'], $data['category']]);
      echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
      break;

    // --- SOCIO FUNCTIONS ---
    case 'addSocio':
      $stmt = $pdo->prepare("INSERT INTO socio (name, category) VALUES (?, ?)");
      $stmt->execute([$data['name'], $data['category']]);
      echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
      break;

    case 'updateSocio':
      $stmt = $pdo->prepare("UPDATE socio SET name=?, category=? WHERE id=?");
      $stmt->execute([$data['name'], $data['category'], $data['id']]);
      echo json_encode(['success' => true]);
      break;

    case 'deleteSocio':
      $stmt = $pdo->prepare("DELETE FROM socio WHERE id=?");
      $stmt->execute([$data['id']]);
      echo json_encode(['success' => true]);
      break;

    case 'addTeam':
      $stmt = $pdo->prepare("INSERT INTO teams (name, color, totalScore, wins, losses) VALUES (?, ?, 0, 0, 0)");
      $stmt->execute([$data['name'], $data['color']]);
      echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
      break;

    case 'updateTeam':
      $stmt = $pdo->prepare("UPDATE teams SET name=?, color=? WHERE id=?");
      $stmt->execute([$data['name'], $data['color'], $data['id']]);
      echo json_encode(['success' => true]);
      break;

    case 'deleteTeam':
      $stmt = $pdo->prepare("DELETE FROM teams WHERE id=?");
      $stmt->execute([$data['id']]);
      echo json_encode(['success' => true]);
      break;

    case 'addMatch':
      $stmt = $pdo->prepare("INSERT INTO matches (sportId, team1Id, team2Id, date, venue, status, score1, score2) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      $stmt->execute([
        $data['sportId'], $data['team1Id'], $data['team2Id'],
        $data['date'], $data['venue'], $data['status'] ?? 'scheduled',
        $data['score1'] ?? 0, $data['score2'] ?? 0
      ]);
      echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
      break;

    case 'updateMatch':
      $stmt = $pdo->prepare("UPDATE matches 
        SET sportId=?, team1Id=?, team2Id=?, date=?, venue=?, status=?, score1=?, score2=? 
        WHERE id=?");
      $stmt->execute([
        $data['sportId'], $data['team1Id'], $data['team2Id'], $data['date'], $data['venue'],
        $data['status'], $data['score1'], $data['score2'], $data['id']
      ]);

      // --- update team stats if match is completed ---
      if ($data['status'] === 'completed') {
        if ($data['score1'] > $data['score2']) {
          $pdo->prepare("UPDATE teams SET wins=wins+1, totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score1'], $data['team1Id']]);
          $pdo->prepare("UPDATE teams SET losses=losses+1, totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score2'], $data['team2Id']]);
        } elseif ($data['score2'] > $data['score1']) {
          $pdo->prepare("UPDATE teams SET wins=wins+1, totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score2'], $data['team2Id']]);
          $pdo->prepare("UPDATE teams SET losses=losses+1, totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score1'], $data['team1Id']]);
        } else {
          // Draw → just add points
          $pdo->prepare("UPDATE teams SET totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score1'], $data['team1Id']]);
          $pdo->prepare("UPDATE teams SET totalScore=totalScore+? WHERE id=?")
              ->execute([$data['score2'], $data['team2Id']]);
        }
      }

      echo json_encode(['success' => true]);
      break;

    case 'deleteMatch':
      $stmt = $pdo->prepare("DELETE FROM matches WHERE id=?");
      $stmt->execute([$data['id']]);
      echo json_encode(['success' => true]);
      break;

    default:
      echo json_encode(['error' => 'Invalid API']);
      break;
  }
  exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Intramurals Admin Panel</title>
  <link rel="stylesheet" href="style.css">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Intramurals Management</h1>
        <div class="nav-tabs">
          <button class="nav-tab active" onclick="showTab('dashboard', event)">Dashboard</button>
          <button class="nav-tab" onclick="showTab('sports', event)">Sports</button>
          <button class = "nav-tab" onclick="showTab('socio', event)">Socio</button>
          <button class="nav-tab" onclick="showTab('teams', event)">Teams</button>
          <button class="nav-tab" onclick="showTab('matches', event)">Matches</button>
      </div>
    </div>

    <!-- DASHBOARD -->
    <div id="dashboard" class="tab-content active">
       <h2>Leaderboard</h2>
      <div id="overallLeaderboard" class="leaderboard" onclick="openLeaderboardModal()"></div>
        <h2>Match Status Overview</h2>
        <div class="grid">
          <div class="stats-card"><div class="stats-number" id="totalSports">0</div>Sports</div>
          <div class="stats-card"><div class ="stats-number" id="totalSocio">0</div>Socio</div>
          <div class="stats-card"><div class="stats-number" id="totalTeams">0</div>Teams</div>
          <div class="stats-card"><div class="stats-number" id="totalMatches">0</div>Matches</div>
          <div class="stats-card"><div class="stats-number" id="completedMatches">0</div>Completed</div>
        </div>
      
      
      
      <div class="grid-matches">
         <div class="stats-card">
           <h3>Ongoing</h3>
          <ul id="ongoingList" class="match-list"></ul>
        </div>
        <div class="stats-card">
          <h3>Scheduled</h3>
          <ul id="scheduledList" class="match-list"></ul>
        </div>
        <div class="stats-card">
          <h3>Completed</h3>
          <ul id="completedList" class="match-list"></ul>
       </div>
      </div>
    </div>

    <!-- SPORTS -->
    <div id="sports" class="tab-content">
      <h2>Sports</h2>
      <button class="btn btn-success" onclick="openModal('sportModal')">+ Add Sport</button>
      <div id="sportsGrid" class="grid"></div>
    </div>

    <!-- TEAMS -->
    <div id="teams" class="tab-content">
      <h2>Teams</h2>
      <button class="btn btn-success" onclick="openModal('teamModal')">+ Add Team</button>
      <div id="teamsGrid" class="grid"></div>
    </div>

    <!-- MATCHES -->
    <div id="matches" class="tab-content">
      <h2>Matches</h2>
      <div style="margin-bottom:16px;">
        <button class="btn btn-success match-category-btn" data-category="sports" onclick="setMatchCategory('sports')">Sports</button>
        <button class="btn btn-success match-category-btn" data-category="socio" onclick="setMatchCategory('socio')">Socio</button>
      </div>
      <button class="btn btn-success" id="addMatchBtn">+ Add Match</button>
      <div id="matchStatusFilters" style="margin-bottom:16px; display: none;">
        <button class="btn btn-warning match-status-btn" data-status="ongoing" onclick="setMatchStatus('ongoing')">Ongoing</button>
        <button class="btn btn-warning match-status-btn" data-status="scheduled" onclick="setMatchStatus('scheduled')">Scheduled</button>
        <button class="btn btn-warning match-status-btn" data-status="completed" onclick="setMatchStatus('completed')">Finished</button>
      </div>
      <!-- Add Match button -->
      
      <div id="matchesList"></div>
      <div id="filteredMatchesList"></div>
    </div>

    <!-- SOCIO -->
    <div id="socio" class="tab-content">
      <h2>Socio-Cultural Events</h2>
      <button class="btn btn-success" onclick="openModal('socioModal')">+ Add Socio Event</button>
      <div id="socioGrid" class="grid"></div>
    </div>
  </div>

  <!-- MODALS -->
  <div id="leaderboardModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeModal('leaderboardModal')">&times;</span>
      <h2>Full Leaderboard</h2>
      <div id="fullLeaderboard" class="leaderboard"></div>
    </div>
  </div>



  <div id="sportModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeModal('sportModal')">&times;</span>
      <h2 id="sportModalTitle">Add Sport/Event</h2>
      <form id="sportForm" onsubmit="saveSport(event)">
        <div class="form-group"><label>Name</label><input type="text" id="sportName" required></div>
        <div class="form-group"><label>Category</label><input type="text" id="sportCategory" required></div>
        <button type="submit" class="btn btn-success">Save</button>
      </form>
    </div>
  </div>

 

  <div id="teamModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeModal('teamModal')">&times;</span>
      <h2 id="teamModalTitle">Add Team</h2>
      <form id="teamForm" onsubmit="saveTeam(event)">
        <div class="form-group"><label>Team Name</label><input type="text" id="teamName" required></div>
        <div class="form-group"><label>Color</label><input type="color" id="teamColor" required></div>
        <button type="submit" class="btn btn-success">Save</button>
      </form>
    </div>
  </div>

  <!-- MATCH MODAL -->
  <div id="matchModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeModal('matchModal')">&times;</span>
      <h2 id="matchModalTitle">Schedule Match</h2>
      <form id="matchForm" onsubmit="saveMatch(event)">
        <div class="form-group" id="sportDropdownGroup">
          <label for="matchSport">Sport</label>
          <select id="matchSport" required></select>
        </div>
        <div class="form-group">
          <label for="matchCategory">Category</label>
          <select id="matchCategory" required></select>
        </div>
        <!-- ...existing team/venue/date fields... -->
        <div class="form-group">
          <label for="matchTeam1">Team 1</label>
          <select id="matchTeam1" required></select>
        </div>
        <div class="form-group">
          <label for="matchTeam2">Team 2</label>
          <select id="matchTeam2" required></select>
        </div>
        <div class="form-group">
          <label for="matchDateTime">Date & Time</label>
          <input type="datetime-local" id="matchDateTime" required>
        </div>
        <div class="form-group">
          <label for="matchVenue">Venue</label>
          <input type="text" id="matchVenue" required>
        </div>
        <button type="submit" class="btn btn-success">Save</button>
      </form>
    </div>
  </div>

  <!-- SOCIO MODAL -->
  <div id="socioModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeModal('socioModal')">&times;</span>
      <h2 id="socioModalTitle">Add Socio Event</h2>
      <form id="socioForm" onsubmit="saveSocio(event)">
        <div class="form-group"><label>Name</label><input type="text" id="socioName" required></div>
        <div class="form-group"><label>Category</label><input type="text" id="socioCategory" required></div>
        <button type="submit" class="btn btn-success">Save</button>
      </form>
    </div>
  </div>

  <!-- LIST MODAL -->
  <div id="listModal" class="modal">
    <div class="modal-content">
      <span class="close" onclick="closeListModal()">&times;</span>
      <h2 id="modalTitle">Items</h2>
      <ul id="modalList" class="modal-list"></ul>
    </div>
  </div>

  <script src="script.js"></script>
  <script src="modal.js"></script>
</body>
</html>
