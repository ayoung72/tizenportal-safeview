# TizenPortal SafeView

A TizenBrew application-module prototype for browsing in one view with a TV remote.

## What it does

- Loads pages through the optional SafeView LAN proxy so sites that reject embedded pages can be displayed.
- Keeps the page in a sandboxed iframe with pop-up/new-window permissions omitted.
- Uses a full-screen website area with a compact address bar and Settings button.
- Injects an on-page remote pointer: use the TV arrows to move it, Enter/OK to activate controls, and Back to return to the address bar or previous page.
- Saves the 12 most recent searches and sites locally on the TV; choose Home to reopen one.
- Keeps same-window HTTP redirects and redirects opened by an intentional remote click inside the current page; unsolicited pop-up windows remain blocked.
- Provides large Back, Forward, Reload, Home, address/search, and saved-site controls, with directional focus movement for TV remotes.
- Stores saved sites in local browser storage.

## Limits to understand

- The proxy is a prototype. It does not provide Brave Shields, reliable ad/tracker filtering, or fingerprinting defenses.
- Blocking pop-up windows does not stop a page from drawing an overlay or invisible controls inside its own content. The app cannot reliably inspect cross-origin page content to remove them.
- The proxy strips upstream frame restrictions, but complex sites that depend on direct origin behavior, service workers, downloads, sign-in, or advanced JavaScript navigation may still fail.
- Some sign-in, playback, download, or cross-site storage features may not work in the sandbox.
- The Samsung TV and its WebKit/Chromium build may ignore or incompletely implement iframe sandbox restrictions. This needs testing on the actual TV.

## TizenBrew module

TizenBrew identifies this as an `app` module in `package.json`; its `appPath` points to `app/index.html`. TizenBrew serves application modules as web pages. This repository is the public source that can be added through Module Manager > Add GitHub Module.

## Status

Run `node proxy/safeview-proxy.mjs` on the PC while the TV is browsing. On the TV, choose Proxy and enter `http://192.168.20.9:8765` (use the PC's current LAN IP if it changes). The proxy rejects private/local network destinations. TV and PC must be on the same LAN, and Windows Firewall must allow inbound TCP 8765 on the private network.

TizenBrew's GitHub CDN path may keep a branch-cached copy. To force this build, remove SafeView from Module Manager, fully exit and reopen TizenBrew, then add the module ref `ayoung72/tizenportal-safeview@h` and reopen SafeView.

Popup windows are prevented by the iframe sandbox. Page content can still draw overlays or deceptive controls inside its own viewport; this prototype cannot reliably remove those.

