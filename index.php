<?php
session_start();
$host = "localhost";
$user = "root";
$pass = "loleris1234";
$db   = "intramurals_db";

$conn = new mysqli($host, $user, $pass, $db, 3307);
if ($conn->connect_error) {
    die("DB Connection failed: " . $conn->connect_error);
}

$error = "";
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $username = trim($_POST['username']);
    $password = trim($_POST['password']);

    $sql = "SELECT * FROM admins WHERE username=? AND password=MD5(?) LIMIT 1";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ss", $username, $password);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows == 1) {
        $_SESSION['admin'] = $username;
        header("Location: admin.php");
        exit();
    } else {
        $error = "Invalid admin credentials. Try again.";
    }
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Intramurals Login</title>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <link href="login.css" rel="stylesheet">
</head>
<body>
  <div class="login-box">
    <h2><i class="fas fa-lock"></i> Intramurals Login</h2>
    <form method="POST" action="">
      <div class="form-group">
        <label for="username"><i class="fas fa-user"></i> Admin Username</label>
        <input type="text" name="username" required placeholder="Enter admin username">
      </div>
      <div class="form-group">
        <label for="password"><i class="fas fa-key"></i> Admin Password</label>
        <input type="password" name="password" required placeholder="Enter admin password">
      </div>
      <button type="submit" class="btn">Login as Admin</button>
      <?php if ($error): ?>
        <div class="error"><?= $error ?></div>
      <?php endif; ?>
    </form>
    <hr style="margin: 20px 0;">
    <button class="btn btn-user" onclick="window.location.href='user.php'">
      <i class="fas fa-users"></i> Enter as User (No Login Required)
    </button>
  </div>
</body>
</html>
