// Puzzle implementations (each receives a container and an onSolve callback)

// ------------------- Puzzle 1 (NEW): Open All Hours (was old Puzzle 4) -------------------
function renderPuzzle1(container, onSolve) {
    const puzzleId = 4; // Kept ID 4 to preserve any stored solution data.
    const puzzleConfig = appConfig.puzzles.find(p => p.id === puzzleId);
    const hintText = puzzleConfig.hintText;
    const hintTimerSeconds = puzzleConfig.hintTimer;
    let hintTimeoutId = null;

    const EXPECTED_ANSWER = "247";
    const TARGETS = ['2', '4', '7'];
    let collected = [];
    let puzzleSolved = false;
    let wrongAttempts = 0;
    const W = 600, H = 400;
    const TORCH_RADIUS = 80;

    const numbers = [
        { x: 120, y: 150, symbol: '2', isTarget: true, caught: false },
        { x: 300, y: 280, symbol: '4', isTarget: true, caught: false },
        { x: 480, y: 90, symbol: '7', isTarget: true, caught: false },
        { x: 50, y: 350, symbol: '1', isTarget: false, caught: false },
        { x: 220, y: 50, symbol: '3', isTarget: false, caught: false },
        { x: 400, y: 370, symbol: '5', isTarget: false, caught: false },
        { x: 540, y: 220, symbol: '6', isTarget: false, caught: false },
        { x: 80, y: 80, symbol: '8', isTarget: false, caught: false },
        { x: 350, y: 150, symbol: '9', isTarget: false, caught: false },
        { x: 520, y: 320, symbol: '0', isTarget: false, caught: false },
    ];

    container.innerHTML = `
        <div style="text-align: center;">
            <div style="background: rgba(0,0,0,0.5); padding: 5px 15px; border-radius: 30px; display: inline-block; margin-bottom: 10px;">
                <h3 style="margin: 0;">🏛️ Open All Hours</h3>
            </div>
            <p>“Here you see the Library, but can you find its opening times?”</p>
            <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 10px;">💡 <strong>Move your finger or cursor</strong> around the image to reveal hidden numbers. Tap/click to catch them.</p>
            <div style="position: relative; display: inline-block;">
                <canvas id="puzzle4Canvas" width="${W}" height="${H}" aria-label="Library image. Move your cursor or finger to reveal hidden numbers; click or tap to catch them." style="border: 2px solid var(--card-border); border-radius: 16px; background: #1a1f2c; cursor: none; touch-action: none;"></canvas>
                <div id="torchCursor" class="torch-cursor" style="display: none;"></div>
            </div>
            <div id="found-numbers-rail" class="found-rail"></div>
            <button id="puzzle4ResetBtn" style="background: #8b3a3a; color: white; border: none; padding: 8px 16px; border-radius: 30px; margin-top: 10px;">Reset Puzzle</button>
            <div id="puzzle4Status" style="margin-top: 10px; font-style: italic; min-height: 30px;" role="status" aria-live="polite"></div>
            <div id="puzzle4HintContainer" style="margin-top: 10px;"></div>
        </div>
    `;

    const canvas = document.getElementById('puzzle4Canvas');
    const ctx = canvas.getContext('2d');
    const torchCursor = document.getElementById('torchCursor');
    const resetBtn = document.getElementById('puzzle4ResetBtn');
    const statusDiv = document.getElementById('puzzle4Status');
    const hintContainer = document.getElementById('puzzle4HintContainer');

    let mouseX = -100, mouseY = -100;
    let lensX = -100, lensY = -100;
    const LENS_OFFSET_X = 0;
    const LENS_OFFSET_Y = -100;
    let mouseInside = false;
    let glowTarget = null;
    let backgroundImage = new Image();
    let imageLoaded = false;
    let bgCanvas = document.createElement('canvas');
    bgCanvas.width = W; bgCanvas.height = H;
    let bgCtx = bgCanvas.getContext('2d');
    let bgReady = false;
    let rafId = null;

    backgroundImage.src = 'images/puzzle4/library.jpg';
    backgroundImage.onload = () => {
        if (backgroundImage.naturalWidth > 0) {
            bgCtx.drawImage(backgroundImage, 0, 0, W, H);
            bgReady = true;
        }
        imageLoaded = true;
        draw();
    };
    backgroundImage.onerror = () => { console.warn('Library image missing – using fallback'); imageLoaded = true; draw(); };

    function updateRailAndCheckCompletion() {
        const rail = document.getElementById('found-numbers-rail');
        if (!rail) return;
        rail.innerHTML = '';
        const sorted = [...collected].sort((a,b) => parseInt(a) - parseInt(b));
        for (let sym of sorted) {
            const span = document.createElement('span');
            span.textContent = sym;
            span.className = 'caught-number';
            rail.appendChild(span);
        }
        if (collected.length === TARGETS.length) {
            rail.style.borderColor = 'var(--accent-gold)';
            if (!puzzleSolved && !container.querySelector('.claim-code-btn')) {
                puzzleSolved = true;
                playSfx('correct');
                if (hintTimeoutId) clearTimeout(hintTimeoutId);
                statusDiv.innerHTML = '✅ Well done! The Library is Open 24/7 so you can use the facilities and resources whenever you need!';
                const claimBtn = document.createElement('button');
                claimBtn.className = 'claim-code-btn';
                claimBtn.setAttribute('data-no-sfx', 'true');
                claimBtn.textContent = '🔓 Claim Your Code →';
                claimBtn.style.cssText = 'display: block; margin: 15px auto 0; background: var(--button-primary); color: white; border: none; padding: 10px 20px; border-radius: 30px; cursor: pointer; font-size: 1rem;';
                claimBtn.onclick = () => onSolve(EXPECTED_ANSWER);
                container.appendChild(claimBtn);
                setTimeout(() => claimBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
                if (hintContainer) hintContainer.innerHTML = '';

                // ADD UNIFORM END FACT
                if (!container.querySelector('.puzzle-end-fact')) {
                    const factDiv = document.createElement('div');
                    factDiv.className = 'puzzle-end-fact';
                    factDiv.innerHTML = '💡 <strong>Did you know?</strong> The Library is Open 24/7 so you can use the facilities and resources whenever you need!';
                    container.appendChild(factDiv);
                }
            }
        }
    }

    function draw() {
        if (!ctx) return;
        ctx.clearRect(0, 0, W, H);
        if (bgReady) {
            ctx.drawImage(bgCanvas, 0, 0);
        } else if (imageLoaded) {
            ctx.fillStyle = '#4a5b6e';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#ffecb3';
            ctx.font = '14px monospace';
            ctx.fillText('Library image missing – place images/puzzle4/library.jpg', 50, 200);
        }

        for (let n of numbers) {
            ctx.font = 'bold 42px monospace';
            ctx.shadowBlur = 0;
            if (n.caught) {
                // Gold fill with blue outline for better visibility (matches found-rail)
                ctx.fillStyle = '#d4af37';
                ctx.shadowBlur = 20;
                ctx.shadowColor = '#d4af37'; // Keep the gold glow
                
                ctx.strokeStyle = '#00C1D3'; // Blue outline
                ctx.lineWidth = 3;
                
                // Draw the outline first, then fill the text
                ctx.strokeText(n.symbol, n.x - 20, n.y + 15);
                ctx.fillText(n.symbol, n.x - 20, n.y + 15);
                
                // Reset settings for the next number
                ctx.shadowBlur = 0;
                ctx.lineWidth = 1;
                continue;
            }
            let isGlowing = false;
            if (mouseInside && !n.caught && n.isTarget) {
                const dx = lensX - n.x, dy = lensY - n.y;
                if (Math.hypot(dx, dy) < TORCH_RADIUS) {
                    isGlowing = true;
                    glowTarget = n;
                }
            }
            if (isGlowing) {
                ctx.fillStyle = '#00C1D3';
                ctx.shadowBlur = 12;
                ctx.shadowColor = '#ffaa00';
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = 2;
                ctx.strokeText(n.symbol, n.x - 20, n.y + 15);
                ctx.fillText(n.symbol, n.x - 20, n.y + 15);
            } else {
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.shadowBlur = 0;
                ctx.fillText(n.symbol, n.x - 20, n.y + 15);
            }
        }
        if (mouseInside) {
            ctx.beginPath();
            ctx.arc(lensX, lensY, TORCH_RADIUS, 0, 2 * Math.PI);
            ctx.fillStyle = 'rgba(255,255,200,0.2)';
            ctx.fill();
            ctx.strokeStyle = '#ffecb3';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    function handleCatch(e) {
        if (puzzleSolved) return;
        if (!mouseInside) return;
        if (glowTarget && !glowTarget.caught && glowTarget.isTarget) {
            const symbol = glowTarget.symbol;
            if (!collected.includes(symbol)) {
                playSfx('select');
                collected.push(symbol);
                glowTarget.caught = true;
                if (navigator.vibrate) navigator.vibrate(10);
                const left = TARGETS.length - collected.length;
                statusDiv.innerHTML = left === 0 ? '✨ All opening-time numbers found! ✨' : `✅ Found one! (${left} left)`;
                glowTarget = null;
                draw();
                updateRailAndCheckCompletion();
            }
        } else {
            playSfx('search');
            wrongAttempts++;
            statusDiv.innerHTML = '❌ Nothing there. Keep searching...';
            if (wrongAttempts >= 2 && (!hintContainer || !hintContainer.innerHTML)) {
                showHintButton();
            }
            setTimeout(() => {
                if (collected.length < TARGETS.length && !puzzleSolved)
                    statusDiv.innerHTML = 'Move your torch over the image to reveal hidden numbers.';
            }, 1500);
        }
    }

    function getCanvasCoords(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width, scaleY = canvas.height / rect.height;
        let clientX, clientY;
        if (e.touches) { clientX = e.touches[0].clientX; clientY = e.touches[0].clientY; }
        else { clientX = e.clientX; clientY = e.clientY; }
        let canvasX = (clientX - rect.left) * scaleX;
        let canvasY = (clientY - rect.top) * scaleY;
        canvasX = Math.min(Math.max(0, canvasX), canvas.width);
        canvasY = Math.min(Math.max(0, canvasY), canvas.height);
        return { x: canvasX, y: canvasY };
    }

    function onMove(e) {
        e.preventDefault();
        const { x, y } = getCanvasCoords(e);
        mouseX = x; mouseY = y;
        // Offset lens so the finger/cursor (handle) doesn't cover the reveal circle
        lensX = Math.min(Math.max(TORCH_RADIUS, mouseX + LENS_OFFSET_X), W - TORCH_RADIUS);
        lensY = Math.min(Math.max(TORCH_RADIUS, mouseY + LENS_OFFSET_Y), H - TORCH_RADIUS);
        const rect = canvas.getBoundingClientRect();
        const clientX = (e.touches ? e.touches[0].clientX : e.clientX);
        const clientY = (e.touches ? e.touches[0].clientY : e.clientY);
        torchCursor.style.left = clientX + 'px';
        torchCursor.style.top = clientY + 'px';
        if (rafId === null) {
            rafId = requestAnimationFrame(() => { rafId = null; draw(); });
        }
    }

    function onEnter() { mouseInside = true; lensX = Math.min(Math.max(TORCH_RADIUS, mouseX + LENS_OFFSET_X), W - TORCH_RADIUS); lensY = Math.min(Math.max(TORCH_RADIUS, mouseY + LENS_OFFSET_Y), H - TORCH_RADIUS); torchCursor.style.display = 'block'; canvas.style.cursor = 'none'; draw(); }
    function onLeave() { mouseInside = false; lensX = -100; lensY = -100; torchCursor.style.display = 'none'; canvas.style.cursor = 'default'; glowTarget = null; draw(); }

    function resetGame() {
        if (hintTimeoutId) clearTimeout(hintTimeoutId);
        collected = [];
        puzzleSolved = false;
        numbers.forEach(n => n.caught = false);
        const rail = document.getElementById('found-numbers-rail');
        if (rail) {
            rail.innerHTML = '';
            rail.style.borderColor = 'rgba(255, 255, 255, 0.2)';
        }
        statusDiv.innerHTML = 'Find the hidden numbers on the library entrance.';
        glowTarget = null;
        draw();
        hintTimeoutId = setTimeout(showHintButton, hintTimerSeconds * 1000);
    }

    function showHintButton() {
        if (!document.body.contains(container)) return;
        if (hintContainer && !hintContainer.innerHTML && !puzzleSolved && collected.length < TARGETS.length) {
            hintContainer.innerHTML = `<button id="puzzle4HintBtn" style="background:#ffb347; color:#2c241a; border:none; padding:5px 12px; border-radius:30px; cursor:pointer;">💡 Show Hint</button>`;
            const hintBtn = hintContainer.querySelector('#puzzle4HintBtn');
            hintBtn.addEventListener('click', () => {
                statusDiv.innerHTML = `💡 Hint: ${hintText}`;
                hintBtn.disabled = true;
                hintBtn.style.opacity = '0.5';
            });
        }
    }

    canvas.addEventListener('mouseenter', onEnter);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('click', handleCatch);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onEnter(); onMove(e); handleCatch(e); });
    canvas.addEventListener('touchmove', onMove);
    canvas.addEventListener('touchend', onLeave);
    resetBtn.addEventListener('click', resetGame);

    updateRailAndCheckCompletion();
    hintTimeoutId = setTimeout(showHintButton, hintTimerSeconds * 1000);
}

// ------------------- Puzzle 2 (NEW): Check it, Return it, Laptop Locker it! (was old Puzzle 1) -------------------
function renderPuzzle2(container, onSolve) {
    const puzzleId = 1; // Kept ID 1
    const puzzleConfig = appConfig.puzzles.find(p => p.id === puzzleId);
    const hintText = puzzleConfig.hintText;
    const hintTimerSeconds = puzzleConfig.hintTimer;
    let hintTimeoutId = null;
    let solved = false;

    const TARGETS = [1, 5, 8];
    const ANSWER = "158";
    let selectedTargets = [];

    container.innerHTML = `
        <div style="text-align: center;">
            <h3>📇 Check it, Return it, Laptop Locker it!</h3>
            <p style="margin-bottom: 5px; font-weight: bold; color: var(--text-secondary);">🔍 Select 3 images that belong together.</p>
            <p style="margin-bottom: 15px; font-style: italic; color: var(--text-secondary);">“Don't feel Blue, just find what looks the same to you.”</p>
            <div id="puzzle1Grid" class="puzzle1-grid"></div>
            <div style="margin: 15px 0;">
                <button id="puzzle1CheckBtn" class="puzzle1-check-btn" data-no-sfx="true" style="background: var(--button-primary); color: white; border: none; padding: 8px 16px; border-radius: 30px; cursor: pointer;">Have we found the match?</button>
                <button id="puzzle1ResetBtn" class="puzzle1-reset">Reset Puzzle</button>
            </div>
            <div id="puzzle1Status" class="puzzle1-status" style="margin-top: 15px; font-style: italic; min-height: 30px;" role="status" aria-live="polite"></div>
            <div id="puzzle1HintContainer" style="margin-top: 10px;"></div>
        </div>
    `;

    const gridContainer = container.querySelector('#puzzle1Grid');
    const checkBtn = container.querySelector('#puzzle1CheckBtn');
    const resetBtn = container.querySelector('#puzzle1ResetBtn');
    const statusDiv = container.querySelector('#puzzle1Status');
    const hintContainer = container.querySelector('#puzzle1HintContainer');

    for (let i = 1; i <= 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'puzzle1-cell';
        cell.dataset.pos = i;
        const img = document.createElement('img');
        img.src = `images/puzzle1/${i}.jpg`;
        img.alt = `Grid cell ${i}`;
        img.loading = 'lazy';
        img.decoding = 'async';
        
        // Add a subtle number overlay
        const numberOverlay = document.createElement('div');
        numberOverlay.style.cssText = 'position: absolute; top: 2px; left: 4px; font-size: 0.6rem; color: rgba(0,0,0,0.2); font-weight: bold; pointer-events: none;';
        numberOverlay.textContent = i;
        cell.appendChild(img);
        cell.appendChild(numberOverlay);

        cell.setAttribute('role', 'button');
        cell.setAttribute('tabindex', '0');
        cell.setAttribute('aria-label', 'Grid cell ' + i);
        cell.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!solved) handleCellClick(i);
        });
        cell.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!solved) handleCellClick(i);
            }
        });
        gridContainer.appendChild(cell);
    }

    function updateUI() {
        const cells = container.querySelectorAll('.puzzle1-cell');
        cells.forEach(cell => {
            const pos = parseInt(cell.dataset.pos);
            cell.classList.remove('selected', 'correct', 'wrong-flash');
            if (selectedTargets.includes(pos)) {
                cell.classList.add('selected'); // Amber box
            }
        });
        checkBtn.disabled = selectedTargets.length !== 3;
    }

    function handleCellClick(pos) {
        if (solved) return;

        const index = selectedTargets.indexOf(pos);
        if (index > -1) {
            selectedTargets.splice(index, 1);
        } else if (selectedTargets.length < 3) {
            playSfx('select');
            selectedTargets.push(pos);
        }
        updateUI();
        statusDiv.innerHTML = `Selected ${selectedTargets.length} of 3 images.`;
    }

    function checkSelection() {
        if (solved || selectedTargets.length !== 3) return;

        const sortedSelected = [...selectedTargets].sort();
        const sortedTargets = [...TARGETS].sort();

        if (sortedSelected.join() === sortedTargets.join()) {
            solved = true;
            playSfx('correct');
            statusDiv.innerHTML = '✅ Correct! The grid numbers are <strong>1, 5, 8</strong> - the code is <strong>158</strong>.';
            if (hintTimeoutId) clearTimeout(hintTimeoutId);
            
            if (container.querySelector('.claim-code-btn')) return;
            
            const claimBtn = document.createElement('button');
            claimBtn.className = 'claim-code-btn';
            claimBtn.setAttribute('data-no-sfx', 'true');
            claimBtn.textContent = '🔓 Claim Your Code →';
            claimBtn.style.cssText = 'display: block; margin: 15px auto 0; background:#3c6e47; color:white; border:none; padding:10px 20px; border-radius:30px; cursor:pointer; font-size:1rem;';
            claimBtn.onclick = () => onSolve(ANSWER);
            container.appendChild(claimBtn);
            setTimeout(() => claimBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
            if (hintContainer) hintContainer.innerHTML = '';

            // ADD UNIFORM END FACT
            if (!container.querySelector('.puzzle-end-fact')) {
                const factDiv = document.createElement('div');
                factDiv.className = 'puzzle-end-fact';
                factDiv.innerHTML = '💡 <strong>Did you know?</strong> You can borrow and return books using the self-service machines, and borrow laptops from the laptop lockers.';
                container.appendChild(factDiv);
            }
        } else {
            const cells = container.querySelectorAll('.puzzle1-cell');
            cells.forEach(cell => {
                if (selectedTargets.includes(parseInt(cell.dataset.pos))) {
                    cell.classList.add('wrong-flash');
                }
            });
            playSfx('wrong');
            statusDiv.innerHTML = '❌ Not quite. Resetting...';
            setTimeout(() => {
                selectedTargets = [];
                updateUI();
                statusDiv.innerHTML = 'Try again. Select 3 images.';
                cells.forEach(cell => cell.classList.remove('wrong-flash'));
            }, 600);
        }
    }

    function resetPuzzle() {
        if (solved) return;
        selectedTargets = [];
        updateUI();
        statusDiv.innerHTML = 'Select 3 images that belong together.';
        const cells = container.querySelectorAll('.puzzle1-cell');
        cells.forEach(cell => cell.classList.remove('wrong-flash'));
        if (hintContainer) hintContainer.innerHTML = '';
        if (hintTimeoutId) clearTimeout(hintTimeoutId);
        hintTimeoutId = setTimeout(showHintButton, hintTimerSeconds * 1000);
    }

    function showHintButton() {
        if (!document.body.contains(container)) return;
        if (hintContainer && !hintContainer.innerHTML && !solved) {
            hintContainer.innerHTML = `<button id="puzzle1HintBtn" style="background:#ffb347; color:#2c241a; border:none; padding:5px 12px; border-radius:30px; cursor:pointer;">💡 Show Hint</button>`;
            const hintBtn = hintContainer.querySelector('#puzzle1HintBtn');
            hintBtn.addEventListener('click', () => {
                statusDiv.innerHTML = `💡 Hint: ${hintText}`;
                hintBtn.disabled = true;
                hintBtn.style.opacity = '0.5';
            });
        }
    }

    checkBtn.addEventListener('click', checkSelection);
    resetBtn.addEventListener('click', resetPuzzle);
    hintTimeoutId = setTimeout(showHintButton, hintTimerSeconds * 1000);
}

// ------------------- Puzzle 3 (NEW): Library Layers -------------------
function renderPuzzle3(container, onSolve) {
    const puzzleId = 2;
    const puzzleConfig = appConfig.puzzles.find(p => p.id === puzzleId);
    const hintText = puzzleConfig.hintText;
    const hintTimerSeconds = puzzleConfig.hintTimer;
    let hintTimeoutId = null;

    const EXPECTED_WORDS = ['first', 'fourth', 'second', 'third'];
    const ANSWER = "1423";
    const wordToFloor = { first: '1', fourth: '4', second: '2', third: '3' };

    const floorSlots = [
        { floor: 1, word: 'first', filled: false, value: '' },
        { floor: 2, word: 'second', filled: false, value: '' },
        { floor: 3, word: 'third', filled: false, value: '' },
        { floor: 4, word: 'fourth', filled: false, value: '' }
    ];
    let clickSequence = [];
    let puzzleSolved = false;
    let wrongAttempts = 0;

    const poemHTML = `
        <p>"A Library of Layers"</p>
        <p>The <span class="highlight" data-word="first">first</span> and <span class="highlight" data-word="fourth">fourth</span> floors are calm and still,<br>
        Quiet spaces shaped for focussed thought,<br>
        Where minds can settle, read, and write,<br>
        And silence helps ideas form.</p>
        <p>The <span class="highlight" data-word="second">second</span> and <span class="highlight" data-word="third">third</span> invite the crowd,<br>
        Where thinking happens out loud,<br>
        Through teamwork, talk, and common ground,<br>
        New ideas are easily found.</p>
    `;

    container.innerHTML = `
        <div class="puzzle2-container" style="text-align: center; max-width: 700px; margin: 0 auto;">
            <p style="margin-bottom: 5px; font-weight: bold; color: var(--text-secondary);">📖 The library has different types of study spaces.</p>
            <p style="margin-bottom: 20px; font-style: italic; color: var(--text-secondary);">"There's more to this poem than meets the eye, some of the words might be worth highlighting."</p>
            
            <div class="puzzle2-poem" style="background: #fff9e8; color: #2c241a; padding: 20px; border-radius: 16px; font-family: 'Georgia', serif; line-height: 1.8; box-shadow: 2px 2px 5px rgba(0,0,0,0.1); transform: rotate(-0.3deg);">
                ${poemHTML}
            </div>

            <!-- Library Cutaway Layout -->
            <div class="library-cutaway">
                <!-- Floor 4 (Silent) - Top -->
                <div class="floor-block" data-floor="4">
                    <div class="floor-indicator">4th Floor</div>
                    <div class="floor-slot" id="slot4">_</div>
                    <div class="floor-tag silent">🔇 Focussed Study</div>
                </div>
                <!-- Floor 3 (Collaborative) -->
                <div class="floor-block" data-floor="3">
                    <div class="floor-indicator">3rd Floor</div>
                    <div class="floor-slot" id="slot3">_</div>
                    <div class="floor-tag collab">🗣️ Collaborative</div>
                </div>
                <!-- Floor 2 (Collaborative) -->
                <div class="floor-block" data-floor="2">
                    <div class="floor-indicator">2nd Floor</div>
                    <div class="floor-slot" id="slot2">_</div>
                    <div class="floor-tag collab">🗣️ Collaborative</div>
                </div>
                <!-- Floor 1 (Silent) -->
                <div class="floor-block" data-floor="1">
                    <div class="floor-indicator">1st Floor</div>
                    <div class="floor-slot" id="slot1">_</div>
                    <div class="floor-tag silent">🔇 Focussed Study</div>
                </div>
                <!-- Static Ground Floor (Bottom) -->
                <div class="floor-block ground-floor">
                    <div class="floor-indicator" style="visibility: hidden;">-</div>
                    <div class="floor-slot ground-slot">🏛️ MMU Library</div>
                    <div class="floor-tag" style="background: transparent; border: none; width: auto; color: var(--text-secondary);">Entrance</div>
                </div>
            </div>

            <button id="puzzle2ResetBtn" style="background: #8b3a3a; color: white; border: none; padding: 8px 16px; border-radius: 30px; margin-top: 20px;">Reset Puzzle</button>
            <div id="puzzle2Status" style="margin-top: 15px; font-style: italic; min-height: 30px;" role="status" aria-live="polite"></div>
            <div id="puzzle2HintContainer" style="margin-top: 10px;"></div>
        </div>
    `;

    const resetBtn = document.getElementById('puzzle2ResetBtn');
    const statusDiv = document.getElementById('puzzle2Status');
    const hintContainer = document.getElementById('puzzle2HintContainer');
    const highlights = container.querySelectorAll('.highlight');

    highlights.forEach(span => {
        span.style.fontWeight = 'bold';
        // REMOVED UNDERLINE
        span.style.textTransform = 'capitalize';
        span.style.cursor = 'pointer';
        span.style.display = 'inline-block';
        span.style.padding = '0 4px';
        span.style.borderRadius = '12px';
        span.style.transition = '0.1s';
        span.setAttribute('role', 'button');
        span.setAttribute('tabindex', '0');
        span.setAttribute('aria-label', 'Select word ' + (span.getAttribute('data-word') || ''));
    });

    function fillSlot(word) {
        const floorNumber = wordToFloor[word];
        const slot = floorSlots.find(s => s.floor === parseInt(floorNumber));
        if (slot && !slot.filled) {
            slot.filled = true;
            slot.value = floorNumber;
            
            // Update DOM for the specific floor
            const numElement = document.getElementById('slot' + floorNumber);
            const floorElement = numElement.closest('.floor-block');
            
            if (numElement && floorElement) {
                numElement.textContent = floorNumber;
                numElement.classList.add('filled'); // Triggers CSS pop animation
                floorElement.classList.add('filled'); // Glows the whole block
            }
        }
    }

    function updateSequenceDisplay() {
        // Check completion based on word count (any order)
        if (clickSequence.length === 4 && !puzzleSolved) {
            puzzleSolved = true;
            playSfx('correct');
            if (hintTimeoutId) clearTimeout(hintTimeoutId);
            statusDiv.innerHTML = '✅ You\'ve found the Libraries various study zones, the final code is set.';
            
            if (container.querySelector('.claim-code-btn')) return;
            
            const claimBtn = document.createElement('button');
            claimBtn.className = 'claim-code-btn';
            claimBtn.setAttribute('data-no-sfx', 'true');
            claimBtn.textContent = '🔓 Claim Your Code →';
            claimBtn.style.cssText = 'display: block; margin: 15px auto 0; background:#3c6e47; color:white; border:none; padding:10px 20px; border-radius:30px; cursor:pointer; font-size:1rem;';
            claimBtn.onclick = () => onSolve(ANSWER);
            container.appendChild(claimBtn);
            setTimeout(() => claimBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
            if (hintContainer) hintContainer.innerHTML = '';

            // ADD UNIFORM END FACT
            if (!container.querySelector('.puzzle-end-fact')) {
                const factDiv = document.createElement('div');
                factDiv.className = 'puzzle-end-fact';
                factDiv.innerHTML = '💡 <strong>Did you know?</strong> The library offers a variety of study spaces to suit different needs. Explore them to find the one that works best for you.';
                container.appendChild(factDiv);
            }
        }
    }

    function resetPuzzle() {
        clickSequence = [];
        puzzleSolved = false;
        floorSlots.forEach(slot => { slot.filled = false; slot.value = ''; });
        
        // Reset DOM visuals
        for (let i = 1; i <= 4; i++) {
            const numEl = document.getElementById('slot' + i);
            const floorEl = numEl.closest('.floor-block');
            if (numEl && floorEl) {
                numEl.textContent = '_';
                numEl.classList.remove('filled');
                floorEl.classList.remove('filled');
            }
        }

        statusDiv.innerHTML = '';
        highlights.forEach(span => {
            span.style.opacity = '1';
            span.style.pointerEvents = 'auto';
            span.style.backgroundColor = '';
            span.style.boxShadow = '';
        });
        if (hintContainer) hintContainer.innerHTML = '';
        if (hintTimeoutId) clearTimeout(hintTimeoutId);
        hintTimeoutId = setTimeout(highlightWords, hintTimerSeconds * 1000);
    }

    function highlightWords() {
        if (!document.body.contains(container)) return;
        if (puzzleSolved) return;
        highlights.forEach(span => {
            span.style.boxShadow = '0 0 8px 2px gold';
            span.style.backgroundColor = '#fff3c9';
            span.style.transition = '0.2s';
        });
        statusDiv.innerHTML = '💡 The four highlighted words are the key – click them in any order.';
    }

    function handleWordClick(e) {
        if (puzzleSolved) return;
        const span = e.currentTarget;
        const word = span.getAttribute('data-word');
        if (clickSequence.includes(word)) {
            playSfx('wrong');
            statusDiv.innerHTML = `❌ Already used "${word}". Reset and try again.`;
            wrongAttempts++;
            return;
        }
        playSfx('select');
        clickSequence.push(word);
        fillSlot(word);
        updateSequenceDisplay();
        statusDiv.innerHTML = `✓ "${word}" floor unlocked.`;
        span.style.opacity = '0.5';
        span.style.cursor = 'default';
        span.style.backgroundColor = 'var(--accent-green)';
        span.style.boxShadow = 'none';
        span.style.pointerEvents = 'none';
    }

    highlights.forEach(span => {
        span.addEventListener('click', handleWordClick);
        span.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleWordClick(e);
            }
        });
    });

    resetBtn.addEventListener('click', resetPuzzle);
    hintTimeoutId = setTimeout(highlightWords, hintTimerSeconds * 1000);
}

// ------------------- Puzzle 4: Email Chain (was old Puzzle 3) -------------------
function renderPuzzle4(container, onSolve) {
    const puzzleId = 3;
    const puzzleConfig = appConfig.puzzles.find(p => p.id === puzzleId);
    const hintText = puzzleConfig.hintText;
    const hintTimerSeconds = puzzleConfig.hintTimer;
    let hintTimeoutIdLocal = null;
    let solved = false;
    let wrongAttempts = 0;

    const expectedYear = puzzleConfig.expectedAnswer; // "2022"

    const emailsHTML = `
        <div style="font-family: 'Segoe UI', 'Helvetica', sans-serif; max-width: 600px; margin: 0 auto;">
            <!-- Email 1: Alex to Professor -->
            <div style="border: 1px solid #ccc; border-radius: 8px; margin-bottom: 20px; background: #fff;">
                <div class="puzzle3-email-header" style="padding: 12px 16px; border-bottom: 1px solid #ccc; background: #e8e8e8; border-radius: 8px 8px 0 0; color: #111;">
                    <span style="font-weight: bold; color: #004c6e;">From:</span> Alex Wheeler &lt;alex.wheeler@mmu.ac.uk&gt;<br>
                    <span style="font-weight: bold; color: #004c6e;">To:</span> Professor Al Beback &lt;a.beback@mmu.ac.uk&gt;<br>
                    <span style="font-weight: bold; color: #004c6e;">Subject:</span> Recommended Resource for Student Study Skills
                </div>
                <div style="padding: 16px; color: #222; line-height: 1.5;">
                    <p>Dear Professor Beback,</p>
                    <p>I hope your research into botanical adaptations and human night vision is progressing well</p>
                    <p>I wanted to signpost a resource that could be particularly useful for your students: <strong><em>Biomedical Engineering: Materials, Technology, and Applications</em></strong> by Hossein Hosseinkhani. It's a well-regarded guide that covers a wide range of topics related to your teaching.</p>
                    <p>It's available through the MMU Library. You can access it the usual way by visiting the Library Website and looking on Library Search.</p>
                    <p>Kind regards,<br><strong>Alex Wheeler</strong><br>Academic Liaison Librarian | Manchester Metropolitan University Library</p>
                </div>
            </div>
            <!-- Email 2: Professor to Alex -->
            <div style="border: 1px solid #ccc; border-radius: 8px; margin-bottom: 20px; background: #fff;">
                <div class="puzzle3-email-header" style="padding: 12px 16px; border-bottom: 1px solid #ccc; background: #e8e8e8; border-radius: 8px 8px 0 0; color: #111;">
                    <span style="font-weight: bold; color: #004c6e;">From:</span> Professor Al Beback &lt;a.beback@mmu.ac.uk&gt;<br>
                    <span style="font-weight: bold; color: #004c6e;">To:</span> Alex Wheeler &lt;alex.wheeler@mmu.ac.uk&gt;<br>
                    <span style="font-weight: bold; color: #004c6e;">Subject:</span> RE: Recommended Resource for Student Study Skills
                </div>
                <div style="padding: 16px; color: #222; line-height: 1.5;">
                    <p>Dear Alex,</p>
                    <p>Thanks for the recommendation – <em>Biomedical Engineering : Materials, Technology, and Applications</em> is an excellent choice, even if it doesn't quite help them see in the dark</p>
                    <p>However, I noticed you didn't include the year of publication. I do like to keep things up to date, especially when it comes to student resources.</p>
                    <p>I'll encourage my students to use Library Search and track down the most recent edition.</p>
                    <p>All the best,<br><strong>Professor Al Beback</strong><br>Faculty of Science and Engineering | Manchester Metropolitan University</p>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = `
        <div class="puzzle3-email-wrap" style="max-height: 70vh; overflow-y: auto; padding: 10px;">
            <!-- Reordered to match Instruction -> Quote consistency -->
            <p style="margin-bottom: 5px; font-weight: bold; color: var(--text-secondary);">📅 The clue you seek is within the emails.</p>
            <p style="font-style: italic; color: var(--text-secondary); margin-bottom: 20px;">“...however, I noticed you didn't include the year of publication.”</p>
            ${emailsHTML}
            <div style="text-align: center; margin: 20px 0;">
                <p>🔍 <strong>Are your study skills up to date?</strong></p>
                <a id="puzzle3LibrarySearchLink" href="https://www.mmu.ac.uk/library/search-tools/library-search" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #3c6e47; color: white; padding: 10px 20px; border-radius: 30px; text-decoration: none; margin: 10px 0;">📚 Open Library Search</a>
            </div>
            <!-- FIXED ALIGNMENT WITH FLEXBOX -->
            <div id="puzzle3AnswerArea" style="margin-top: 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px;">
                    <input type="text" id="yearInput" maxlength="4" pattern="\\d{4}" placeholder="????" aria-label="Publication year" style="padding: 0 10px; font-size: 1rem; text-align: center; border-radius: 30px; border: 1px solid #ccc; height: 40px; width: 100px;">
                    <button id="submitYearBtn" data-no-sfx="true" style="background: #3c6e47; color: white; border: none; padding: 0 16px; border-radius: 30px; cursor: pointer; height: 40px;">Submit</button>
                </div>
                <p style="font-size: 0.9rem; color: var(--text-secondary); margin: 0;">Enter the date you have found</p>
                <div id="puzzle3Feedback" style="margin-top: 15px; font-style: italic; min-height: 30px;" role="status" aria-live="polite"></div>
            </div>
            <div id="puzzle3HintContainer" style="margin-top: 15px; text-align: center;"></div>
        </div>
    `;

    const submitBtn = container.querySelector('#submitYearBtn');
    const yearInput = container.querySelector('#yearInput');
    const feedback = container.querySelector('#puzzle3Feedback');
    const hintContainer = container.querySelector('#puzzle3HintContainer');

    const librarySearchLink = container.querySelector('#puzzle3LibrarySearchLink');
    if (librarySearchLink) librarySearchLink.addEventListener('click', () => playSfx('select'));

    function showHintButton() {
        if (!document.body.contains(container)) return;
        if (hintContainer && !hintContainer.innerHTML && !solved) {
            hintContainer.innerHTML = `<button id="puzzle3HintBtn" style="background:#ffb347; color:#2c241a; border:none; padding:5px 12px; border-radius:30px; cursor:pointer;">💡 Show Hint</button>`;
            const hintBtn = hintContainer.querySelector('#puzzle3HintBtn');
            hintBtn.addEventListener('click', () => {
                feedback.innerHTML = `💡 Hint: ${hintText}`;
                hintBtn.disabled = true;
                hintBtn.style.opacity = '0.5';
            });
        }
    }

    function cleanup() {
        if (hintTimeoutIdLocal) clearTimeout(hintTimeoutIdLocal);
    }

    submitBtn.addEventListener('click', () => {
        if (solved) return;
        const entered = yearInput.value.trim();
        if (entered === expectedYear) {
            solved = true;
            playSfx('correct');
            cleanup();
            feedback.innerHTML = '✅ Well done! Correct year.';
            
            if (container.querySelector('.claim-code-btn')) return;
            
            const claimBtn = document.createElement('button');
            claimBtn.className = 'claim-code-btn';
            claimBtn.setAttribute('data-no-sfx', 'true');
            claimBtn.textContent = '🔓 Claim Your Code →';
            claimBtn.style.cssText = 'display:block; margin:15px auto 0; background:#3c6e47; color:white; border:none; padding:10px 20px; border-radius:30px; cursor:pointer; font-size:1rem;';
            claimBtn.onclick = () => onSolve(expectedYear);
            const answerArea = container.querySelector('#puzzle3AnswerArea');
            answerArea.appendChild(claimBtn);
            setTimeout(() => claimBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);

            // ADD UNIFORM END FACT
            if (!container.querySelector('.puzzle-end-fact')) {
                const factDiv = document.createElement('div');
                factDiv.className = 'puzzle-end-fact';
                factDiv.innerHTML = '💡 <strong>Did you know?</strong> Library Search helps you find books, eBooks, journal articles, and much more.';
                container.appendChild(factDiv);
            }
        } else {
            playSfx('wrong');
            wrongAttempts++;
            feedback.innerHTML = `❌ Wrong year. Try searching again.`;
            if (wrongAttempts >= 2 && (!hintContainer || !hintContainer.innerHTML)) {
                showHintButton();
            }
        }
    });

    hintTimeoutIdLocal = setTimeout(showHintButton, hintTimerSeconds * 1000);

    const resetBtn = document.createElement('button');
    resetBtn.id = 'puzzle3ResetBtn';
    resetBtn.textContent = 'Reset Puzzle';
    resetBtn.style.cssText = 'background: #8b3a3a; color: white; border: none; padding: 8px 16px; border-radius: 30px; margin-top: 15px; cursor: pointer;';
    resetBtn.addEventListener('click', function() {
        if (solved) return;
        yearInput.value = '';
        feedback.innerHTML = '';
        wrongAttempts = 0;
        if (hintContainer) hintContainer.innerHTML = '';
        if (hintTimeoutIdLocal) clearTimeout(hintTimeoutIdLocal);
        hintTimeoutIdLocal = setTimeout(showHintButton, hintTimerSeconds * 1000);
        feedback.innerHTML = '⏳ Ready. Type the year.';
    });
    const answerArea = container.querySelector('#puzzle3AnswerArea');
    answerArea.appendChild(resetBtn);
}

// ------------------- Puzzle 5 (NEW): Reading List Roadmap (Talis) -------------------
function renderPuzzle5(container, onSolve) {
    const puzzleId = 5;
    const puzzleConfig = appConfig.puzzles.find(p => p.id === puzzleId);
    const hintText = puzzleConfig.hintText;
    const hintTimerSeconds = puzzleConfig.hintTimer;
    let hintTimeoutId = null;
    let solved = false;
    let wrongAttempts = 0;

    const expectedCode = puzzleConfig.expectedAnswer; // "6471"
    // UPDATE: Swapped to Mark's new Talis list
    const talisUrl = "https://rl.talis.com/3/mmu/lists/63f6fcb5-c4be-4f42-bd5b-d10020a83fc4.html?lang=en-GB&login=1";

    container.innerHTML = `
        <div style="text-align: center; max-width: 600px; margin: 0 auto;">
            <h3>📚 Reading List Roadmap</h3>
            <p style="margin-bottom: 5px; font-weight: bold; color: var(--text-secondary);">📖 The clue you seek is inside your reading list.</p>
            <p style="font-style: italic; margin-bottom: 20px; color: var(--text-secondary);">"Every good library journey starts with a roadmap."</p>
            
            <a id="puzzle5ReadingListLink" href="${talisUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #3c6e47; color: white; padding: 12px 24px; border-radius: 30px; text-decoration: none; margin: 10px 0; font-weight: bold;">📚 Open Your Reading List</a>
            
            <div id="puzzle5AnswerArea" style="margin-top: 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px;">
                    <input type="text" id="puzzle5Input" maxlength="4" pattern="\\d{4}" placeholder="????" aria-label="Four digit code" style="padding: 0 10px; font-size: 1rem; text-align: center; border-radius: 30px; border: 1px solid #ccc; height: 40px; width: 100px;">
                    <button id="puzzle5SubmitBtn" data-no-sfx="true" style="background: #3c6e47; color: white; border: none; padding: 0 16px; border-radius: 30px; cursor: pointer; height: 40px;">Submit</button>
                </div>
                <p style="font-size: 0.9rem; color: var(--text-secondary); margin: 0;">Enter the 4-digit number you found</p>
                <div id="puzzle5Feedback" style="margin-top: 15px; font-style: italic; min-height: 30px;" role="status" aria-live="polite"></div>
            </div>
            <div id="puzzle5HintContainer" style="margin-top: 15px; text-align: center;"></div>
        </div>
    `;

    const submitBtn = container.querySelector('#puzzle5SubmitBtn');
    const inputField = container.querySelector('#puzzle5Input');
    const feedback = container.querySelector('#puzzle5Feedback');
    const hintContainer = container.querySelector('#puzzle5HintContainer');

    const readingListLink = container.querySelector('#puzzle5ReadingListLink');
    if (readingListLink) readingListLink.addEventListener('click', () => playSfx('select'));

    function showHintButton() {
        if (!document.body.contains(container)) return;
        if (hintContainer && !hintContainer.innerHTML && !solved) {
            hintContainer.innerHTML = `<button id="puzzle5HintBtn" style="background:#ffb347; color:#2c241a; border:none; padding:5px 12px; border-radius:30px; cursor:pointer;">💡 Show Hint</button>`;
            const hintBtn = hintContainer.querySelector('#puzzle5HintBtn');
            hintBtn.addEventListener('click', () => {
                feedback.innerHTML = `💡 Hint: ${hintText}`;
                hintBtn.disabled = true;
                hintBtn.style.opacity = '0.5';
            });
        }
    }

    submitBtn.addEventListener('click', () => {
        if (solved) return;
        const entered = inputField.value.trim();
        if (entered === expectedCode) {
            solved = true;
            playSfx('correct');
            if (hintTimeoutId) clearTimeout(hintTimeoutId);
            feedback.innerHTML = '✅ Reading List unlocked! Code confirmed.';
            
            if (container.querySelector('.claim-code-btn')) return;
            
            const claimBtn = document.createElement('button');
            claimBtn.className = 'claim-code-btn';
            claimBtn.setAttribute('data-no-sfx', 'true');
            claimBtn.textContent = '🔓 Claim Your Code →';
            claimBtn.style.cssText = 'display:block; margin:15px auto 0; background:#3c6e47; color:white; border:none; padding:10px 20px; border-radius:30px; cursor:pointer; font-size:1rem;';
            claimBtn.onclick = () => onSolve(expectedCode);
            container.appendChild(claimBtn);
            setTimeout(() => claimBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
            if (hintContainer) hintContainer.innerHTML = '';

            // ADD UNIFORM END FACT
            if (!container.querySelector('.puzzle-end-fact')) {
                const factDiv = document.createElement('div');
                factDiv.className = 'puzzle-end-fact';
                factDiv.innerHTML = '💡 <strong>Did you know?</strong> Your reading list is more than just a list of books. Use it regularly to guide and support your learning.';
                container.appendChild(factDiv);
            }
        } else {
            playSfx('wrong');
            wrongAttempts++;
            feedback.innerHTML = `❌ Incorrect code. Keep searching the reading list.`;
            if (wrongAttempts >= 2 && (!hintContainer || !hintContainer.innerHTML)) {
                showHintButton();
            }
        }
    });

    // Allow Enter key to submit
    inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitBtn.click();
    });

    hintTimeoutId = setTimeout(showHintButton, hintTimerSeconds * 1000);
}