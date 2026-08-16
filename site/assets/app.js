// Landing page behavior: copy buttons, code tabs, and the local playground.
// The playground imports the real fayda-decoder package from a CDN and decodes
// entirely in this tab. No image data is ever sent to a server.

const PKG_URL = "https://esm.sh/fayda-decoder@0.1.0";
const VERIFY_URL = "https://esm.sh/fayda-decoder@0.1.0/verify";

/* ---------- Copy buttons ---------- */

for (const btn of document.querySelectorAll(".copy-btn")) {
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add("copied");
      setTimeout(() => btn.classList.remove("copied"), 1600);
    } catch {
      /* clipboard unavailable, nothing to do */
    }
  });
}

/* ---------- Code tabs ---------- */

const tabs = document.querySelectorAll(".tab");
for (const tab of tabs) {
  tab.addEventListener("click", () => {
    for (const t of tabs) {
      t.classList.toggle("active", t === tab);
      t.setAttribute("aria-selected", String(t === tab));
    }
    for (const panel of document.querySelectorAll(".tab-panel")) {
      panel.classList.toggle("active", panel.id === tab.dataset.tab);
    }
  });
}

/* ---------- Playground ---------- */

const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("file-input");
const statusEl = document.getElementById("play-status");
const resultEl = document.getElementById("play-result");
const badgesEl = document.getElementById("result-badges");
const jsonEl = document.querySelector("#result-json code");
const facePanel = document.getElementById("face-panel");
const faceImg = document.getElementById("face-img");
const faceToggle = document.getElementById("show-face");

let modulesPromise = null;
let lastFaceBase64 = null;

function loadModules() {
  if (!modulesPromise) {
    modulesPromise = Promise.all([import(PKG_URL), import(VERIFY_URL)]).then(
      async ([pkg, verify]) => {
        // Fetch and compile the QR engine's wasm up front so the decode
        // timing shown to the user measures decoding, not the download.
        try {
          await pkg.prepareQrEngine({ fireImmediately: true });
        } catch {
          /* engine warms lazily on first decode instead */
        }
        return [pkg, verify];
      },
    );
  }
  return modulesPromise;
}

function setStatus(text, isError = false) {
  statusEl.hidden = false;
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function clearStatus() {
  statusEl.hidden = true;
}

function badge(text, kind) {
  const span = document.createElement("span");
  span.className = "rbadge" + (kind ? " " + kind : "");
  span.textContent = text;
  return span;
}

function displayJson(result) {
  // Truncate long base64 blobs so the output stays readable.
  const clone = JSON.parse(JSON.stringify(result));
  if (clone.fields && clone.fields.face && clone.fields.face.base64) {
    clone.fields.face.base64 = clone.fields.face.base64.slice(0, 24) + "... (" +
      clone.fields.face.base64.length + " chars)";
  }
  if (clone.signature && clone.signature.jws) {
    clone.signature.jws = clone.signature.jws.slice(0, 24) + "...";
  }
  if (clone.raw && clone.raw.payload) {
    clone.raw.payload = clone.raw.payload.slice(0, 24) + "... (" +
      clone.raw.payload.length + " chars)";
  }
  jsonEl.textContent = JSON.stringify(clone, null, 2);
}

const ERROR_HINTS = {
  NO_QR_FOUND: "No QR code found in that image. Try a closer, sharper photo of the back of the card.",
  QR_UNREADABLE: "A QR was detected but could not be read. Try more light or a less compressed image.",
  NOT_FAYDA: "That QR decoded, but it is not a Fayda card payload. Make sure it is the back of the card.",
  UNSUPPORTED_VERSION: "This looks like a Fayda payload with a version this build does not know yet.",
};

async function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus("That file is not an image. Drop a JPEG, PNG, or WebP photo of the card.", true);
    return;
  }

  resultEl.hidden = true;
  facePanel.hidden = true;
  faceToggle.checked = false;
  lastFaceBase64 = null;

  try {
    setStatus("Loading decoder (first run only)...");
    const [pkg, verify] = await loadModules();

    setStatus("Decoding in your browser...");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const started = performance.now();
    const result = await pkg.decodeImage(bytes, { includeFace: true });
    const elapsed = Math.round(performance.now() - started);

    badgesEl.textContent = "";

    if (!result.ok) {
      const hint = ERROR_HINTS[result.error.code] || result.error.message;
      badgesEl.append(badge(result.error.code, "bad"));
      displayJson(result);
      resultEl.hidden = false;
      setStatus(hint, true);
      return;
    }

    clearStatus();
    badgesEl.append(badge("decoded in " + elapsed + " ms", "ok"));

    if (result.fields.face && result.fields.face.base64) {
      lastFaceBase64 = result.fields.face.base64;
    }

    if (result.signature.present) {
      badgesEl.append(badge("verifying signature...", ""));
      displayJson(result);
      resultEl.hidden = false;

      try {
        const auth = await verify.verifySignature(result);
        badgesEl.lastChild.remove();
        if (auth.verified) {
          badgesEl.append(badge("signature verified (" + auth.algorithm + ")", "ok"));
        } else {
          badgesEl.append(badge("signature not verified: " + auth.reason, "bad"));
        }
      } catch {
        badgesEl.lastChild.remove();
        badgesEl.append(badge("verification unavailable", ""));
      }
    } else {
      badgesEl.append(badge("no signature present", ""));
      displayJson(result);
      resultEl.hidden = false;
    }
  } catch (err) {
    setStatus("Something went wrong while decoding: " + (err && err.message ? err.message : err), true);
  }
}

faceToggle.addEventListener("change", () => {
  if (faceToggle.checked && lastFaceBase64) {
    faceImg.src = "data:image/webp;base64," + lastFaceBase64;
    facePanel.hidden = false;
  } else {
    facePanel.hidden = true;
    faceImg.removeAttribute("src");
  }
});

dropzone.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fileInput.click();
  }
});
fileInput.addEventListener("change", () => handleFile(fileInput.files[0]));

dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});
