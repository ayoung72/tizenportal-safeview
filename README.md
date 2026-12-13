# TizenPortal SafeView

A TizenBrew application-module prototype for browsing in one view with a TV remote.

## What it does

- Loads one website at a time inside a sandboxed iframe.
- Omits the iframe permissions that allow pop-up windows and top-level navigation.
- Provides large Back, Forward, Reload, Home, address/search, and saved-site controls.
- Stores saved sites in local browser storage.

## Limits to understand

- This is not a full browser engine and does not provide Brave Shields, ad blocking, tracker filtering, or fingerprinting defenses.
- Blocking pop-up windows does not stop a page from drawing an overlay or invisible controls inside its own content. The app cannot reliably inspect cross-origin page content to remove them.
- Websites that set `X-Frame-Options` or a restrictive Content Security Policy may refuse to load in an iframe.
- Some sign-in, playback, download, or cross-site storage features may not work in the sandbox.
- The Samsung TV and its WebKit/Chromium build may ignore or incompletely implement iframe sandbox restrictions. This needs testing on the actual TV.

## TizenBrew module

TizenBrew identifies this as an `app` module in `package.json`; its `appPath` points to `app/index.html`. TizenBrew serves application modules as web pages. This repository is the public source that can be added through Module Manager > Add GitHub Module.

## Status

Prototype source only. It has not yet been run on the TV or verified against the TV's browser engine.

