/* A small travelling companion, shared by every page. No dependencies. */
(() => {
    'use strict';

    if (document.getElementById('site-whale')) return;

    const storageKey = 'mattiagaratti.whale.v1';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    let saved = {};
    try {
        saved = JSON.parse(sessionStorage.getItem(storageKey)) || {};
    } catch (_) { /* The companion also works when browser storage is unavailable. */ }

    const whale = document.createElement('div');
    whale.id = 'site-whale';
    whale.setAttribute('aria-hidden', 'true');
    whale.innerHTML = `
        <div class="whale-heading"><div class="whale-bob">
            <svg viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg" focusable="false">
                <defs>
                    <linearGradient id="whale-blue" gradientUnits="userSpaceOnUse" x1="48" y1="54" x2="82" y2="132">
                        <stop stop-color="#a5e4ed"/><stop offset="1" stop-color="#55a9c8"/>
                    </linearGradient>
                </defs>
                <g class="whale-tail" stroke="#24637e" stroke-width="2.5" stroke-linejoin="round">
                    <!-- The stock bends at the body. The flukes pitch around its narrow end. -->
                    <path d="M126 79 C145 93 161 97 178 87 Q182 85 184 90 C169 105 153 117 126 124"
                        fill="url(#whale-blue)"/>
                    <g class="whale-flukes">
                        <path d="M177 88 C178 78 191 75 202 74 Q211 73 218 67
                            C215 78 206 86 198 88 Q192 91 185 88 Q190 96 186 102
                            C182 109 173 114 163 115 C169 109 170 103 170 99 Q170 91 177 88Z"
                            fill="#6dbcd3"/>
                        <path d="M176 89 Q185 81 197 79 Q190 83 182 89 Q183 97 176 103 Q179 95 176 89Z"
                            fill="#57a4c1" stroke="none"/>
                    </g>
                </g>
                <path d="M128 80.5 C115 71 109 59 92 55 C63 49 33 53 25 76 Q18 91 23 103 C32 123 73 131 108 127 Q119 126 128 123.5"
                    fill="url(#whale-blue)" stroke="#24637e" stroke-width="2.5"/>
                <path d="M24 101 C55 112 94 115 127 107 Q137 105 145 101 C134 111 122 122 107 126 C71 130 34 122 24 101Z" fill="#d5eef0"/>
                <path d="M55 113 Q71 121 88 120 M72 111 Q89 119 105 117 M91 110 Q108 116 122 112"
                    fill="none" stroke="#96cbd5" stroke-width="2" stroke-linecap="round"/>
                <path class="whale-flipper" d="M101 99 Q114 102 126 117 Q110 130 99 117 Q94 110 101 99Z"
                    fill="#4a9cbd" stroke="#24637e" stroke-width="2.5" stroke-linejoin="round"/>
                <ellipse cx="42" cy="99" rx="8" ry="4" fill="#e9b1b6" opacity=".65"/>
                <g class="whale-eye">
                    <circle cx="43" cy="86" r="5" fill="#173f57"/>
                    <circle cx="41.5" cy="84.5" r="1.6" fill="#fff"/>
                </g>
                <path d="M29 97 Q35 102 40 99" fill="none" stroke="#24637e" stroke-width="2.5" stroke-linecap="round"/>
                <path d="M58 60 Q63 57 68 60" fill="none" stroke="#3d8fae" stroke-width="2.5" stroke-linecap="round"/>
                <g class="whale-spout" fill="#b6edf4" stroke="#74cbdc" stroke-width="1.5" stroke-linecap="round">
                    <path d="M63 55 C61 38 48 31 46 22 C59 22 64 31 65 37 C68 24 76 17 86 19 C85 28 72 31 68 54Z"/>
                    <ellipse cx="40" cy="17" rx="3" ry="5" transform="rotate(-28 40 17)"/>
                    <ellipse cx="93" cy="14" rx="3" ry="5" transform="rotate(28 93 14)"/>
                    <ellipse cx="66" cy="8" rx="2.5" ry="4"/>
                </g>
            </svg>
        </div></div>`;

    const toggle = document.createElement('button');
    toggle.id = 'whale-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', whale.id);
    toggle.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3 12c0-3 3-5 6-4 3 0 4 4 7 4 2 0 3-2 3-4-2 0-3-1-3-3 2 0 3 1 4 2 0-2 1-3 3-3 1 4-1 6-3 7-1 6-6 8-11 7-4 0-6-2-6-6Z"/>
            <circle cx="7" cy="11" r=".8" class="whale-toggle-eye"/>
        </svg>
        <span class="whale-toggle-label"></span>
        <span class="whale-toggle-state" aria-hidden="true"></span>`;
    document.body.append(whale, toggle);

    let paused = saved.paused === true;
    let bounds;
    let segments = [];
    let perimeter = 0;
    let distance = 0;
    let x = 0;
    let y = 0;
    let tilt = 0;
    let direction = saved.direction === 1 ? 1 : -1;
    let frame = null;
    let previousTime = null;
    let menuOpen = document.body.classList.contains('is-menu-visible');
    const heading = whale.querySelector('.whale-heading');
    const headerBar = document.querySelector('header > :first-child');
    // Keep the tail, blink and spout in the same phase across full page loads.
    const animationEpoch = Number.isFinite(saved.epoch) ? saved.epoch : Date.now();
    whale.style.setProperty('--whale-delay', `${-(Date.now() - animationEpoch) / 1000}s`);

    function normalise(value, min, max) {
        return max === min ? 0 : clamp((value - min) / (max - min), 0, 1);
    }

    function measure(relativeX, relativeY) {
        const width = whale.offsetWidth;
        const height = whale.offsetHeight;
        const viewportWidth = document.documentElement.clientWidth;
        const viewportHeight = window.innerHeight;
        const button = toggle.getBoundingClientRect();
        const edge = 8;
        const left = Math.min(edge, Math.max(0, viewportWidth - width));
        const right = Math.max(left, viewportWidth - width - edge);
        const bottom = Math.max(0, viewportHeight - height - edge);
        const top = Math.min(bottom, (headerBar?.getBoundingClientRect().bottom || 0) + edge);
        const clearance = 15;
        const buttonLeft = clamp(button.left - width - clearance, left, right);
        const buttonTop = clamp(button.top - height - clearance, top, bottom);
        // Keep the bottom edge low except directly around the button and its safe-area inset.
        const hasDetour = buttonLeft > left + 4 && buttonLeft < right && buttonTop > top + 4 && buttonTop < bottom;
        const floor = hasDetour ? bottom : buttonTop;
        bounds = { left, right, top, bottom: floor };
        const corners = [[left, top], [right, top]];
        if (hasDetour) corners.push([right, buttonTop], [buttonLeft, buttonTop], [buttonLeft, bottom]);
        else corners.push([right, floor]);
        corners.push([left, floor]);
        segments = [];
        perimeter = 0;
        x = left;
        y = top;
        if (right === left || floor === top) return;

        // Sample the short rounded turns only on resize. Swimming then interpolates straight segments.
        const points = [];
        for (let i = 0; i < corners.length; i++) {
            const [cx, cy] = corners[i];
            const [px, py] = corners[(i + corners.length - 1) % corners.length];
            const [nx, ny] = corners[(i + 1) % corners.length];
            const inLength = Math.hypot(cx - px, cy - py);
            const outLength = Math.hypot(nx - cx, ny - cy);
            const radius = Math.min(20, inLength / 2, outLength / 2);
            const startX = cx + (px - cx) * radius / inLength;
            const startY = cy + (py - cy) * radius / inLength;
            const endX = cx + (nx - cx) * radius / outLength;
            const endY = cy + (ny - cy) * radius / outLength;
            for (let step = 0; step <= 8; step++) {
                const t = step / 8;
                const s = 1 - t;
                points.push([s * s * startX + 2 * s * t * cx + t * t * endX,
                    s * s * startY + 2 * s * t * cy + t * t * endY]);
            }
        }

        // Old sessions and viewport changes both map to the nearest point on the border.
        const targetX = left + relativeX * (right - left);
        const targetY = top + relativeY * (floor - top);
        let nearest = Infinity;
        distance = 0;
        for (let i = 0; i < points.length; i++) {
            const [ax, ay] = points[i];
            const [bx, by] = points[(i + 1) % points.length];
            const length = Math.hypot(bx - ax, by - ay);
            if (!length) continue;
            const dx = (bx - ax) / length;
            const dy = (by - ay) / length;
            const offset = clamp((targetX - ax) * dx + (targetY - ay) * dy, 0, length);
            const gap = Math.hypot(targetX - ax - offset * dx, targetY - ay - offset * dy);
            if (gap < nearest) {
                nearest = gap;
                distance = perimeter + offset;
            }
            segments.push({ x: ax, y: ay, dx, dy, start: perimeter, end: perimeter + length });
            perimeter += length;
        }
    }

    function draw(delta = 0) {
        if (perimeter > 0) {
            distance = (distance + delta * 0.028) % perimeter;
            const part = segments.find(segment => distance < segment.end);
            const offset = distance - part.start;
            x = part.x + offset * part.dx;
            y = part.y + offset * part.dy;
            if (Math.abs(part.dx) > 0.08) direction = Math.sign(part.dx);
            const targetTilt = part.dy * direction * 13;
            tilt += (targetTilt - tilt) * (1 - Math.exp(-delta / 180));
        }
        whale.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
        // The illustration faces left; flip it when swimming right.
        heading.style.transform = `scaleX(${direction === 1 ? -1 : 1})`;
    }

    function remember() {
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({
                x: normalise(x, bounds.left, bounds.right),
                y: normalise(y, bounds.top, bounds.bottom),
                direction, paused, epoch: animationEpoch
            }));
        } catch (_) { /* Storage can be disabled by the visitor. */ }
    }

    function canSwim() {
        return !paused && !reducedMotion.matches && !document.hidden && !menuOpen;
    }

    function tick(time) {
        frame = null;
        if (!canSwim()) return;
        const delta = previousTime === null ? 0 : Math.min(time - previousTime, 64);
        previousTime = time;
        draw(delta);
        frame = requestAnimationFrame(tick);
    }

    function syncActivity() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        previousTime = null;
        whale.classList.toggle('is-resting', !canSwim());
        whale.classList.toggle('is-paused', paused);
        whale.classList.toggle('is-reduced-motion', reducedMotion.matches);
        // Hide a paused companion so the visitor can read without distraction.
        toggle.setAttribute('aria-pressed', String(paused));
        const label = paused ? 'Show whale' : 'Hide whale';
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
        toggle.querySelector('.whale-toggle-label').textContent = label;
        // SVG icons instead of the ▶ / Ⅱ characters, which iOS renders as emoji.
        toggle.querySelector('.whale-toggle-state').innerHTML = paused
            ? '<svg viewBox="0 0 12 12" focusable="false"><path d="M3 1.8v8.4L10 6z"/></svg>'
            : '<svg viewBox="0 0 12 12" focusable="false"><rect x="2.5" y="2" width="2.4" height="8" rx=".6"/><rect x="7.1" y="2" width="2.4" height="8" rx=".6"/></svg>';
        if (canSwim()) frame = requestAnimationFrame(tick);
    }

    measure(Number.isFinite(saved.x) ? clamp(saved.x, 0, 1) : 0.76,
        Number.isFinite(saved.y) ? clamp(saved.y, 0, 1) : 1);
    draw();
    syncActivity();

    toggle.addEventListener('click', () => {
        paused = !paused;
        syncActivity();
        remember();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) remember();
        syncActivity();
    });
    new MutationObserver(() => {
        const isOpen = document.body.classList.contains('is-menu-visible');
        if (isOpen !== menuOpen) {
            menuOpen = isOpen;
            syncActivity();
        }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', () => {
        measure(normalise(x, bounds.left, bounds.right), normalise(y, bounds.top, bounds.bottom));
        draw();
    });
    reducedMotion.addEventListener('change', syncActivity);
    window.addEventListener('pagehide', () => {
        remember();
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        previousTime = null;
    });
    window.addEventListener('pageshow', syncActivity);
})();
