const DOTS_PER_MM = 8;
const PRINTER_WIDTH = 384;

const elements = {
  headerText: document.querySelector("#headerText"),
  bodyText: document.querySelector("#bodyText"),
  bulletStyle: document.querySelector("#bulletStyle"),
  headerFontFamily: document.querySelector("#headerFontFamily"),
  headerFontSize: document.querySelector("#headerFontSize"),
  headerFontSizeOutput: document.querySelector("#headerFontSizeOutput"),
  bodyFontFamily: document.querySelector("#bodyFontFamily"),
  bodyFontSize: document.querySelector("#bodyFontSize"),
  bodyFontSizeOutput: document.querySelector("#bodyFontSizeOutput"),
  headerBold: document.querySelector("#headerBold"),
  bodyBold: document.querySelector("#bodyBold"),
  headerItalic: document.querySelector("#headerItalic"),
  bodyItalic: document.querySelector("#bodyItalic"),
  headerLineHeight: document.querySelector("#headerLineHeight"),
  headerLineHeightOutput: document.querySelector("#headerLineHeightOutput"),
  bodyLineHeight: document.querySelector("#bodyLineHeight"),
  bodyLineHeightOutput: document.querySelector("#bodyLineHeightOutput"),
  imageUpload: document.querySelector("#imageUpload"),
  imageScale: document.querySelector("#imageScale"),
  imageScaleOutput: document.querySelector("#imageScaleOutput"),
  imageOpacity: document.querySelector("#imageOpacity"),
  imageOpacityOutput: document.querySelector("#imageOpacityOutput"),
  textAlign: document.querySelector("#textAlign"),
  rotation: document.querySelector("#rotation"),
  labelWidth: document.querySelector("#labelWidth"),
  labelHeight: document.querySelector("#labelHeight"),
  labelHeightOutput: document.querySelector("#labelHeightOutput"),
  borderWidth: document.querySelector("#borderWidth"),
  margin: document.querySelector("#margin"),
  borderSvgUpload: document.querySelector("#borderSvgUpload"),
  savedLabelName: document.querySelector("#savedLabelName"),
  savedLabelList: document.querySelector("#savedLabelList"),
  saveOnlineButton: document.querySelector("#saveOnlineButton"),
  refreshLabelsButton: document.querySelector("#refreshLabelsButton"),
  loadLabelButton: document.querySelector("#loadLabelButton"),
  savedLabelStatus: document.querySelector("#savedLabelStatus"),
  printerIntensity: document.querySelector("#printerIntensity"),
  printerIntensityOutput: document.querySelector("#printerIntensityOutput"),
  printThreshold: document.querySelector("#printThreshold"),
  printThresholdOutput: document.querySelector("#printThresholdOutput"),
  canvas: document.querySelector("#labelCanvas"),
  canvasSize: document.querySelector("#canvasSize"),
  printerStatus: document.querySelector("#printerStatus"),
  diagnosticLog: document.querySelector("#diagnosticLog"),
  connectButton: document.querySelector("#connectButton"),
  downloadButton: document.querySelector("#downloadButton"),
  printButton: document.querySelector("#printButton")
};

let ctx = elements.canvas.getContext("2d");
let bluetoothDevice = null;
let gattServer = null;
let controlCharacteristic = null;
let dataCharacteristic = null;
let printerBusy = false;
let uploadedImage = null;
let uploadedImageDataUrl = null;
let uploadedBorderSvg = null;
let uploadedBorderSvgDataUrl = null;
const STORAGE_KEY = "vintage-label-studio-settings";
const svgBorders = {
  ornate: new Image(),
  flourish: new Image(),
  curly: new Image()
};
svgBorders.ornate.src = "/assets/drawing-frame.svg";
svgBorders.flourish.src = "/assets/1466.svg";
svgBorders.curly.src = "/assets/curly.svg";

function selectedBorder() {
  return document.querySelector('input[name="border"]:checked').value;
}

function wrapText(text, font, maxWidth) {
  ctx.font = font;
  const result = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.trim().split(/\s+/);
    if (!paragraph.trim()) {
      result.push("");
      continue;
    }
    let line = "";
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width <= maxWidth) {
        line = trial;
      } else {
        if (line) result.push(line);
        line = word;
      }
    }
    result.push(line);
  }
  return result;
}

function drawFlower(cx, cy, radius, petals) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(2, radius * 0.12);
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / petals);
    ctx.beginPath();
    ctx.ellipse(radius * 0.95, 0, radius * 0.72, radius * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(cx, cy, length, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.quadraticCurveTo(0, -length * 0.38, length / 2, 0);
  ctx.quadraticCurveTo(0, length * 0.38, -length / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-length * 0.38, 0);
  ctx.lineTo(length * 0.38, 0);
  ctx.stroke();
  ctx.restore();
}

svgBorders.ornate.onload = () => renderLabel();
svgBorders.flourish.onload = () => renderLabel();
svgBorders.curly.onload = () => renderLabel();

function drawSvgNineSlice(source, x, y, width, height) {
  if (!source || !source.complete || !source.naturalWidth || !source.naturalHeight) return;

  const edge = 20;
  const sourceX = Math.min(source.naturalWidth * 0.2, source.naturalWidth / 4);
  const sourceY = Math.min(source.naturalHeight * 0.2, source.naturalHeight / 4);
  const innerSourceWidth = Math.max(1, source.naturalWidth - sourceX * 2);
  const innerSourceHeight = Math.max(1, source.naturalHeight - sourceY * 2);
  const innerWidth = Math.max(0, width - edge * 2);
  const innerHeight = Math.max(0, height - edge * 2);

  ctx.drawImage(source, 0, 0, sourceX, sourceY, x, y, edge, edge);
  ctx.drawImage(source, source.naturalWidth - sourceX, 0, sourceX, sourceY, x + width - edge, y, edge, edge);
  ctx.drawImage(source, 0, source.naturalHeight - sourceY, sourceX, sourceY, x, y + height - edge, edge, edge);
  ctx.drawImage(source, source.naturalWidth - sourceX, source.naturalHeight - sourceY, sourceX, sourceY,
    x + width - edge, y + height - edge, edge, edge);

  ctx.drawImage(source, sourceX, 0, innerSourceWidth, sourceY, x + edge, y, innerWidth, edge);
  ctx.drawImage(source, sourceX, source.naturalHeight - sourceY, innerSourceWidth, sourceY,
    x + edge, y + height - edge, innerWidth, edge);
  ctx.drawImage(source, 0, sourceY, sourceX, innerSourceHeight, x, y + edge, edge, innerHeight);
  ctx.drawImage(source, source.naturalWidth - sourceX, sourceY, sourceX, innerSourceHeight,
    x + width - edge, y + edge, edge, innerHeight);
}

function drawBorder(style, x, y, width, height, weight) {
  ctx.save();
  ctx.strokeStyle = "#000";
  ctx.lineWidth = weight;
  ctx.setLineDash([]);

  if (style === "single") {
    ctx.strokeRect(x, y, width, height);
  } else if (style === "double") {
    ctx.strokeRect(x, y, width, height);
    ctx.strokeRect(x + weight * 2, y + weight * 2, width - weight * 4, height - weight * 4);
  } else if (style === "cartouche") {
    const cut = Math.min(width * 0.12, height * 0.14, 24);
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + width - cut, y);
    ctx.quadraticCurveTo(x + width - cut * 0.45, y, x + width - cut * 0.45, y + cut * 0.55);
    ctx.lineTo(x + width, y + cut * 0.55);
    ctx.lineTo(x + width, y + height - cut * 0.55);
    ctx.lineTo(x + width - cut * 0.45, y + height - cut * 0.55);
    ctx.quadraticCurveTo(x + width - cut * 0.45, y + height, x + width - cut, y + height);
    ctx.lineTo(x + cut, y + height);
    ctx.quadraticCurveTo(x + cut * 0.45, y + height, x + cut * 0.45, y + height - cut * 0.55);
    ctx.lineTo(x, y + height - cut * 0.55);
    ctx.lineTo(x, y + cut * 0.55);
    ctx.lineTo(x + cut * 0.45, y + cut * 0.55);
    ctx.quadraticCurveTo(x + cut * 0.45, y, x + cut, y);
    ctx.closePath();
    ctx.stroke();
  } else if (style === "corners") {
    const length = Math.min(width, height) * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y + length); ctx.lineTo(x, y); ctx.lineTo(x + length, y);
    ctx.moveTo(x + width - length, y); ctx.lineTo(x + width, y); ctx.lineTo(x + width, y + length);
    ctx.moveTo(x + width, y + height - length); ctx.lineTo(x + width, y + height); ctx.lineTo(x + width - length, y + height);
    ctx.moveTo(x + length, y + height); ctx.lineTo(x, y + height); ctx.lineTo(x, y + height - length);
    ctx.stroke();
  } else if (style === "ticket") {
    ctx.strokeRect(x, y, width, height);
    ctx.setLineDash([weight * 2, weight * 2]);
    ctx.strokeRect(x + weight * 2, y + weight * 2, width - weight * 4, height - weight * 4);
  } else if (style === "artdeco") {
    ctx.strokeRect(x, y, width, height);
    ctx.strokeRect(x + weight * 3, y + weight * 3, width - weight * 6, height - weight * 6);
    const c = Math.min(width, height) * 0.16;
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + width - c, y);
    ctx.moveTo(x, y + c);
    ctx.lineTo(x, y + height - c);
    ctx.moveTo(x + c, y + height);
    ctx.lineTo(x + width - c, y + height);
    ctx.moveTo(x + width, y + c);
    ctx.lineTo(x + width, y + height - c);
    ctx.moveTo(x + c, y);
    ctx.quadraticCurveTo(x, y, x, y + c);
    ctx.moveTo(x + width - c, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + c);
    ctx.moveTo(x, y + height - c);
    ctx.quadraticCurveTo(x, y + height, x + c, y + height);
    ctx.moveTo(x + width, y + height - c);
    ctx.quadraticCurveTo(x + width, y + height, x + width - c, y + height);
    ctx.stroke();
  } else if (style === "oval") {
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(
      x + width / 2,
      y + height / 2,
      Math.max(1, width / 2 - weight * 3),
      Math.max(1, height / 2 - weight * 3),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  } else if (style === "floral") {
    ctx.strokeRect(x, y, width, height);
    const motif = Math.max(12, Math.min(22, weight * 3));
    drawFlower(x + motif, y + motif, motif * 0.7, 8);
    drawFlower(x + width - motif, y + motif, motif * 0.7, 8);
    drawFlower(x + motif, y + height - motif, motif * 0.7, 8);
    drawFlower(x + width - motif, y + height - motif, motif * 0.7, 8);
    ctx.beginPath();
    ctx.moveTo(x + motif * 2.2, y);
    ctx.quadraticCurveTo(x + width / 2, y - motif, x + width - motif * 2.2, y);
    ctx.moveTo(x + motif * 2.2, y + height);
    ctx.quadraticCurveTo(x + width / 2, y + height + motif, x + width - motif * 2.2, y + height);
    ctx.stroke();
  } else if (style === "lace") {
    ctx.strokeRect(x, y, width, height);
    const inset = weight * 3;
    ctx.strokeRect(x + inset, y + inset, width - inset * 2, height - inset * 2);
    const motif = Math.max(8, weight * 2);
    for (let cx = x + motif; cx < x + width; cx += motif * 2.5) {
      ctx.beginPath();
      ctx.arc(cx, y + inset, motif, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, y + height - inset, motif, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    for (let cy = y + motif; cy < y + height; cy += motif * 2.5) {
      ctx.beginPath();
      ctx.arc(x + inset, cy, motif, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + width - inset, cy, motif, Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
    }
  } else if (style === "ornate-svg") {
    drawSvgNineSlice(svgBorders.ornate, x, y, width, height);
  } else if (style === "flourish-svg") {
    drawSvgNineSlice(svgBorders.flourish, x, y, width, height);
  } else if (style === "curly-svg") {
    if (svgBorders.curly.complete && svgBorders.curly.naturalWidth) {
      ctx.drawImage(svgBorders.curly, x, y, width, height);
    }
  } else if (style === "uploaded-svg") {
    drawSvgNineSlice(uploadedBorderSvg, x, y, width, height);
  }
  ctx.restore();
}

function renderLabel() {
  const widthMm = Number(elements.labelWidth.value);
  const heightMm = Number(elements.labelHeight.value);
  const height = heightMm * DOTS_PER_MM;
  const width = PRINTER_WIDTH;

  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = width;
  baseCanvas.height = height;
  const baseContext = baseCanvas.getContext("2d");
  const displayContext = ctx;
  ctx = baseContext;

  elements.canvasSize.textContent = `${widthMm} × ${heightMm} mm`;
  elements.headerFontSizeOutput.value = `${elements.headerFontSize.value} px`;
  elements.bodyFontSizeOutput.value = `${elements.bodyFontSize.value} px`;
  elements.headerLineHeightOutput.value = `${elements.headerLineHeight.value}%`;
  elements.bodyLineHeightOutput.value = `${elements.bodyLineHeight.value}%`;
  elements.labelHeightOutput.value = `${heightMm} mm`;

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#000";
  ctx.textBaseline = "alphabetic";

  const margin = Number(elements.margin.value);
  const borderWeight = Number(elements.borderWidth.value);
  const printableWidth = width - margin * 2;
  drawBorder(
    selectedBorder(),
    margin,
    margin,
    printableWidth,
    height - margin * 2,
    borderWeight
  );

  ctx.textAlign = elements.textAlign.value;
  ctx.textBaseline = "middle";

  const left = elements.textAlign.value === "left"
    ? margin + borderWeight * 2
    : elements.textAlign.value === "right"
      ? width - margin - borderWeight * 2
      : width / 2;
  const rotated = elements.rotation.value === "90";
  const layoutWidth = rotated ? height : width;
  const layoutHeight = rotated ? width : height;
  const maxWidth = layoutWidth - margin * 4 - borderWeight * 4;
  const headerSize = Number(elements.headerFontSize.value);
  const headerWeight = elements.headerBold.classList.contains("active") ? "700 " : "";
  const headerStyle = elements.headerItalic.classList.contains("active") ? "italic " : "";
  const headerFont = `${headerStyle}${headerWeight}${headerSize}px ${elements.headerFontFamily.value}`;
  const headerLines = wrapText(elements.headerText.value, headerFont, maxWidth);
  const headerLineHeight = headerSize * (Number(elements.headerLineHeight.value) / 100);
  const bodySize = Number(elements.bodyFontSize.value);
  const bodyWeight = elements.bodyBold.classList.contains("active") ? "700 " : "";
  const bodyStyle = elements.bodyItalic.classList.contains("active") ? "italic " : "";
  const bodyFont = `${bodyStyle}${bodyWeight}${bodySize}px ${elements.bodyFontFamily.value}`;
  const bodySourceLines = elements.bodyText.value.split("\n").filter(line => line.trim());
  const bodyLines = [];
  for (const sourceLine of bodySourceLines) {
    const trimmed = sourceLine.trim();
    const prefix = trimmed.startsWith("- ") && elements.bulletStyle.value
      ? `${elements.bulletStyle.value} `
      : "";
    const lineText = trimmed.startsWith("- ") ? trimmed.slice(2) : trimmed;
    const wrapped = wrapText(`${prefix}${lineText}`, bodyFont, maxWidth);
    bodyLines.push(...wrapped);
  }
  const bodyLineHeight = bodySize * (Number(elements.bodyLineHeight.value) / 100);
  const contentHeight =
    headerLines.length * headerLineHeight +
    (bodyLines.length ? bodyLineHeight * bodyLines.length + bodySize * 0.6 : 0);
  const yStart = layoutHeight / 2 - contentHeight / 2 + headerSize * 0.45;
  let y = yStart;

  if (elements.rotation.value !== "90") {
    ctx.font = headerFont;
    for (const line of headerLines) {
      ctx.fillText(line, left, y);
      y += headerLineHeight;
    }

    if (headerLines.length && bodyLines.length) {
      y += bodySize * 0.15;
    }

    ctx.font = bodyFont;
    for (const line of bodyLines) {
      ctx.fillText(line, left, y);
      y += bodyLineHeight;
    }
  }

  if (uploadedImage && elements.rotation.value !== "90") {
    const scale = Number(elements.imageScale.value) / 100;
    const opacity = Number(elements.imageOpacity.value) / 100;
    const targetWidth = width * scale;
    const targetHeight = uploadedImage.height * targetWidth / uploadedImage.width;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(
      uploadedImage,
      width / 2 - targetWidth / 2,
      height / 2 - targetHeight / 2,
      targetWidth,
      targetHeight
    );
    ctx.restore();
  }

  drawPreviewBottomFeed(height);

  ctx = displayContext;
  if (elements.rotation.value === "90") {
    elements.canvas.width = height;
    elements.canvas.height = width;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);
    ctx.save();
    ctx.translate(elements.canvas.width / 2, elements.canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(baseCanvas, -width / 2, -height / 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#000";
    ctx.textAlign = elements.textAlign.value;
    ctx.textBaseline = "middle";

    const previewTextLeft = elements.textAlign.value === "left"
      ? margin + borderWeight * 2
      : elements.textAlign.value === "right"
        ? elements.canvas.width - margin - borderWeight * 2
        : elements.canvas.width / 2;
    const previewTextTop = (elements.canvas.height - contentHeight) / 2 + headerSize * 0.45;
    let previewY = previewTextTop;

    ctx.font = headerFont;
    for (const line of headerLines) {
      ctx.fillText(line, previewTextLeft, previewY);
      previewY += headerLineHeight;
    }
    if (headerLines.length && bodyLines.length) {
      previewY += bodySize * 0.15;
    }
    ctx.font = bodyFont;
    for (const line of bodyLines) {
      ctx.fillText(line, previewTextLeft, previewY);
      previewY += bodyLineHeight;
    }
    ctx.restore();

    if (uploadedImage) {
      const scale = Number(elements.imageScale.value) / 100;
      const opacity = Number(elements.imageOpacity.value) / 100;
      const targetWidth = elements.canvas.width * scale;
      const targetHeight = uploadedImage.height * targetWidth / uploadedImage.width;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(
        uploadedImage,
        elements.canvas.width / 2 - targetWidth / 2,
        elements.canvas.height / 2 - targetHeight / 2,
        targetWidth,
        targetHeight
      );
      ctx.restore();
    }

    if (uploadedImage) {
      const scale = Number(elements.imageScale.value) / 100;
      const opacity = Number(elements.imageOpacity.value) / 100;
      const targetWidth = width * scale;
      const targetHeight = uploadedImage.height * targetWidth / uploadedImage.width;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(
        uploadedImage,
        width / 2 - targetWidth / 2,
        height / 2 - targetHeight / 2,
        targetWidth,
        targetHeight
      );
      ctx.restore();
    }
  } else {
    elements.canvas.width = PRINTER_WIDTH;
    elements.canvas.height = height;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, PRINTER_WIDTH, height);
    ctx.drawImage(baseCanvas, 0, 0);
  }
}

function drawPreviewBottomFeed(height) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.04)";
  ctx.fillRect(0, height - 8, PRINTER_WIDTH, 8);
  ctx.restore();
}

function log(message) {
  const stamp = new Date().toLocaleTimeString();
  elements.diagnosticLog.textContent = `[${stamp}] ${message}\n${elements.diagnosticLog.textContent}`;
}

function setStatus(message, kind = "disconnected") {
  elements.printerStatus.textContent = message;
  elements.printerStatus.className = `status ${kind}`;
}

async function connectPrinter() {
  if (!navigator.bluetooth) {
    setStatus("Web Bluetooth is unavailable", "error");
    log("Use Chrome on Android or Chrome/Edge on Windows over a secure HTTPS address.");
    return;
  }

  try {
    log("Opening device chooser...");
    const android = /Android/i.test(navigator.userAgent);
    const request = android
      ? {
          acceptAllDevices: true,
          optionalServices: [0xAE30, 0xAE3A, 0xAF30]
        }
      : {
          filters: [{ namePrefix: "MX" }, { namePrefix: "MXW" }],
          optionalServices: [0xAE30, 0xAE3A, 0xAF30]
        };
    bluetoothDevice = await navigator.bluetooth.requestDevice(request);
    log(`Selected ${bluetoothDevice.name || bluetoothDevice.id}`);

    bluetoothDevice.addEventListener("gattserverdisconnected", () => {
      controlCharacteristic = null;
      dataCharacteristic = null;
      gattServer = null;
      elements.printButton.disabled = true;
      setStatus("Disconnected", "disconnected");
      log("GATT connection lost.");
    });

    gattServer = await bluetoothDevice.gatt.connect();
    const service = await gattServer.getPrimaryService(0xAE30);
    controlCharacteristic = await service.getCharacteristic(0xAE01);
    dataCharacteristic = await service.getCharacteristic(0xAE03);
    elements.printButton.disabled = false;
    setStatus("Connected", "connected");
    log("Connected to AE30 / AE01 / AE03.");
  } catch (error) {
    setStatus("Connection failed", "error");
    log(error.message || String(error));
  }
}

function crc8(data) {
  let crc = 0;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x80) ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    }
  }
  return crc;
}

function packet(command, payload = new Uint8Array([0])) {
  const data = new Uint8Array(7 + payload.length + 1);
  data.set([0x22, 0x21, command, 0, payload.length & 0xff, (payload.length >> 8) & 0xff]);
  data.set(payload, 6);
  data[6 + payload.length] = crc8(payload);
  data[7 + payload.length] = 0xff;
  return data;
}

function buildPrintCanvas() {
  const printCanvas = document.createElement("canvas");
  printCanvas.width = elements.rotation.value === "90" ? elements.canvas.height : PRINTER_WIDTH;
  printCanvas.height = elements.rotation.value === "90" ? elements.canvas.width : elements.canvas.height;
  const printContext = printCanvas.getContext("2d");
  printContext.fillStyle = "#fff";
  printContext.fillRect(0, 0, printCanvas.width, printCanvas.height);

  if (elements.rotation.value === "90") {
    printContext.save();
    printContext.translate(printCanvas.width / 2, printCanvas.height / 2);
    printContext.rotate(-Math.PI / 2);
    printContext.drawImage(
      elements.canvas,
      -elements.canvas.width / 2,
      -elements.canvas.height / 2
    );
    printContext.restore();
  } else {
    printContext.drawImage(elements.canvas, 0, 0);
  }
  return printCanvas;
}

function canvasToMono(canvas) {
  const canvasContext = canvas.getContext("2d");
  const image = canvasContext.getImageData(0, 0, canvas.width, canvas.height).data;
  const rows = new Uint8Array(canvas.height * (canvas.width / 8));
  const threshold = Number(elements.printThreshold.value);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const index = (y * canvas.width + x) * 4;
      const gray = (image[index] * 0.299 + image[index + 1] * 0.587 + image[index + 2] * 0.114);
      if (gray < threshold) {
        rows[y * 48 + (x >> 3)] |= 1 << (x & 7);
      }
    }
  }
  return rows;
}

async function writeControl(command, payload) {
  await controlCharacteristic.writeValue(packet(command, payload));
}

function delay(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

async function printLabel() {
  if (!controlCharacteristic || !dataCharacteristic) {
    setStatus("Connect first", "error");
    return;
  }
  if (printerBusy) return;
  printerBusy = true;
  elements.printButton.disabled = true;

  try {
    setStatus("Preparing label...", "connected");
    log("Sending print job...");

    await writeControl(0xA2, new Uint8Array([Number(elements.printerIntensity.value)]));
    await writeControl(0xA1, new Uint8Array([0]));

    const printCanvas = buildPrintCanvas();
    const lines = printCanvas.height;
    const request = new Uint8Array([
      lines & 0xff, (lines >> 8) & 0xff, 0x30, 0x00
    ]);
    await writeControl(0xA9, request);

    const rows = canvasToMono(printCanvas);
    const mtu = bluetoothDevice.gatt.device?.mtu || 185;
    const chunkSize = Math.max(20, Math.min(182, mtu - 3));
    for (let offset = 0; offset < rows.length; offset += chunkSize) {
      await dataCharacteristic.writeValue(rows.slice(offset, offset + chunkSize));
      await delay(25);
    }

    await writeControl(0xAD, new Uint8Array([0]));
    setStatus("Print data sent", "connected");
    log(`Sent ${lines} rows (${rows.length} bytes).`);
  } catch (error) {
    setStatus("Print failed", "error");
    log(error.message || String(error));
  } finally {
    printerBusy = false;
    elements.printButton.disabled = !controlCharacteristic;
  }
}

function downloadPreview() {
  const link = document.createElement("a");
  link.download = "vintage-label.png";
  link.href = buildPrintCanvas().toDataURL("image/png");
  link.click();
}

function saveSettings() {
  const state = {
    headerText: elements.headerText.value,
    bodyText: elements.bodyText.value,
    bulletStyle: elements.bulletStyle.value,
    headerFontFamily: elements.headerFontFamily.value,
    headerFontSize: elements.headerFontSize.value,
    headerBold: elements.headerBold.classList.contains("active"),
    headerItalic: elements.headerItalic.classList.contains("active"),
    headerLineHeight: elements.headerLineHeight.value,
    bodyFontFamily: elements.bodyFontFamily.value,
    bodyFontSize: elements.bodyFontSize.value,
    bodyBold: elements.bodyBold.classList.contains("active"),
    bodyItalic: elements.bodyItalic.classList.contains("active"),
    bodyLineHeight: elements.bodyLineHeight.value,
    textAlign: elements.textAlign.value,
    rotation: elements.rotation.value,
    labelWidth: elements.labelWidth.value,
    labelHeight: elements.labelHeight.value,
    border: selectedBorder(),
    borderWidth: elements.borderWidth.value,
    margin: elements.margin.value,
    imageScale: elements.imageScale.value,
    imageOpacity: elements.imageOpacity.value,
    printerIntensity: elements.printerIntensity.value,
    printThreshold: elements.printThreshold.value,
    uploadedImageDataUrl,
    uploadedBorderSvgDataUrl
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    log("Settings could not be saved because browser storage is full.");
  }
  return state;
}

function restoreSettings() {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return;
  }
  if (!state) return;

  const fields = [
    ["headerText", "headerText"],
    ["bodyText", "bodyText"],
    ["bulletStyle", "bulletStyle"],
    ["headerFontFamily", "headerFontFamily"],
    ["headerFontSize", "headerFontSize"],
    ["headerBold", "headerBold"],
    ["headerItalic", "headerItalic"],
    ["headerLineHeight", "headerLineHeight"],
    ["bodyFontFamily", "bodyFontFamily"],
    ["bodyFontSize", "bodyFontSize"],
    ["bodyBold", "bodyBold"],
    ["bodyItalic", "bodyItalic"],
    ["bodyLineHeight", "bodyLineHeight"],
    ["textAlign", "textAlign"],
    ["rotation", "rotation"],
    ["labelWidth", "labelWidth"],
    ["labelHeight", "labelHeight"],
    ["borderWidth", "borderWidth"],
    ["margin", "margin"],
    ["imageScale", "imageScale"],
    ["imageOpacity", "imageOpacity"],
    ["printerIntensity", "printerIntensity"],
    ["printThreshold", "printThreshold"]
  ];
  for (const [key, elementName] of fields) {
    if (state[key] !== undefined && elements[elementName]) {
      if (elements[elementName].classList?.contains("format-button")) {
        elements[elementName].classList.toggle("active", Boolean(state[key]));
        elements[elementName].setAttribute("aria-pressed", String(Boolean(state[key])));
      } else {
        elements[elementName].value = state[key];
      }
    }
  }
  if (state.border) {
    const preset = document.querySelector(`input[name="border"][value="${state.border}"]`);
    if (preset) {
      document.querySelectorAll('input[name="border"]').forEach(radio => { radio.checked = false; });
      preset.checked = true;
    }
    document.querySelectorAll(".align-button").forEach(button => {
      button.classList.toggle("active", button.dataset.align === elements.textAlign.value);
    });
  }
  if (state.uploadedImageDataUrl) {
    const image = new Image();
    image.onload = () => {
      uploadedImage = image;
      uploadedImageDataUrl = reader.result;
      renderLabel();
      saveSettings();
      refreshSavedLabels();
      saveSettings();
    };
    uploadedImageDataUrl = state.uploadedImageDataUrl;
    image.src = state.uploadedImageDataUrl;
  }
  if (state.uploadedBorderSvgDataUrl) {
    const image = new Image();
    image.onload = () => {
      uploadedBorderSvg = image;
      renderLabel();
    };
    uploadedBorderSvgDataUrl = state.uploadedBorderSvgDataUrl;
    image.src = state.uploadedBorderSvgDataUrl;
  }

  elements.headerFontSizeOutput.value = `${elements.headerFontSize.value} px`;
  elements.bodyFontSizeOutput.value = `${elements.bodyFontSize.value} px`;
  elements.labelHeightOutput.value = `${elements.labelHeight.value} mm`;
  elements.imageScaleOutput.value = `${elements.imageScale.value}%`;
  elements.imageOpacityOutput.value = `${elements.imageOpacity.value}%`;
  elements.printerIntensityOutput.value = `${elements.printerIntensity.value} / 93`;
  elements.printThresholdOutput.value = `${elements.printThreshold.value}`;
}

elements.imageUpload.addEventListener("change", () => {
  const file = elements.imageUpload.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      uploadedImage = image;
      renderLabel();
    };
    image.onerror = () => log(`Could not load image: ${file.name}`);
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

elements.borderSvgUpload.addEventListener("change", () => {
  const file = elements.borderSvgUpload.files?.[0];
  if (!file) return;
  if (file.type !== "image/svg+xml" && !file.name.toLowerCase().endsWith(".svg")) {
    log("Please choose an SVG border file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      uploadedBorderSvg = image;
      uploadedBorderSvgDataUrl = reader.result;
      const preset = document.querySelector('input[name="border"][value="uploaded-svg"]');
      document.querySelectorAll('input[name="border"]').forEach(radio => { radio.checked = false; });
      preset.checked = true;
      renderLabel();
      saveSettings();
    };
    image.onerror = () => log(`Could not load SVG border: ${file.name}`);
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

for (const element of [
  elements.headerText, elements.bodyText, elements.bulletStyle,
  elements.headerFontFamily, elements.headerFontSize, elements.bodyFontFamily,
  elements.bodyFontSize, elements.headerLineHeight, elements.bodyLineHeight,
  elements.textAlign, elements.rotation,
  elements.labelWidth, elements.labelHeight, elements.borderWidth, elements.margin,
  elements.imageScale, elements.imageOpacity, elements.printerIntensity, elements.printThreshold
]) {
  element.addEventListener("input", () => {
    renderLabel();
    saveSettings();
  });
  element.addEventListener("change", () => {
    renderLabel();
    saveSettings();
  });
}

for (const radio of document.querySelectorAll('input[name="border"]')) {
  radio.addEventListener("change", () => {
    const controls = document.querySelector(".controls");
    const panelScroll = controls?.scrollTop || 0;
    renderLabel();
    saveSettings();
    if (controls) {
      controls.scrollTop = panelScroll;
    }
  });
}

for (const button of [elements.headerBold, elements.headerItalic, elements.bodyBold, elements.bodyItalic]) {
  button.addEventListener("click", () => {
    const active = !button.classList.contains("active");
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
    renderLabel();
    saveSettings();
  });
}

for (const button of document.querySelectorAll(".align-button")) {
  button.addEventListener("click", () => {
    elements.textAlign.value = button.dataset.align;
    document.querySelectorAll(".align-button").forEach(option => {
      option.classList.toggle("active", option.dataset.align === button.dataset.align);
    });
    renderLabel();
    saveSettings();
  });
}

elements.imageScale.addEventListener("input", () => {
  elements.imageScaleOutput.value = `${elements.imageScale.value}%`;
});
elements.imageOpacity.addEventListener("input", () => {
  elements.imageOpacityOutput.value = `${elements.imageOpacity.value}%`;
});
elements.printerIntensity.addEventListener("input", () => {
  elements.printerIntensityOutput.value = `${elements.printerIntensity.value} / 93`;
});
elements.printThreshold.addEventListener("input", () => {
  elements.printThresholdOutput.value = `${elements.printThreshold.value}`;
});

async function refreshSavedLabels() {
  try {
    const response = await fetch("/api/labels");
    if (!response.ok) throw new Error(`Storage returned ${response.status}`);
    const labels = await response.json();
    elements.savedLabelList.replaceChildren();
    if (!labels.length) {
      elements.savedLabelList.add(new Option("No saved labels", ""));
    } else {
      for (const name of labels) {
        elements.savedLabelList.add(new Option(name, name));
      }
    }
    elements.savedLabelStatus.textContent = `${labels.length} saved label${labels.length === 1 ? "" : "s"}.`;
  } catch (error) {
    elements.savedLabelStatus.textContent = `Storage unavailable: ${error.message}`;
  }
}

elements.saveOnlineButton.addEventListener("click", async () => {
  const name = elements.savedLabelName.value.trim();
  if (!name) {
    elements.savedLabelStatus.textContent = "Enter a label name first.";
    return;
  }
  const state = saveSettings();
  try {
    const response = await fetch("/api/labels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, state })
    });
    if (!response.ok) throw new Error(`Storage returned ${response.status}`);
    elements.savedLabelStatus.textContent = `Saved "${name}".`;
    await refreshSavedLabels();
  } catch (error) {
    elements.savedLabelStatus.textContent = `Save failed: ${error.message}`;
  }
});

elements.refreshLabelsButton.addEventListener("click", refreshSavedLabels);
elements.loadLabelButton.addEventListener("click", async () => {
  const name = elements.savedLabelList.value;
  if (!name) return;
  try {
    const response = await fetch(`/api/labels/${encodeURIComponent(name)}`);
    if (!response.ok) throw new Error(`Storage returned ${response.status}`);
    const state = await response.json();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    restoreSettings();
    renderLabel();
    elements.savedLabelName.value = name;
    elements.savedLabelStatus.textContent = `Loaded "${name}".`;
  } catch (error) {
    elements.savedLabelStatus.textContent = `Load failed: ${error.message}`;
  }
});

elements.connectButton.addEventListener("click", connectPrinter);
elements.downloadButton.addEventListener("click", downloadPreview);
elements.printButton.addEventListener("click", printLabel);

restoreSettings();

const borderPreset = new URLSearchParams(window.location.search).get("border");
if (borderPreset) {
  const preset = document.querySelector(`input[name="border"][value="${borderPreset}"]`);
  if (preset) {
    document.querySelectorAll('input[name="border"]').forEach(radio => { radio.checked = false; });
    preset.checked = true;
  }
}

const testParams = new URLSearchParams(window.location.search);
if (testParams.has("width")) elements.labelWidth.value = testParams.get("width");
if (testParams.has("height")) elements.labelHeight.value = testParams.get("height");
if (testParams.has("rotation")) elements.rotation.value = testParams.get("rotation");
if (testParams.has("header")) elements.headerText.value = testParams.get("header");
if (testParams.has("body")) elements.bodyText.value = testParams.get("body");

renderLabel();
refreshSavedLabels();
