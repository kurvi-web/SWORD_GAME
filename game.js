const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const restartButton = document.getElementById("restartButton");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const FLOOR_Y = 452;
const GRAVITY = 1800;

const keys = new Set();

let players;
let winner = null;
let lastTime = 0;
let gameTime = 0;

function makePlayer(name, x, color, controls) {
  return {
    name,
    x,
    y: FLOOR_Y,
    vy: 0,
    width: 46,
    height: 96,
    color,
    lives: 3,
    facing: name === "Player 1" ? 1 : -1,
    controls,
    attackTimer: 0,
    attackCooldown: 0,
    attackUsed: false,
    blocking: false,
    invulnerable: 0
  };
}

function resetGame() {
  players = [
    makePlayer("Player 1", 210, "#54d6ff", {
      left: "KeyA",
      right: "KeyD",
      jump: "KeyW",
      attack: "KeyF",
      block: "KeyS"
    }),
    makePlayer("Player 2", 790, "#ff627d", {
      left: "ArrowLeft",
      right: "ArrowRight",
      jump: "ArrowUp",
      attack: "Enter",
      block: "ArrowDown"
    })
  ];

  winner = null;
  gameTime = 0;
}

function isOnGround(player) {
  return player.y >= FLOOR_Y;
}

function jump(player) {
  if (!winner && isOnGround(player)) {
    player.vy = -690;
  }
}

function startAttack(player) {
  if (!winner && player.attackCooldown <= 0) {
    player.attackTimer = 0.22;
    player.attackCooldown = 0.48;
    player.attackUsed = false;
  }
}

function handleKeyDown(event) {
  const code = event.code;

  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "Space"]
      .includes(code)
  ) {
    event.preventDefault();
  }

  if (!keys.has(code)) {
    if (code === players?.[0]?.controls.jump) jump(players[0]);
    if (code === players?.[1]?.controls.jump) jump(players[1]);

    if (code === players?.[0]?.controls.attack) startAttack(players[0]);
    if (code === players?.[1]?.controls.attack) startAttack(players[1]);
  }

  keys.add(code);
}

function handleKeyUp(event) {
  keys.delete(event.code);
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
restartButton.addEventListener("click", resetGame);

function faceOpponents() {
  const [p1, p2] = players;
  p1.facing = p1.x <= p2.x ? 1 : -1;
  p2.facing = p2.x <= p1.x ? 1 : -1;
}

function updatePlayer(player, opponent, delta) {
  player.attackCooldown = Math.max(0, player.attackCooldown - delta);
  player.attackTimer = Math.max(0, player.attackTimer - delta);
  player.invulnerable = Math.max(0, player.invulnerable - delta);

  player.blocking = keys.has(player.controls.block);

  let direction = 0;
  if (keys.has(player.controls.left)) direction -= 1;
  if (keys.has(player.controls.right)) direction += 1;

  // Blocking slows movement.
  const speed = player.blocking ? 175 : 310;
  player.x += direction * speed * delta;

  // Keep players within the arena.
  player.x = Math.max(35, Math.min(WIDTH - 35, player.x));

  player.vy += GRAVITY * delta;
  player.y += player.vy * delta;

  if (player.y >= FLOOR_Y) {
    player.y = FLOOR_Y;
    player.vy = 0;
  }

  // One hit maximum for each sword swing.
  if (player.attackTimer > 0 && !player.attackUsed) {
    const distance = Math.abs(player.x - opponent.x);
    const facingOpponent = Math.sign(opponent.x - player.x) === player.facing;
    const opponentIsInFront = facingOpponent && distance < 112;
    const closeEnoughVertically =
      Math.abs(player.y - opponent.y) < 75;

    if (opponentIsInFront && closeEnoughVertically) {
      player.attackUsed = true;

      const opponentFacingAttacker =
        Math.sign(player.x - opponent.x) === opponent.facing;

      const successfullyBlocked =
        opponent.blocking && opponentFacingAttacker;

      if (!successfullyBlocked && opponent.invulnerable <= 0) {
        opponent.lives -= 1;
        opponent.invulnerable = 0.75;

        if (opponent.lives <= 0) {
          opponent.lives = 0;
          winner = player;
        }
      }
    }
  }
}

function update(delta) {
  if (winner) return;

  gameTime += delta;
  faceOpponents();

  updatePlayer(players[0], players[1], delta);
  updatePlayer(players[1], players[0], delta);

  faceOpponents();
}

function roundedRect(x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#171d3b");
  sky.addColorStop(0.62, "#28345b");
  sky.addColorStop(1, "#11172c");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant decorative lights.
  for (let i = 0; i < 28; i++) {
    const x = (i * 137 + 42) % WIDTH;
    const y = 65 + ((i * 73) % 220);
    const pulse = 0.25 + 0.25 * Math.sin(gameTime * 1.5 + i);

    ctx.fillStyle = `rgba(190, 207, 255, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Arena wall shapes.
  ctx.fillStyle = "#202849";
  ctx.fillRect(0, 365, WIDTH, 87);

  ctx.strokeStyle = "#3c4974";
  ctx.lineWidth = 3;
  for (let x = 25; x < WIDTH; x += 70) {
    ctx.beginPath();
    ctx.moveTo(x, 372);
    ctx.lineTo(x, FLOOR_Y);
    ctx.stroke();
  }

  // Floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, HEIGHT);
  floor.addColorStop(0, "#596084");
  floor.addColorStop(1, "#262c49");
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);

  ctx.fillStyle = "#c3a9ff";
  ctx.fillRect(0, FLOOR_Y, WIDTH, 4);
}

function drawHealthBar(player, x, y, width, alignRight = false) {
  ctx.fillStyle = "#080b16";
  ctx.fillRect(x, y, width, 18);

  const fillWidth = width * (player.lives / 3);
  ctx.fillStyle = player.color;

  if (alignRight) {
    ctx.fillRect(x + width - fillWidth, y, fillWidth, 18);
  } else {
    ctx.fillRect(x, y, fillWidth, 18);
  }

  ctx.strokeStyle = "#dce2ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, 18);

  ctx.fillStyle = "#fff";
  ctx.font = "bold 15px system-ui";
  ctx.textAlign = alignRight ? "right" : "left";
  ctx.fillText(player.name, alignRight ? x + width : x, y - 10);
}

function drawPlayer(player) {
  const blink = player.invulnerable > 0 &&
    Math.floor(gameTime * 18) % 2 === 0;

  if (blink) return;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.facing, 1);

  // Ground shadow.
  ctx.fillStyle = "#080b1680";
  ctx.beginPath();
  ctx.ellipse(0, 0, 39, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  ctx.strokeStyle = "#e8ebff";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(-11, -34);
  ctx.lineTo(-17, -4);
  ctx.moveTo(11, -34);
  ctx.lineTo(18, -4);
  ctx.stroke();

  // Body.
  roundedRect(-21, -78, 42, 49, 13, player.color);

  // Belt.
  ctx.fillStyle = "#f7d36b";
  ctx.fillRect(-20, -42, 40, 7);

  // Head and helmet.
  ctx.fillStyle = "#ffd5b8";
  ctx.beginPath();
  ctx.arc(0, -91, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = player.name === "Player 1" ? "#32a6dc" : "#d94663";
  ctx.beginPath();
  ctx.arc(0, -96, 18, Math.PI, Math.PI * 2);
  ctx.lineTo(18, -91);
  ctx.lineTo(-18, -91);
  ctx.closePath();
  ctx.fill();

  // Eye.
  ctx.fillStyle = "#10162c";
  ctx.beginPath();
  ctx.arc(7, -91, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Sword and arm.
  const swordSwinging = player.attackTimer > 0;
  const swordAngle = swordSwinging ? -0.85 : -0.25;

  ctx.strokeStyle = "#ffd5b8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(13, -63);
  ctx.lineTo(30, -55);
  ctx.stroke();

  ctx.save();
  ctx.translate(28, -56);
  ctx.rotate(swordAngle);

  ctx.strokeStyle = "#f5c65c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(13, 0);
  ctx.stroke();

  ctx.strokeStyle = "#e6f5ff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.lineTo(67, 0);
  ctx.stroke();

  ctx.strokeStyle = "#9cdcff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, -1);
  ctx.lineTo(64, -1);
  ctx.stroke();

  ctx.restore();

  // Block shield effect.
  if (player.blocking) {
    ctx.strokeStyle = "#9fe8ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(31, -53, 39, -1.25, 1.25);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCrown(x, y) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#ffdf69";
  ctx.strokeStyle = "#fff1a6";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-27, -28);
  ctx.lineTo(-10, -14);
  ctx.lineTo(0, -36);
  ctx.lineTo(12, -14);
  ctx.lineTo(29, -28);
  ctx.lineTo(26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f1a93a";
  ctx.fillRect(-27, 2, 54, 8);

  ctx.restore();
}

function drawWinner() {
  if (!winner) return;

  ctx.fillStyle = "#080b16bb";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  roundedRect(WIDTH / 2 - 220, 160, 440, 210, 22, "#1a2140");
  ctx.strokeStyle = "#6675b7";
  ctx.lineWidth = 2;
  ctx.strokeRect(WIDTH / 2 - 220, 160, 440, 210);

  drawCrown(WIDTH / 2, 225);

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "900 34px system-ui";
  ctx.fillText(`${winner.name} WINS!`, WIDTH / 2, 292);

  ctx.fillStyle = "#c9d0f2";
  ctx.font = "17px system-ui";
  ctx.fillText("Restart dabayein aur rematch shuru karein", WIDTH / 2, 330);
}

function draw() {
  drawBackground();

  drawHealthBar(players[0], 38, 42, 300);
  drawHealthBar(players[1], WIDTH - 338, 42, 300, true);

  ctx.textAlign = "center";
  ctx.fillStyle = "#dce2ff";
  ctx.font = "bold 15px system-ui";
  ctx.fillText("VS", WIDTH / 2, 56);

  drawPlayer(players[0]);
  drawPlayer(players[1]);
  drawWinner();
}

function gameLoop(timestamp) {
  const delta = Math.min((timestamp - lastTime) / 1000 || 0, 0.033);
  lastTime = timestamp;

  update(delta);
  draw();

  requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(gameLoop);
