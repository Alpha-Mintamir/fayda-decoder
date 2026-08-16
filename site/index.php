<?php
// Landing page for fayda-decoder. Upload the contents of this folder to the
// document root of fayda-decoder.alphalabshq.com. Requires PHP 7.4+.

$version = '0.1.0';
$cacheFile = __DIR__ . '/.npm-version.cache';
if (is_readable($cacheFile) && time() - filemtime($cacheFile) < 21600) {
    $cached = trim((string) file_get_contents($cacheFile));
    if ($cached !== '') {
        $version = $cached;
    }
} else {
    $ctx = stream_context_create(['http' => ['timeout' => 3]]);
    $json = @file_get_contents('https://registry.npmjs.org/fayda-decoder/latest', false, $ctx);
    if ($json !== false) {
        $data = json_decode($json, true);
        if (is_array($data) && !empty($data['version'])) {
            $version = $data['version'];
            @file_put_contents($cacheFile, $version);
        }
    }
}
$year = date('Y');
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>fayda-decoder | Decode the Fayda ID QR code, offline</title>
<meta name="description" content="Open-source library that decodes the QR code on the Ethiopian Fayda national ID card into clean JSON and verifies its digital signature. Browser and Node, fully offline, no Fayda API access needed.">
<meta property="og:title" content="fayda-decoder">
<meta property="og:description" content="Decode and verify the Fayda ID card QR code, entirely on-device. No API access needed.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://fayda-decoder.alphalabshq.com">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css?v=<?php echo htmlspecialchars($version); ?>">
</head>
<body>

<header class="nav">
  <div class="container nav-inner">
    <a class="brand" href="#top">
      <svg class="brand-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="2"/>
        <rect x="14" y="2" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="2"/>
        <rect x="2" y="14" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="2"/>
        <path d="M14 14h3v3h-3zM19 19h3v3h-3zM19 14h3M14 19v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
      <span>fayda-decoder</span>
    </a>
    <nav class="nav-links" aria-label="Main">
      <a href="#playground">Playground</a>
      <a href="#features">Features</a>
      <a href="#usage">Usage</a>
      <a href="#trust">Trust model</a>
    </nav>
    <div class="nav-actions">
      <a class="btn btn-ghost" href="https://www.npmjs.com/package/fayda-decoder" target="_blank" rel="noopener">npm</a>
      <a class="btn btn-outline" href="https://github.com/Alpha-Mintamir/fayda-decoder" target="_blank" rel="noopener">
        <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
        GitHub
      </a>
    </div>
  </div>
</header>

<main id="top">

  <section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <a class="badge-pill" href="https://www.npmjs.com/package/fayda-decoder" target="_blank" rel="noopener">
          <span class="badge-dot"></span>
          v<?php echo htmlspecialchars($version); ?> on npm
        </a>
        <h1>Read the Fayda ID card.<br>No API access needed.</h1>
        <p class="lede">
          fayda-decoder turns the QR code on the Ethiopian Fayda national ID card
          into clean JSON: name, gender, FAN, date of birth, and the face photo.
          It runs entirely on-device, in the browser or Node, and it can verify
          the card's digital signature to catch forgeries.
        </p>
        <div class="install-row">
          <div class="install-box">
            <span class="install-prompt">$</span>
            <code id="install-cmd">npm install fayda-decoder</code>
            <button class="copy-btn" data-copy="npm install fayda-decoder" aria-label="Copy install command">
              <svg class="icon-copy" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <svg class="icon-check" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
            </button>
          </div>
          <a class="btn btn-primary" href="#playground">Try it with a card photo</a>
        </div>
        <p class="hero-note">MIT licensed. Community project, not affiliated with or endorsed by NIDP.</p>
      </div>

      <div class="hero-output" aria-label="Example decoder output">
        <div class="window">
          <div class="window-bar">
            <span class="window-title">decodeImage(cardPhoto)</span>
            <span class="verify-chip">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
              signature verified
            </span>
          </div>
<pre class="window-body"><code>{
  <span class="j-key">"ok"</span>: <span class="j-bool">true</span>,
  <span class="j-key">"document"</span>: <span class="j-str">"fayda"</span>,
  <span class="j-key">"payload_version"</span>: <span class="j-str">"4"</span>,
  <span class="j-key">"fields"</span>: {
    <span class="j-key">"full_name"</span>: <span class="j-str">"Abebe Kebede Alemu"</span>,
    <span class="j-key">"gender"</span>: <span class="j-str">"M"</span>,
    <span class="j-key">"fan"</span>: <span class="j-str">"6140123412341234"</span>,
    <span class="j-key">"date_of_birth"</span>: <span class="j-str">"2002-11-26"</span>,
    <span class="j-key">"face"</span>: { <span class="j-key">"format"</span>: <span class="j-str">"webp"</span>, <span class="j-key">"base64"</span>: <span class="j-str">"UklGR..."</span> }
  },
  <span class="j-key">"signature"</span>: { <span class="j-key">"present"</span>: <span class="j-bool">true</span>, <span class="j-key">"jws"</span>: <span class="j-str">"eyJhbGciOi..."</span> }
}</code></pre>
        </div>
        <p class="output-caption">Synthetic sample data. Real cards decode the same way.</p>
      </div>
    </div>
  </section>

  <section class="section" id="playground">
    <div class="container">
      <div class="section-head">
        <h2>Try it right here</h2>
        <p>
          Drop a photo of the back of a Fayda card. Decoding happens in your
          browser using the actual npm package. The photo is never uploaded and
          this page has no server-side processing of it.
        </p>
      </div>
      <div class="playground card">
        <div id="dropzone" class="dropzone" tabindex="0" role="button" aria-label="Choose or drop a card photo">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 15-3.9-3.9a1.5 1.5 0 0 0-2.2 0L7 19"/></svg>
          <p class="dz-title">Drop a card photo here, or click to choose</p>
          <p class="dz-sub">JPEG, PNG, or WebP. Works with phone photos and screenshots.</p>
          <input type="file" id="file-input" accept="image/*" hidden>
        </div>
        <div id="play-status" class="play-status" hidden></div>
        <div id="play-result" class="play-result" hidden>
          <div class="play-result-head">
            <div id="result-badges" class="result-badges"></div>
            <label class="face-toggle"><input type="checkbox" id="show-face"> Show face thumbnail</label>
          </div>
          <div class="play-result-body">
            <pre id="result-json" class="result-json"><code></code></pre>
            <div id="face-panel" class="face-panel" hidden>
              <img id="face-img" alt="Face thumbnail from the QR code" width="96" height="96">
              <p>Embedded in the QR itself, not read from the card front.</p>
            </div>
          </div>
        </div>
        <p class="play-privacy">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          Everything stays in this tab. Reload the page and it is gone.
        </p>
      </div>
    </div>
  </section>

  <section class="section" id="features">
    <div class="container">
      <div class="section-head">
        <h2>Built for real-world conditions</h2>
        <p>
          The Fayda QR is unusually dense because it embeds a face image, and
          real card photos are blurry, dark, and recompressed by messaging apps.
          This library is tuned for exactly that.
        </p>
      </div>
      <div class="feature-grid">
        <div class="card feature">
          <div class="feature-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.36 6.64A9 9 0 1 1 5.64 6.64"/><path d="M12 2v10"/></svg></div>
          <h3>Fully offline</h3>
          <p>No network calls, no telemetry, no logging. Personal data never leaves the device unless your app sends it somewhere.</p>
        </div>
        <div class="card feature">
          <div class="feature-icon feature-icon-accent"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></div>
          <h3>Signature verification</h3>
          <p>Fayda cards carry an RS256 signature from NIDP covering every field and the face. Verify it offline to catch printed fakes.</p>
        </div>
        <div class="card feature">
          <div class="feature-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2-7 4 14 2-7h6"/></svg></div>
          <h3>Reads bad photos</h3>
          <p>A preprocessing pipeline with contrast, grayscale, and upscaling passes decodes photos that ordinary QR scanners reject.</p>
        </div>
        <div class="card feature">
          <div class="feature-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m8 10 -2 2 2 2M16 10l2 2-2 2M13 8l-2 8"/></svg></div>
          <h3>Serious QR engine</h3>
          <p>Detection runs on zxing-cpp compiled to WebAssembly. Popular pure-JS QR libraries fail on the dense Fayda code; this one does not.</p>
        </div>
        <div class="card feature">
          <div class="feature-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></div>
          <h3>Browser and Node</h3>
          <p>One package for both. Native codecs in the browser, sharp on the server. ESM and CommonJS builds with full TypeScript types.</p>
        </div>
        <div class="card feature">
          <div class="feature-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/></svg></div>
          <h3>Predictable results</h3>
          <p>Structured error codes you can map straight to UX, partial parsing that never fails on one bad field, and a published JSON schema.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="usage">
    <div class="container">
      <div class="section-head">
        <h2>Three ways in</h2>
        <p>Start from whatever you already have: QR text, an image file, or raw camera pixels.</p>
      </div>
      <div class="card code-card">
        <div class="tabs" role="tablist" aria-label="Usage examples">
          <button class="tab active" role="tab" aria-selected="true" data-tab="tab-image">Image bytes</button>
          <button class="tab" role="tab" aria-selected="false" data-tab="tab-text">QR text</button>
          <button class="tab" role="tab" aria-selected="false" data-tab="tab-verify">Verify signature</button>
        </div>
        <div class="tab-panels">
<pre class="tab-panel active" id="tab-image" role="tabpanel"><code><span class="c-kw">import</span> { decodeImage } <span class="c-kw">from</span> <span class="c-str">"fayda-decoder"</span>;

<span class="c-cm">// A photo, screenshot, or upload. In Node, install sharp first.</span>
<span class="c-kw">const</span> result = <span class="c-kw">await</span> <span class="c-fn">decodeImage</span>(bytes, { includeFace: <span class="c-bool">true</span> });

<span class="c-kw">if</span> (result.ok) {
  console.<span class="c-fn">log</span>(result.fields.full_name);   <span class="c-cm">// "Abebe Kebede Alemu"</span>
  console.<span class="c-fn">log</span>(result.fields.fan);         <span class="c-cm">// "6140123412341234"</span>
  console.<span class="c-fn">log</span>(result.fields.date_of_birth); <span class="c-cm">// "2002-11-26"</span>
}</code></pre>
<pre class="tab-panel" id="tab-text" role="tabpanel"><code><span class="c-kw">import</span> { decodePayload } <span class="c-kw">from</span> <span class="c-kw">"fayda-decoder"</span>;

<span class="c-cm">// Already scanned the QR with your own scanner? Pass the raw text.</span>
<span class="c-kw">const</span> result = <span class="c-fn">decodePayload</span>(qrText);

<span class="c-kw">if</span> (!result.ok) {
  <span class="c-cm">// result.error.code: NO_QR_FOUND, QR_UNREADABLE,</span>
  <span class="c-cm">// NOT_FAYDA, or UNSUPPORTED_VERSION</span>
}</code></pre>
<pre class="tab-panel" id="tab-verify" role="tabpanel"><code><span class="c-kw">import</span> { decodeImage } <span class="c-kw">from</span> <span class="c-str">"fayda-decoder"</span>;
<span class="c-kw">import</span> { verifySignature } <span class="c-kw">from</span> <span class="c-str">"fayda-decoder/verify"</span>;

<span class="c-kw">const</span> decoded = <span class="c-kw">await</span> <span class="c-fn">decodeImage</span>(bytes);

<span class="c-kw">if</span> (decoded.ok) {
  <span class="c-kw">const</span> auth = <span class="c-kw">await</span> <span class="c-fn">verifySignature</span>(decoded);
  <span class="c-kw">if</span> (auth.verified) {
    <span class="c-cm">// NIDP signed these exact fields. The card data is genuine.</span>
  }
}</code></pre>
        </div>
      </div>

      <div class="error-table-wrap">
        <h3>Error codes map straight to UX</h3>
        <table class="error-table">
          <thead><tr><th>Code</th><th>Meaning</th><th>What to tell the user</th></tr></thead>
          <tbody>
            <tr><td><code>NO_QR_FOUND</code></td><td>No QR detected in the image</td><td>Retake the photo</td></tr>
            <tr><td><code>QR_UNREADABLE</code></td><td>QR detected but not decodable</td><td>Get closer, add light</td></tr>
            <tr><td><code>NOT_FAYDA</code></td><td>A QR was read but it is not a Fayda payload</td><td>Flip to the back of the card</td></tr>
            <tr><td><code>UNSUPPORTED_VERSION</code></td><td>Unknown payload version, raw data still returned</td><td>Update fayda-decoder</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="section" id="trust">
    <div class="container">
      <div class="section-head">
        <h2>An honest trust model</h2>
        <p>
          Anyone can print a QR code with any name on it. Parsing alone is not
          authentication, which is why verification is a separate, explicit step
          and why this page is precise about what it proves.
        </p>
      </div>
      <div class="trust-grid">
        <div class="card trust-col trust-yes">
          <h3>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
            Verification proves
          </h3>
          <ul>
            <li>The name, FAN, date of birth, gender, and face in the QR were signed by NIDP's card-signing key.</li>
            <li>The payload was not modified after signing. Change one character and verification fails.</li>
            <li>The card data is authentic without any network call, using the same key NIDP's own offline scanner uses.</li>
          </ul>
        </div>
        <div class="card trust-col trust-no">
          <h3>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            It does not prove
          </h3>
          <ul>
            <li>That the card is still valid today. Revocation checks require NIDP's online services.</li>
            <li>That the person holding the card is its owner. That is a face-match problem, outside this library's scope.</li>
            <li>That NIDP endorses this tool. It is an independent community project under the MIT license.</li>
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section class="section cta-section">
    <div class="container cta-inner">
      <h2>Ship identity features this week</h2>
      <p>Fintech onboarding, delivery verification, hospital registration, HR systems. If the user can show you their card, you can read it.</p>
      <div class="cta-actions">
        <div class="install-box">
          <span class="install-prompt">$</span>
          <code>npm install fayda-decoder</code>
          <button class="copy-btn" data-copy="npm install fayda-decoder" aria-label="Copy install command">
            <svg class="icon-copy" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <svg class="icon-check" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
          </button>
        </div>
        <a class="btn btn-outline" href="https://github.com/Alpha-Mintamir/fayda-decoder" target="_blank" rel="noopener">Read the docs on GitHub</a>
      </div>
    </div>
  </section>

</main>

<footer class="footer">
  <div class="container footer-inner">
    <p>
      fayda-decoder v<?php echo htmlspecialchars($version); ?> · MIT License ·
      <a href="https://github.com/Alpha-Mintamir/fayda-decoder" target="_blank" rel="noopener">GitHub</a> ·
      <a href="https://www.npmjs.com/package/fayda-decoder" target="_blank" rel="noopener">npm</a>
    </p>
    <p class="footer-fine">
      &copy; <?php echo $year; ?> Alpha Labs. Community project, not affiliated with or endorsed by
      Ethiopia's National ID Program. "Fayda" is NIDP's brand. You are the data
      controller for anything you decode.
    </p>
  </div>
</footer>

<script src="assets/app.js?v=<?php echo htmlspecialchars($version); ?>" type="module"></script>
</body>
</html>
