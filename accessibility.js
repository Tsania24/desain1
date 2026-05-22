(function () {
    // --- 0. CSS Injection ---
    function injectStyles() {
        if (document.getElementById('acc-styles')) return;

        // Try to find the script path to load CSS from same directory
        const scripts = document.getElementsByTagName('script');
        let basePath = '';
        for (let s of scripts) {
            if (s.src.includes('accessibility.js')) {
                basePath = s.src.replace('accessibility.js', '');
                break;
            }
        }

        const link = document.createElement('link');
        link.id = 'acc-styles';
        link.rel = 'stylesheet';
        link.href = basePath + 'accessibility.css';
        document.head.appendChild(link);
    }
    injectStyles();

    // --- 1. HTML Injection ---
    function injectAccessibilityUI() {
        // Floating Action Button
        const fab = document.createElement('div');
        fab.id = 'acc-fab';
        fab.title = 'Menu Aksesibilitas (CTRL+U)';
        fab.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 7h-6v13h-2v-6h-2v6H9V9H3V7h18v2z"/></svg>`;
        document.documentElement.appendChild(fab);

        // Initialize Position with Safety Check
        const initPosition = () => {
            const savedPos = localStorage.getItem('accFabPosition');
            if (savedPos) {
                try {
                    const pos = JSON.parse(savedPos);
                    let left = parseFloat(pos.left);
                    let top = parseFloat(pos.top);

                    // Safety check boundaries
                    const maxLeft = window.innerWidth - 60; // 60 is approx width
                    const maxTop = window.innerHeight - 60;

                    // Clamp values
                    if (left < 0) left = 10;
                    if (left > maxLeft) left = maxLeft - 10;
                    if (top < 0) top = 10;
                    if (top > maxTop) top = maxTop - 10;

                    fab.style.left = `${left}px`;
                    fab.style.top = `${top}px`;
                    fab.style.bottom = 'auto';
                    fab.style.right = 'auto';
                } catch (e) {
                    console.error("Invalid saved position", e);
                    // Fallback to default CSS
                }
            }
        };
        initPosition();

        // Draggable Logic with Snap to Side
        let isDragging = false;
        let startX, startY, initialLeft, initialTop;
        let hasMoved = false;

        const onMouseDown = (e) => {
            // Only left click or touch
            if (e.type === 'mousedown' && e.button !== 0) return;

            isDragging = true;
            hasMoved = false;
            fab.style.transition = 'none'; // Disable transition during drag

            startX = e.clientX || e.touches[0].clientX;
            startY = e.clientY || e.touches[0].clientY;

            const rect = fab.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;

            if (e.type === 'mousedown') e.preventDefault();

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            document.addEventListener('touchmove', onMouseMove, { passive: false });
            document.addEventListener('touchend', onMouseUp);
        };

        const onMouseMove = (e) => {
            if (!isDragging) return;

            const clientX = e.clientX || e.touches[0].clientX;
            const clientY = e.clientY || e.touches[0].clientY;

            const dx = clientX - startX;
            const dy = clientY - startY;

            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
                hasMoved = true;
            }

            let newLeft = initialLeft + dx;
            let newTop = initialTop + dy;

            // Simple Boundary checks during drag
            const maxLeft = window.innerWidth - fab.offsetWidth;
            const maxTop = window.innerHeight - fab.offsetHeight;

            if (newLeft < 0) newLeft = 0;
            if (newLeft > maxLeft) newLeft = maxLeft;
            if (newTop < 0) newTop = 0;
            if (newTop > maxTop) newTop = maxTop;

            fab.style.left = `${newLeft}px`;
            fab.style.top = `${newTop}px`;
            fab.style.bottom = 'auto'; // ensure overrides
            fab.style.right = 'auto';

            e.preventDefault();
        };

        const onMouseUp = () => {
            if (!isDragging) return;
            isDragging = false;

            // Re-enable transition for snapping effect
            fab.style.transition = 'left 0.3s ease, top 0.3s ease';

            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('touchmove', onMouseMove);
            document.removeEventListener('touchend', onMouseUp);

            if (hasMoved) {
                // SNAP TO SIDE LOGIC
                const currentLeft = parseFloat(fab.style.left);
                const windowWidth = window.innerWidth;
                const fabWidth = fab.offsetWidth || 60;

                let finalLeft;
                // If closer to left
                if (currentLeft < (windowWidth / 2)) {
                    finalLeft = 10; // 10px margin from left
                } else {
                    finalLeft = windowWidth - fabWidth - 10; // 10px margin from right
                }

                fab.style.left = `${finalLeft}px`;

                // Save formatted position
                setTimeout(() => {
                    localStorage.setItem('accFabPosition', JSON.stringify({
                        left: fab.style.left,
                        top: fab.style.top
                    }));
                }, 300); // Wait for transition
            }
        };

        fab.addEventListener('mousedown', onMouseDown);
        fab.addEventListener('touchstart', onMouseDown, { passive: false });

        // Handle Window Resize to keep button on screen
        window.addEventListener('resize', () => {
            const rect = fab.getBoundingClientRect();
            const maxLeft = window.innerWidth - rect.width;
            const maxTop = window.innerHeight - rect.height;

            let newLeft = rect.left;
            let newTop = rect.top;
            let updated = false;

            if (newLeft > maxLeft) { newLeft = maxLeft - 10; updated = true; }
            if (newTop > maxTop) { newTop = maxTop - 10; updated = true; }

            if (updated) {
                fab.style.left = `${newLeft}px`;
                fab.style.top = `${newTop}px`;
            }
        });

        // Click handler to prevent opening menu if dragged
        fab.dataset.hasMoved = 'false';
        fab.addEventListener('click', (e) => {
            if (hasMoved) {
                e.stopImmediatePropagation();
                e.preventDefault();
            }
        }, true);


        // Menu Modal
        const menu = document.createElement('div');
        menu.id = 'acc-menu';
        menu.innerHTML = `
            <div class="acc-header">
                <h3>Menu Aksesibilitas (CTRL+U)</h3>
                <button class="acc-close" id="acc-close-btn">
                    <svg style="width:20px;height:20px" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
            <div class="acc-body">
                <div class="acc-grid">
                     <!-- Moda Suara -->
                    <div class="acc-btn" data-feature="voice-mode">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        <span class="acc-btn-label">Moda Suara</span>
                    </div>

                    <!-- Perbesar Teks -->
                    <div class="acc-btn" data-feature="text-plus">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path> <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4h16v16H4z" style="display:none"></path> 
                         <text x="12" y="18" text-anchor="middle" font-size="20" font-weight="bold" fill="currentColor">TT</text>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h14M12 4v16M9 4v0M15 4v0"/></svg>
                    </div>
                    
                    <!-- Perkecil Teks -->
                    <div class="acc-btn" data-feature="text-minus">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8h14M12 8v12M9 8v0M15 8v0"/></svg>
                        <span class="acc-btn-label">Perkecil Teks</span>
                    </div>

                    <!-- Skala Abu-abu -->
                    <div class="acc-btn" data-feature="grayscale">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
                        <span class="acc-btn-label">Skala Abu - Abu</span>
                    </div>

                    <!-- Kontras High -->
                    <div class="acc-btn" data-feature="contrast">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                        <span class="acc-btn-label">Kontras+</span>
                    </div>

                    <!-- Sembunyikan Gambar -->
                    <div class="acc-btn" data-feature="hide-images">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path><line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" stroke-width="2"/></svg>
                        <span class="acc-btn-label">Sembunyikan Gambar</span>
                    </div>

                    <!-- Rata Tulisan (Simple toggle for now) -->
                    <div class="acc-btn" data-feature="text-align">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                        <span class="acc-btn-label">Rata Tulisan</span>
                    </div>

                     <!-- Tulisan Dapat Dibaca -->
                    <div class="acc-btn" data-feature="readable-font">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 10h12M6 14h12M6 18h12"></path> <text x="12" y="8" text-anchor="middle" font-size="10" font-weight="bold" fill="currentColor">A</text></svg>
                        <span class="acc-btn-label">Tulisan Dapat Dibaca</span>
                    </div>
                    
                    <!-- Tinggi Garis -->
                    <div class="acc-btn" data-feature="line-height">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12h16"/></svg>
                        <span class="acc-btn-label">Tinggi Garis</span>
                    </div>

                    <!-- Animasi Dijeda -->
                    <div class="acc-btn" data-feature="pause-animations">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        <span class="acc-btn-label">Animasi Dijeda</span>
                    </div>

                     <!-- Kursor Besar -->
                    <div class="acc-btn" data-feature="cursor">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"></path></svg>
                        <span class="acc-btn-label">Kursor</span>
                    </div>

                     <!-- Spasi Teks -->
                    <div class="acc-btn" data-feature="text-spacing">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12l-2 0m10 0l2 0"/></svg>
                        <span class="acc-btn-label">Spasi Teks</span>
                    </div>

                    <!-- Highlight Links -->
                    <div class="acc-btn" data-feature="highlight-links">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path><rect x="6" y="8" width="12" height="8" rx="1" stroke="currentColor" stroke-width="2"/></svg>
                        <span class="acc-btn-label">Garis Bawahi Tautan</span>
                    </div>
                </div>
                <button class="acc-reset-btn" id="acc-reset-btn">Reset Pengaturan</button>
            </div>
        `;
        document.documentElement.appendChild(menu);

        // Modify text-plus button to have correct icon for 'Perbesar Teks' manually if needed, 
        // but the SVGs loosely match the intent now.
        // Let's ensure 'Perbesar Teks' matches the user's specific icon expectation if possible, 
        // using generic TT icon logic
        const btnPlus = menu.querySelector('[data-feature="text-plus"]');
        if (btnPlus) btnPlus.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h14M12 4v16M9 4v0M15 4v0"/></svg><span class="acc-btn-label">Perbesar Teks</span>`;
    }

    // --- 2. State & Logic ---
    const state = {
        fontSize: 100, // percentage
        grayscale: false,
        contrast: false,
        hideImages: false,
        textAlign: 0, // 0: normal, 1: left, 2: center, 3: right, 4: justify
        readableFont: false,
        lineHeight: 0, // 0: normal, 1: 1.5x, 2: 2.0x
        spacing: 0, // 0: normal, 1: wide, 2: wider
        pauseAnimations: false,
        cursor: false,
        highlightLinks: false,
        voiceMode: false
    };

    function loadState() {
        const saved = localStorage.getItem('accSettings');
        if (saved) {
            Object.assign(state, JSON.parse(saved));
            applyState();
        }
    }

    function saveState() {
        localStorage.setItem('accSettings', JSON.stringify(state));
    }

    function applyState() {
        const html = document.documentElement;
        const body = document.body;

        // Font Size (Zoom approach for PX compatibility)
        // Remove all previous zoom classes
        for (let i = 70; i <= 200; i += 10) {
            html.classList.remove(`acc-zoom-${i}`);
        }
        
        if (state.fontSize !== 100) {
            html.classList.add(`acc-zoom-${state.fontSize}`);
        }

        // Class Toggles
        state.grayscale ? html.classList.add('acc-grayscale') : html.classList.remove('acc-grayscale');
        state.contrast ? html.classList.add('acc-high-contrast') : html.classList.remove('acc-high-contrast');
        state.hideImages ? html.classList.add('acc-hide-images') : html.classList.remove('acc-hide-images');
        state.readableFont ? html.classList.add('acc-readable-font') : html.classList.remove('acc-readable-font');
        state.pauseAnimations ? html.classList.add('acc-pause-animations') : html.classList.remove('acc-pause-animations');
        state.cursor ? html.classList.add('acc-cursor-big') : html.classList.remove('acc-cursor-big');
        state.highlightLinks ? html.classList.add('acc-highlight-links') : html.classList.remove('acc-highlight-links');

        // Text Align
        html.classList.remove('acc-align-left', 'acc-align-center', 'acc-align-right', 'acc-align-justify');
        const alignments = ['', 'acc-align-left', 'acc-align-center', 'acc-align-right', 'acc-align-justify'];
        if (state.textAlign > 0) html.classList.add(alignments[state.textAlign]);

        // Line Height
        html.classList.remove('acc-line-height-1', 'acc-line-height-2');
        if (state.lineHeight === 1) html.classList.add('acc-line-height-1');
        if (state.lineHeight === 2) html.classList.add('acc-line-height-2');

        // Spacing
        html.classList.remove('acc-spacing-1', 'acc-spacing-2');
        if (state.spacing === 1) html.classList.add('acc-spacing-1');
        if (state.spacing === 2) html.classList.add('acc-spacing-2');

        // Update Button Active States
        updateButtonStates();

        // Persistence: Auto-initialize Voice Mode if enabled
        if (state.voiceMode) {
            initVoiceMode(true); // silent = true
        }
    }

    function updateButtonStates() {
        // Helper to toggle active class
        const setBtn = (feature, isActive) => {
            const btn = document.querySelector(`.acc-btn[data-feature="${feature}"]`);
            if (btn) isActive ? btn.classList.add('active') : btn.classList.remove('active');
        };

        setBtn('grayscale', state.grayscale);
        setBtn('contrast', state.contrast);
        setBtn('hide-images', state.hideImages);
        setBtn('readable-font', state.readableFont);
        setBtn('pause-animations', state.pauseAnimations);
        setBtn('cursor', state.cursor);
        setBtn('highlight-links', state.highlightLinks);
        setBtn('voice-mode', state.voiceMode);

        // Cyclical buttons usually don't have "active" state in same way, or just show active if > 0
        setBtn('text-align', state.textAlign > 0);
        setBtn('line-height', state.lineHeight > 0);
        setBtn('text-spacing', state.spacing > 0);

        // Font size doesn't need active state on buttons usually, maybe just visual feedback on click
    }

    function initListeners() {
        const fab = document.getElementById('acc-fab');
        const menu = document.getElementById('acc-menu');

        // Update Menu Position relative to FAB
        function updateMenuPosition() {
            const fabRect = fab.getBoundingClientRect();
            const menuWidth = 320;
            const margin = 25; // Increased gap between FAB and Menu
            const edgeMargin = 20; // Increased gap from screen edges
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;

            // Get menu height (handling case where it's hidden)
            let menuHeight = menu.offsetHeight;
            if (menuHeight === 0) {
                // Temporarily show to measure
                menu.style.visibility = 'hidden';
                menu.style.display = 'block';
                menuHeight = menu.offsetHeight || 500;
                menu.style.display = '';
                menu.style.visibility = '';
            }

            // Horizontal Positioning
            if (fabRect.left + (fabRect.width / 2) < windowWidth / 2) {
                // FAB is on the left half, place menu to the right of FAB
                let leftPos = fabRect.right + margin;
                menu.style.left = `${leftPos}px`;
                menu.style.right = 'auto';

                // Keep menu on screen if it overflows right
                if (leftPos + menuWidth > windowWidth - edgeMargin) {
                    menu.style.left = 'auto';
                    menu.style.right = `${edgeMargin}px`;
                }
            } else {
                // FAB is on the right half, place menu to the left of FAB
                let rightPos = (windowWidth - fabRect.left) + margin;
                menu.style.right = `${rightPos}px`;
                menu.style.left = 'auto';

                // Keep menu on screen if it overflows left
                if (windowWidth - rightPos - menuWidth < edgeMargin) {
                    menu.style.right = 'auto';
                    menu.style.left = `${edgeMargin}px`;
                }
            }

            // Vertical Positioning - Center relative to FAB
            let topPos = fabRect.top + (fabRect.height / 2) - (menuHeight / 2);

            // Bounds check
            if (topPos < edgeMargin) {
                topPos = edgeMargin;
            } else if (topPos + menuHeight > windowHeight - edgeMargin) {
                topPos = windowHeight - menuHeight - edgeMargin;
            }

            menu.style.top = `${topPos}px`;
            menu.style.bottom = 'auto';
        }

        // Toggle Menu
        if (fab) {
            fab.addEventListener('click', () => {
                const isShowing = menu.classList.contains('show');
                if (!isShowing) {
                    updateMenuPosition();
                }
                menu.classList.toggle('show');
            });
        }

        const closeBtn = document.getElementById('acc-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                menu.classList.remove('show');
            });
        }

        // Shortcuts (CTRL+U)
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key.toLowerCase() === 'u') {
                e.preventDefault();
                const isShowing = menu.classList.contains('show');
                if (!isShowing) {
                    updateMenuPosition();
                }
                menu.classList.toggle('show');
            }
        });

        // Feature Buttons
        document.querySelectorAll('.acc-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const feature = this.getAttribute('data-feature');

                switch (feature) {
                    case 'text-plus':
                        if (state.fontSize < 200) state.fontSize += 10;
                        break;
                    case 'text-minus':
                        if (state.fontSize > 70) state.fontSize -= 10;
                        break;
                    case 'grayscale':
                        state.grayscale = !state.grayscale;
                        break;
                    case 'contrast':
                        state.contrast = !state.contrast;
                        break;
                    case 'hide-images':
                        state.hideImages = !state.hideImages;
                        break;
                    case 'readable-font':
                        state.readableFont = !state.readableFont;
                        break;
                    case 'pause-animations':
                        state.pauseAnimations = !state.pauseAnimations;
                        break;
                    case 'cursor':
                        state.cursor = !state.cursor;
                        break;
                    case 'highlight-links':
                        state.highlightLinks = !state.highlightLinks;
                        break;
                    case 'voice-mode':
                        state.voiceMode = !state.voiceMode;
                        if (state.voiceMode) initVoiceMode();
                        else stopVoiceMode();
                        break;
                    case 'text-align':
                        state.textAlign = (state.textAlign + 1) > 4 ? 0 : state.textAlign + 1;
                        break;
                    case 'line-height':
                        state.lineHeight = (state.lineHeight + 1) > 2 ? 0 : state.lineHeight + 1;
                        break;
                    case 'text-spacing':
                        state.spacing = (state.spacing + 1) > 2 ? 0 : state.spacing + 1;
                        break;
                }

                applyState();
                saveState();
            });
        });

        // Reset
        document.getElementById('acc-reset-btn').addEventListener('click', () => {
            state.fontSize = 100;
            state.grayscale = false;
            state.contrast = false;
            state.hideImages = false;
            state.textAlign = 0;
            state.readableFont = false;
            state.lineHeight = 0;
            state.spacing = 0;
            state.pauseAnimations = false;
            state.cursor = false;
            state.highlightLinks = false;
            state.voiceMode = false;

            // Reset FAB Position
            const fab = document.getElementById('acc-fab');
            fab.style.left = '';
            fab.style.top = '';
            fab.style.bottom = '30px'; // Restore default CSS
            fab.style.right = '30px';  // Restore default CSS
            localStorage.removeItem('accFabPosition');

            stopVoiceMode();
            applyState();
            saveState();
        });
    }

    // --- 3. Voice Mode Logic ---
    let voiceHoverHandler = null;
    let voiceClickHandler = null;
    let voiceRecognition = null;
    let voiceTTSTimer = null;
    let voiceIndicator = null;

    function createVoiceIndicator() {
        if (voiceIndicator) return;
        voiceIndicator = document.createElement('div');
        voiceIndicator.id = 'acc-voice-indicator';
        voiceIndicator.innerHTML = `
            <div class="acc-voice-pulse"></div>
            <span>Moda Suara Aktif</span>
            <div class="acc-voice-tip">Hover teks · Klik artikel untuk baca semua · Ucapkan perintah</div>
        `;
        voiceIndicator.style.cssText = `
            position: fixed;
            bottom: 100px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(20, 20, 20, 0.92);
            color: #fff;
            padding: 10px 20px;
            border-radius: 50px;
            font-size: 13px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 999999;
            box-shadow: 0 4px 20px rgba(0,0,0,0.4);
            backdrop-filter: blur(8px);
            flex-direction: column;
            text-align: center;
            min-width: 220px;
            border: 1px solid rgba(255,255,255,0.15);
            font-family: inherit;
        `;
        const style = document.createElement('style');
        style.textContent = `
            .acc-voice-pulse {
                width: 12px; height: 12px;
                background: #f44336; border-radius: 50%;
                animation: acc-pulse-anim 1s infinite;
                flex-shrink: 0;
            }
            @keyframes acc-pulse-anim {
                0%,100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.5); opacity: 0.5; }
            }
            .acc-voice-tip {
                font-size: 10px;
                opacity: 0.65;
                font-weight: 400;
            }
            #acc-voice-indicator .acc-voice-main {
                display: flex; align-items: center; gap: 10px;
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(voiceIndicator);
    }

    function removeVoiceIndicator() {
        if (voiceIndicator) {
            voiceIndicator.remove();
            voiceIndicator = null;
        }
    }

    // --- Speech Queue for uninterrupted article reading ---
    let speechQueue = [];
    let isReadingArticle = false;

    function processQueue() {
        if (speechQueue.length === 0) {
            isReadingArticle = false;
            return;
        }
        const text = speechQueue.shift();
        if (!text || !text.trim()) { processQueue(); return; }
        const utterance = new SpeechSynthesisUtterance(text.trim());
        utterance.lang = 'id-ID';
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        utterance.onend = processQueue;
        utterance.onerror = processQueue;
        window.speechSynthesis.speak(utterance);
    }

    function speakQueue(textArray) {
        window.speechSynthesis.cancel();
        speechQueue = textArray.filter(t => t && t.trim());
        isReadingArticle = speechQueue.length > 1;
        processQueue();
    }

    function speak(text) {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        speechQueue = [];
        isReadingArticle = false;
        if (!text || !text.trim()) return;
        const utterance = new SpeechSynthesisUtterance(text.trim());
        utterance.lang = 'id-ID';
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }

    // Try to find an article container and read it fully
    function readArticle(fromElement) {
        const containerSelectors = [
            'article', '.article-content', '.article-body', '.news-detail',
            '.content-area', '.post-content', '.entry-content', '.berita-content',
            '.konten-artikel', '.detail-content', '.article-text',
            '.main-content', '.hero-content', 'main'
        ];
        let container = null;
        for (const sel of containerSelectors) {
            container = fromElement.closest(sel);
            if (container) break;
        }
        if (!container) {
            // fallback: try querying from document
            for (const sel of containerSelectors) {
                container = document.querySelector(sel);
                if (container) break;
            }
        }
        if (!container) return false;

        // Collect all readable text blocks
        const blocks = container.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, figcaption, blockquote');
        const texts = Array.from(blocks)
            .map(el => el.innerText.trim())
            .filter(t => t.length > 10); // skip very short/empty nodes

        if (texts.length === 0) return false;

        speakQueue(texts);
        return true;
    }

    function getTextToRead(target) {
        if (!target) return '';
        
        // Skip accessibility widget elements
        if (target.closest('#acc-menu') || target.closest('#acc-fab') || target.closest('#acc-voice-indicator')) return '';

        if (target.getAttribute('aria-label')) return target.getAttribute('aria-label');
        if (target.getAttribute('alt')) return target.getAttribute('alt');
        if (target.getAttribute('title')) return target.getAttribute('title');
        
        if (target.innerText && target.innerText.trim().length > 0) {
            const leafTags = ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'A', 'BUTTON', 'SPAN', 'LI', 'TD', 'TH', 'LABEL', 'CAPTION', 'FIGCAPTION', 'STRONG', 'EM'];
            if (target.children.length === 0 || leafTags.includes(target.tagName)) {
                return target.innerText.trim().substring(0, 250); 
            }
        }
        return '';
    }

    function initVoiceMode(silent = false) {
        // Prevent double initialization
        if (voiceHoverHandler || voiceClickHandler) return;

        // TTS on hover — use mouseenter+capture. If article is being read, don't interrupt.
        let lastReadText = '';
        const ARTICLE_CONTAINERS = 'article, .article-content, .article-body, .news-detail, .content-area, .post-content, .entry-content, .berita-content, .konten-artikel, .detail-content, .article-text, .main-content';

        const hoverHandler = (e) => {
            if (!state.voiceMode) return;

            // Don't interrupt article reading unless cursor moves to nav/buttons
            if (isReadingArticle) {
                const isOutsideArticle = !e.target.closest(ARTICLE_CONTAINERS);
                if (!isOutsideArticle) return; // still inside article, keep reading
                // Moved outside article — cancel reading
                window.speechSynthesis.cancel();
                speechQueue = [];
                isReadingArticle = false;
            }

            clearTimeout(voiceTTSTimer);
            voiceTTSTimer = setTimeout(() => {
                const textToRead = getTextToRead(e.target);
                if (textToRead && textToRead !== lastReadText) {
                    lastReadText = textToRead;
                    speak(textToRead);
                }
            }, 50);
        };

        const clickHandler = (e) => {
            if (!state.voiceMode) return;
            clearTimeout(voiceTTSTimer);

            // If clicking inside an article container → read full article
            if (e.target.closest(ARTICLE_CONTAINERS)) {
                const started = readArticle(e.target);
                if (started) {
                    lastReadText = '__article__';
                    return;
                }
            }

            // Otherwise speak the clicked element
            const textToRead = getTextToRead(e.target);
            if (textToRead) {
                lastReadText = textToRead;
                speak(textToRead);
            }
        };

        // mouseenter+capture: fires immediately when cursor enters an element boundary
        document.addEventListener('mouseenter', hoverHandler, true);
        document.body.addEventListener('click', clickHandler);
        
        voiceHoverHandler = hoverHandler;
        voiceClickHandler = clickHandler;


        // Speech Recognition for commands
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            voiceRecognition = new SpeechRecognition();
            voiceRecognition.lang = 'id-ID';
            voiceRecognition.continuous = true;
            voiceRecognition.interimResults = false;

            const commands = {
                'scroll ke bawah': () => window.scrollBy({ top: 400, behavior: 'smooth' }),
                'gulir bawah':     () => window.scrollBy({ top: 400, behavior: 'smooth' }),
                'scroll ke atas':  () => window.scrollBy({ top: -400, behavior: 'smooth' }),
                'gulir atas':      () => window.scrollBy({ top: -400, behavior: 'smooth' }),
                'ke atas':         () => window.scrollTo({ top: 0, behavior: 'smooth' }),
                'ke bawah':        () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }),
                'kembali':         () => window.history.back(),
                'maju':            () => window.history.forward(),
                'muat ulang':      () => location.reload(),
                'refresh':         () => location.reload(),
                'baca halaman':    () => speak(document.body.innerText.substring(0, 1000)),
                'baca konten':     () => {
                    const main = document.querySelector('main, article, .main-content, .content, #content');
                    if (main) speak(main.innerText.substring(0, 1000));
                    else speak(document.body.innerText.substring(0, 1000));
                },
                'stop': () => window.speechSynthesis.cancel(),
                'diam': () => window.speechSynthesis.cancel(),
                'tutup menu': () => document.getElementById('acc-menu')?.classList.remove('show'),
                'buka menu': () => {
                    const m = document.getElementById('acc-menu');
                    if (m) { m.classList.add('show'); }
                },
                'matikan suara': () => {
                    state.voiceMode = false;
                    stopVoiceMode();
                    applyState();
                    saveState();
                    speak('Moda suara dimatikan');
                },
            };

            voiceRecognition.onresult = (event) => {
                const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
                console.log('[VoiceMode] Heard:', transcript);

                let matched = false;
                for (const [cmd, action] of Object.entries(commands)) {
                    if (transcript.includes(cmd)) {
                        action();
                        matched = true;
                        break;
                    }
                }

                if (!matched) {
                    // If no command, just speak the transcript back for confirmation
                    // (optional: could search page instead)
                }
            };

            voiceRecognition.onerror = (e) => {
                if (e.error === 'not-allowed') {
                    speak('Izin mikrofon ditolak. Harap izinkan akses mikrofon untuk moda suara.');
                    state.voiceMode = false;
                    stopVoiceMode();
                    applyState();
                    saveState();
                } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
                    console.warn('[VoiceMode] Recognition error:', e.error);
                }
            };

            voiceRecognition.onend = () => {
                // Restart if voice mode still active
                if (state.voiceMode && voiceRecognition) {
                    try { voiceRecognition.start(); } catch(e) {}
                }
            };

            try {
                voiceRecognition.start();
            } catch(e) {
                console.warn('[VoiceMode] Could not start recognition:', e);
            }
        } else {
            console.warn('[VoiceMode] SpeechRecognition not supported in this browser.');
        }

        createVoiceIndicator();
        if (!silent) {
            speak('Moda suara aktif. Arahkan kursor ke teks untuk membaca, atau ucapkan perintah.');
        } else {
            // Pre-warm the TTS engine so first hover/click is instant
            const warmup = new SpeechSynthesisUtterance(' ');
            warmup.volume = 0;
            warmup.lang = 'id-ID';
            window.speechSynthesis.speak(warmup);
        }
    }

    function stopVoiceMode() {
        window.speechSynthesis.cancel();
        speechQueue = [];
        isReadingArticle = false;
        clearTimeout(voiceTTSTimer);

        if (voiceHoverHandler) {
            document.removeEventListener('mouseenter', voiceHoverHandler, true);
            voiceHoverHandler = null;
        }

        if (voiceClickHandler) {
            document.body.removeEventListener('click', voiceClickHandler);
            voiceClickHandler = null;
        }

        if (voiceRecognition) {
            voiceRecognition.onend = null; // Prevent auto-restart
            try { voiceRecognition.stop(); } catch(e) {}
            voiceRecognition = null;
        }

        removeVoiceIndicator();
    }



    // --- 4. Initialization ---
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            injectAccessibilityUI();
            initListeners();
            loadState();
        });
    } else {
        injectAccessibilityUI();
        initListeners();
        loadState();
    }

})();
