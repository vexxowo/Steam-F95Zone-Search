// ==UserScript==
// @name         Steam → F95Zone Search
// @namespace    http://tampermonkey.net/
// @version      1.2.1
// @description  Adds a dedicated F95Zone search button to Steam Store, Community Hub, and SteamDB pages
// @author       vexxowo
// @match        https://store.steampowered.com/app/*
// @match        https://steamcommunity.com/app/*
// @match        https://steamdb.info/app/*
// @icon         https://f95zone.to/favicon.ico
// @license      MIT
// @updateURL    https://raw.githubusercontent.com/vexxowo/Steam-F95Zone-Search/main/steam-f95zone-search.user.js
// @downloadURL  https://raw.githubusercontent.com/vexxowo/Steam-F95Zone-Search/main/steam-f95zone-search.user.js
// @grant        GM_xmlhttpRequest
// @connect      f95zone.to
// ==/UserScript==

(function () {
    'use strict';

    function resolveSearchUrl(title, btn) {
        const fallback = `https://f95zone.to/search/?q=${encodeURIComponent(title)}&c[title_only]=1&o=relevance`;
        btn.href = fallback;

        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://f95zone.to/',
            onload: function (r1) {
                const tokenMatch = r1.responseText.match(/data-csrf="([^"]+)"/);
                if (!tokenMatch) return;

                GM_xmlhttpRequest({
                    method: 'POST',
                    url: 'https://f95zone.to/search/search',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    data: [
                        `keywords=${encodeURIComponent(title)}`,
                        `c[title_only]=1`,
                        `order=relevance`,
                        `_xfToken=${encodeURIComponent(tokenMatch[1])}`
                    ].join('&'),
                    onload: function (r2) {
                        if (r2.finalUrl && /\/search\/\d+\//.test(r2.finalUrl)) {
                            btn.href = r2.finalUrl;
                        }
                    },
                    onerror: function () { /* keep fallback */ }
                });
            },
            onerror: function () { /* keep fallback */ }
        });
    }

    // ── Favicon loader (bypasses CSP via GM_xmlhttpRequest) ─────────────────

    function fetchFavicon(img) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://f95zone.to/favicon.ico',
            responseType: 'arraybuffer',
            onload: function (r) {
                const bytes = new Uint8Array(r.response);
                let binary = '';
                bytes.forEach(b => binary += String.fromCharCode(b));
                img.src = 'data:image/x-icon;base64,' + btoa(binary);
            }
        });
    }

    // ── Steam store & community hub ──────────────────────────────────────────

    // Language-independent: finds the sibling nav button by its destination URL
    // (Store page <-> Community Hub for the current app) instead of its text.
    function findSteamNavLink() {
        const appIdMatch = location.pathname.match(/\/app\/(\d+)/);
        if (!appIdMatch) return null;
        const appId = appIdMatch[1];

        const wantedHost = location.hostname === 'store.steampowered.com'
            ? 'steamcommunity.com'
            : 'store.steampowered.com';

        return [...document.querySelectorAll('a.btnv6_blue_hoverfade.btn_medium')].find(a => {
            if (a.classList.contains('f95zone-btn')) return false;
            if (a.offsetHeight === 0) return false;
            try {
                const u = new URL(a.href, location.href);
                return u.hostname === wantedHost &&
                       u.pathname.replace(/\/+$/, '') === `/app/${appId}`;
            } catch (e) {
                return false;
            }
        }) || null;
    }

    function injectSteam() {
        const targetLink = findSteamNavLink();
        const titleEl = document.querySelector('#appHubAppName, .apphub_AppName, .persona_name.text_white a');

        if (!targetLink || !titleEl) return false;
        const h = targetLink.offsetHeight;
        if (h === 0) return false;
        const navBar = targetLink.parentElement;
        if (navBar.querySelector('.f95zone-btn')) return true;

        const rawTitle = titleEl.textContent.trim();
        const title = location.hostname === 'store.steampowered.com'
            ? rawTitle.replace(/\s*\[.*?\]\s*/g, '').trim()
            : rawTitle;

        const btn = document.createElement('a');
        btn.target    = '_blank';
        btn.rel       = 'noopener noreferrer';
        btn.title     = 'View on F95Zone';
        btn.className = 'f95zone-btn ' + targetLink.className;
        btn.style.cssText = `
            height: ${h}px !important;
            width: 46px !important;
            line-height: ${h}px !important;
            padding: 0 !important;
            margin-right: 4px !important;
            display: inline-block !important;
            vertical-align: top !important;
            text-align: center !important;
            box-sizing: border-box !important;
        `;

        const img = document.createElement('img');
        img.width  = 16;
        img.height = 16;
        img.style.cssText = 'vertical-align: middle; pointer-events: none;';
        // Load via GM_xmlhttpRequest so a CSP or tracker/ad blocker can't leave a blank button
        fetchFavicon(img);
        btn.appendChild(img);
        navBar.insertBefore(btn, targetLink);

        resolveSearchUrl(title, btn);
        return true;
    }

    // ── SteamDB ──────────────────────────────────────────────────────────────

    function injectSteamDB() {
        // Title is in the page heading
        const titleEl = document.querySelector('h1[itemprop="name"], .pagehead h1, #main h1');
        if (!titleEl) return false;

        // "Store" button links to store.steampowered.com — insert our button before it
        const storeBtn = [...document.querySelectorAll('a')].find(
            a => a.textContent.trim() === 'Store' && a.href.includes('store.steampowered.com')
        );
        if (!storeBtn) return false;
        if (storeBtn.offsetHeight === 0) return false;

        const container = storeBtn.parentElement;
        if (container.querySelector('.f95zone-btn')) return true;

        const title = titleEl.textContent.trim();

        const btn = document.createElement('a');
        btn.target    = '_blank';
        btn.rel       = 'noopener noreferrer';
        btn.title     = 'View on F95Zone';
        btn.className = 'f95zone-btn ' + storeBtn.className;

        // Match SteamDB's button layout: favicon + label text
        btn.style.cssText = storeBtn.style.cssText; // inherit any inline styles

        const img = document.createElement('img');
        // Use GM_xmlhttpRequest to fetch favicon as base64 — bypasses SteamDB's CSP
        img.width  = 16;
        img.height = 16;
        img.style.cssText = 'vertical-align: middle; pointer-events: none; margin-right: 4px;';
        fetchFavicon(img);
        btn.appendChild(img);

        const label = document.createElement('span');
        label.textContent = 'F95';
        btn.appendChild(label);

        container.insertBefore(btn, storeBtn);

        resolveSearchUrl(title, btn);
        return true;
    }

    // ── Dispatch ─────────────────────────────────────────────────────────────

    const injectFn = location.hostname === 'steamdb.info' ? injectSteamDB : injectSteam;

    const interval = setInterval(() => {
        if (injectFn()) clearInterval(interval);
    }, 500);
    setTimeout(() => clearInterval(interval), 10000);
})();
