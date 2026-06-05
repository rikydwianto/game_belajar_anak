import * as THREE from "three";

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const clock = new THREE.Clock();
  const cardGroup = new THREE.Group();
  const stageGroup = new THREE.Group();
  const decorGroup = new THREE.Group();
  const rewardGroup = new THREE.Group();
  const stagePieces = [];
  const decorTiles = [];
  const decorTextures = [];

  let activeTexture = null;
  let listening = false;
  let rewardUntil = 0;

  scene.background = null;
  camera.position.set(0, 0.25, 7.2);

  const ambient = new THREE.AmbientLight(0xffffff, 1.6);
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(ambient, key);

  const card = new THREE.Mesh(
    new THREE.BoxGeometry(4.7, 3, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xfff0bd,
      roughness: 0.48,
      metalness: 0.04
    })
  );

  const labelMaterial = new THREE.MeshBasicMaterial({ transparent: true });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 2.55), labelMaterial);
  label.position.z = 0.096;

  cardGroup.add(card, label);
  scene.add(stageGroup, decorGroup, cardGroup, rewardGroup);
  buildStage();
  buildDecorTiles();

  resize();
  window.addEventListener("resize", resize);
  renderer.setAnimationLoop(render);

  return {
    showCard(item, status = "idle") {
      activeTexture?.dispose();
      activeTexture = createCardTexture(item, status);
      labelMaterial.map = activeTexture;
      labelMaterial.needsUpdate = true;
      cardGroup.scale.setScalar(0.94);
    },

    setListeningState(isListening) {
      listening = isListening;
      card.material.color.set(isListening ? 0xeef6ff : 0xfff0bd);
    },

    playReward(type) {
      rewardUntil = clock.elapsedTime + 0.9;
      resetReward(type);
    },

    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      activeTexture?.dispose();
      stageGroup.traverse((object) => {
        if (object.isMesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      for (const texture of decorTextures) {
        texture.dispose();
      }
      for (const tile of decorTiles) {
        tile.geometry.dispose();
        tile.material.dispose();
      }
      renderer.dispose();
    }
  };

  function render() {
    const elapsed = clock.elapsedTime;
    const pulse = listening ? Math.sin(elapsed * 8) * 0.02 : 0;
    const targetScale = 1 + pulse;

    cardGroup.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
    cardGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.055;
    cardGroup.rotation.x = Math.sin(elapsed * 0.45) * 0.025;

    updateStage(elapsed);
    updateDecor(elapsed);
    updateReward(elapsed);
    renderer.render(scene, camera);
  }

  function buildStage() {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.22, 0.42),
      createStageMaterial(0xffc857)
    );
    base.position.set(0, -2.05, -0.46);
    stageGroup.add(base);
    stagePieces.push(base);

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.08, 0.08),
      createStageMaterial(0x2f80ed)
    );
    rail.position.set(0, -1.85, -0.7);
    stageGroup.add(rail);

    const stepColors = [0xff7a59, 0x2f80ed, 0x24a86f, 0xf05f9b, 0x7667e8];
    for (let index = 0; index < stepColors.length; index += 1) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.28, 0.16),
        createStageMaterial(stepColors[index])
      );
      step.position.set(-2 + index, -1.66 + Math.sin(index) * 0.05, -0.64);
      step.rotation.z = (index - 2) * 0.06;
      step.userData = {
        baseY: step.position.y,
        offset: index * 0.58
      };
      stageGroup.add(step);
      stagePieces.push(step);
    }

    buildPennants();
  }

  function buildPennants() {
    const colors = [0xff7a59, 0x2f80ed, 0x24a86f, 0xf05f9b, 0x7667e8];

    for (let index = 0; index < colors.length; index += 1) {
      const geometry = new THREE.BufferGeometry();
      const x = -2.35 + index * 1.18;
      const vertices = new Float32Array([
        x, 2.38, -0.72,
        x + 0.72, 2.38, -0.72,
        x + 0.36, 2.02, -0.72
      ]);

      geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();

      const pennant = new THREE.Mesh(geometry, createStageMaterial(colors[index]));
      pennant.userData = {
        baseY: 0,
        offset: index * 0.72
      };
      stageGroup.add(pennant);
      stagePieces.push(pennant);
    }
  }

  function createStageMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.58,
      metalness: 0.02
    });
  }

  function updateStage(elapsed) {
    for (const piece of stagePieces) {
      if (piece.geometry.type === "BufferGeometry") {
        piece.rotation.z = Math.sin(elapsed * 0.7 + piece.userData.offset) * 0.018;
        continue;
      }

      if (typeof piece.userData.baseY === "number") {
        piece.position.y = piece.userData.baseY + Math.sin(elapsed * 1.1 + piece.userData.offset) * 0.025;
      }
    }
  }

  function buildDecorTiles() {
    const configs = [
      { text: "A", color: "#ff7a59", x: -3.25, y: 1.15, z: -0.38, rotation: -0.22, speed: 1.3 },
      { text: "BA", color: "#2f80ed", x: 3.18, y: 1.02, z: -0.45, rotation: 0.18, speed: 1.05 },
      { text: "CA", color: "#24a86f", x: -3.12, y: -0.96, z: -0.42, rotation: 0.2, speed: 1.16 },
      { text: "AKU", color: "#f05f9b", x: 3.15, y: -1.1, z: -0.48, rotation: -0.18, speed: 1.22 },
      { text: "SU", color: "#7667e8", x: 0.08, y: 2.04, z: -0.62, rotation: 0.03, speed: 0.96 }
    ];

    configs.forEach((config, index) => {
      const texture = createDecorTileTexture(config.text, config.color);
      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.72),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true })
      );

      tile.position.set(config.x, config.y, config.z);
      tile.rotation.z = config.rotation;
      tile.userData = {
        baseY: config.y,
        baseRotation: config.rotation,
        offset: index * 0.9,
        speed: config.speed
      };

      decorTextures.push(texture);
      decorTiles.push(tile);
      decorGroup.add(tile);
    });
  }

  function updateDecor(elapsed) {
    for (const tile of decorTiles) {
      tile.position.y = tile.userData.baseY + Math.sin(elapsed * tile.userData.speed + tile.userData.offset) * 0.08;
      tile.rotation.z = tile.userData.baseRotation + Math.sin(elapsed * 0.72 + tile.userData.offset) * 0.04;
    }
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    const safeWidth = Math.max(1, width);
    const safeHeight = Math.max(1, height);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(safeWidth, safeHeight, false);
    camera.aspect = safeWidth / safeHeight;
    camera.updateProjectionMatrix();
  }

  function resetReward(type) {
    rewardGroup.clear();

    const color = type === "close" ? 0xfacc15 : 0x22c55e;

    for (let index = 0; index < 36; index += 1) {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshBasicMaterial({ color })
      );

      particle.position.set(0, 0, 0.25);
      particle.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.06,
        Math.random() * 0.055 + 0.02,
        (Math.random() - 0.5) * 0.04
      );
      rewardGroup.add(particle);
    }
  }

  function updateReward(elapsed) {
    const active = elapsed < rewardUntil;
    rewardGroup.visible = active;

    if (!active) {
      return;
    }

    for (const particle of rewardGroup.children) {
      particle.position.add(particle.userData.velocity);
      particle.userData.velocity.y -= 0.002;
    }
  }
}

function createCardTexture(item, status) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = 1024;
  canvas.height = 640;

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(context, 32, 32, 960, 576, 32, "#fff8dc");

  context.lineWidth = 12;
  context.strokeStyle = "#ffb84d";
  strokeRoundedRect(context, 42, 42, 940, 556, 28);

  const accent = status === "listening" ? "#2f80ed" : "#ff7a59";
  context.fillStyle = accent;
  context.fillRect(82, 82, 860, 18);

  drawConfettiMarks(context);

  context.fillStyle = "#f05f9b";
  context.font = "800 44px Trebuchet MS, Arial, sans-serif";
  context.textAlign = "center";
  context.fillText(typeLabel(item.type), 512, 160);

  drawMainLabel(context, item);

  if (item.example) {
    context.fillStyle = "#5f5f78";
    context.font = "800 34px Trebuchet MS, Arial, sans-serif";
    context.fillText(exampleLabel(item), 512, 520);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDecorTileTexture(text, color) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = 256;
  canvas.height = 220;

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(context, 18, 18, 220, 180, 22, "#fffef7");

  context.lineWidth = 8;
  context.strokeStyle = color;
  strokeRoundedRect(context, 24, 24, 208, 168, 18);

  context.fillStyle = color;
  context.fillRect(48, 48, 160, 10);

  context.fillStyle = "#24304f";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `900 ${String(text).length > 2 ? 52 : 76}px Trebuchet MS, Arial, sans-serif`;
  context.fillText(String(text), 128, 122);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawRoundedRect(context, x, y, width, height, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
  context.fill();
}

function strokeRoundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
  context.stroke();
}

function drawConfettiMarks(context) {
  const marks = [
    [130, 142, "#2f80ed"],
    [198, 470, "#24a86f"],
    [840, 150, "#f05f9b"],
    [880, 458, "#7667e8"],
    [710, 520, "#ff7a59"]
  ];

  for (const [x, y, color] of marks) {
    context.save();
    context.translate(x, y);
    context.rotate((x + y) * 0.01);
    context.fillStyle = color;
    context.fillRect(-16, -5, 32, 10);
    context.restore();
  }
}

function fitText(context, text, maxWidth, minSize, maxSize) {
  for (let size = maxSize; size >= minSize; size -= 8) {
    context.font = `900 ${size}px Arial, sans-serif`;

    if (context.measureText(text).width <= maxWidth) {
      return size;
    }
  }

  return minSize;
}

function drawMainLabel(context, item) {
  const label = item.type === "kalimat"
    ? String(item.display || item.label)
    : String(item.display || item.label).toUpperCase();
  const wrappedMath = item.type === "math" && label.length > 24;

  context.fillStyle = "#24304f";
  context.shadowColor = "rgba(255, 209, 102, 0.85)";
  context.shadowBlur = 0;
  context.shadowOffsetX = 0;
  context.shadowOffsetY = 8;

  if (item.type === "kalimat" || wrappedMath) {
    const layout = fitWrappedText(context, label, 850, wrappedMath ? 58 : 88, wrappedMath ? 108 : 138, wrappedMath ? 4 : 3);
    context.font = `900 ${layout.fontSize}px Trebuchet MS, Arial, sans-serif`;
    context.textBaseline = "middle";

    const lineHeight = layout.fontSize * 1.18;
    const centerY = wrappedMath ? 368 : 348;
    const startY = centerY - ((layout.lines.length - 1) * lineHeight) / 2;

    layout.lines.forEach((line, index) => {
      context.fillText(line, 512, startY + index * lineHeight);
    });
  } else {
    const fontSize = fitText(context, label, 880, 190, 352);
    context.font = `900 ${fontSize}px Trebuchet MS, Arial, sans-serif`;
    context.fillText(label, 512, 392);
  }

  context.shadowColor = "transparent";
  context.shadowOffsetY = 0;
  context.textBaseline = "alphabetic";
}

function fitWrappedText(context, text, maxWidth, minSize, maxSize, maxLines) {
  for (let size = maxSize; size >= minSize; size -= 4) {
    context.font = `900 ${size}px Trebuchet MS, Arial, sans-serif`;
    const lines = wrapText(context, text, maxWidth);

    if (lines.length <= maxLines) {
      return { fontSize: size, lines };
    }
  }

  context.font = `900 ${minSize}px Trebuchet MS, Arial, sans-serif`;
  return { fontSize: minSize, lines: wrapText(context, text, maxWidth).slice(0, maxLines) };
}

function wrapText(context, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  for (const word of words) {
    const nextLine = line ? `${line} ${word}` : word;

    if (context.measureText(nextLine).width <= maxWidth || !line) {
      line = nextLine;
      continue;
    }

    lines.push(line);
    line = word;
  }

  if (line) {
    lines.push(line);
  }

  return lines;
}

function typeLabel(type) {
  if (type === "math") {
    return "Berhitung";
  }

  if (type === "huruf") {
    return "Huruf";
  }

  if (type === "sukuKata") {
    return "Suku kata";
  }

  if (type === "kalimat") {
    return "Kalimat";
  }

  return "Kata";
}

function exampleLabel(item) {
  if (item.type === "math") {
    return "pilih jawaban";
  }

  if (item.type === "huruf") {
    return `boleh baca: ${item.example}`;
  }

  if (item.type === "kalimat") {
    return "baca kalimatnya";
  }

  return `contoh: ${item.example}`;
}
