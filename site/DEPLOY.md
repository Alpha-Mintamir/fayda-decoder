# Deploying to fayda-decoder.alphalabshq.com (cPanel)

The page is plain PHP with no dependencies, no database, and no build step.

1. **Create the subdomain.** In cPanel go to Domains (or Subdomains), add
   `fayda-decoder` under `alphalabshq.com`. Note the document root it creates,
   for example `~/fayda-decoder.alphalabshq.com`.
2. **Upload the files.** Copy the contents of this `site/` folder (not the
   folder itself) into that document root: `index.php` and the `assets/`
   directory. File Manager zip upload or FTP both work.
3. **Check the PHP version.** Any PHP 7.4 or newer is fine (MultiPHP Manager
   in cPanel). No extensions beyond the defaults are needed.
4. **Enable HTTPS.** Run AutoSSL (SSL/TLS Status in cPanel) so the subdomain
   gets a certificate. The playground uses the browser clipboard and crypto
   APIs, which require a secure context.
5. Done. Visit https://fayda-decoder.alphalabshq.com.

Notes:

- The version badge fetches the latest version from the npm registry at most
  once every 6 hours and caches it in `.npm-version.cache` next to `index.php`.
  If the server cannot write that file or reach the registry, the page silently
  shows the fallback version. Nothing else touches the network server-side.
- The playground runs entirely in the visitor's browser via the CDN build of
  the npm package. Card photos are never uploaded to the server.
- To update the page later, just re-upload the changed files.
