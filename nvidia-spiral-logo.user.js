// ==UserScript==
// @name         NVIDIA Spiral Logo
// @namespace    robertpelloni
// @version      1.0
// @description  Makes the NVIDIA logo in the upper-left corner rotate in a spiral whenever you visit nvidia.com. Hover pauses it so the logo still clicks cleanly.
// @author       Bobbi for Robert
// @match        https://*.nvidia.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/nvidia-spiral-logo.user.js
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/nvidia-spiral-logo.user.js
// ==/UserScript==

(function () {
  'use strict';

  // ---- the spiral -------------------------------------------------------
  // One loop: the logo spins a full 360° while its center traces a small
  // spiral — out from home, around, and back in — so it reads as a spin
  // travelling a spiral path rather than a plain in-place rotation.
  const CSS = `
    @keyframes nvidiaSpiralSpin {
      0%   { transform: rotate(0deg)    translate(0px, 0px)     scale(1); }
      12%  { transform: rotate(45deg)   translate(2px, -3px)    scale(1.03); }
      25%  { transform: rotate(90deg)   translate(5px, -2px)    scale(1.06); }
      37%  { transform: rotate(135deg)  translate(6px, 2px)     scale(1.09); }
      50%  { transform: rotate(180deg)  translate(3px, 6px)     scale(1.12); }
      62%  { transform: rotate(225deg)  translate(-2px, 5px)    scale(1.09); }
      75%  { transform: rotate(270deg)  translate(-6px, 1px)    scale(1.06); }
      87%  { transform: rotate(315deg)  translate(-3px, -4px)   scale(1.03); }
      100% { transform: rotate(360deg)  translate(0px, 0px)     scale(1); }
    }
    .nvidia-spiral-logo {
      animation: nvidiaSpiralSpin 7s linear infinite;
      transform-origin: 50% 50%;
      transform-box: fill-box;
      will-change: transform;
    }
    a:hover .nvidia-spiral-logo,
    .nvidia-spiral-logo:hover {
      animation-play-state: paused;
    }
    @media (prefers-reduced-motion: reduce) {
      .nvidia-spiral-logo { animation: none; }
    }
  `;
  const style = document.createElement('style');
  style.setAttribute('data-nvidia-spiral', '1');
  style.textContent = CSS;
  document.head.appendChild(style);

  // ---- find the upper-left logo ----------------------------------------
  // NVIDIA's header markup shifts between pages, so try the known shapes
  // first, then fall back to: the first home-link inside the page header
  // or nav that wraps a graphic, in the top-left region of the screen.
  const graphicOf = a =>
    a && a.querySelector('svg, img, [class*="logo" i]');

  const findLogo = () => {
    const direct = document.querySelector(
      'header [class*="logo" i] svg, header [class*="logo" i] img,' +
      'nav [class*="logo" i] svg, nav [class*="logo" i] img,' +
      '[class*="nv-logo" i] svg, [class*="nv-logo" i] img');
    if (direct) return direct;
    const scopes = document.querySelectorAll('header, nav, [role="banner"]');
    for (const scope of scopes) {
      const links = scope.querySelectorAll('a[href]');
      for (const a of links) {
        const g = graphicOf(a);
        if (!g) continue;
        const r = a.getBoundingClientRect();
        if (r.width > 0 && r.left < 320 && r.top < 140) return g;
      }
    }
    return null;
  };

  const apply = el => {
    if (!el || el.classList.contains('nvidia-spiral-logo')) return false;
    el.classList.add('nvidia-spiral-logo');
    return true;
  };

  if (apply(findLogo())) return;

  // The header can render after document-idle on the app-style pages;
  // watch briefly, then stop either way.
  const obs = new MutationObserver(() => {
    if (apply(findLogo())) obs.disconnect();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => obs.disconnect(), 15000);
})();
