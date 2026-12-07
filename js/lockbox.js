// lockbox.js – Safe dial mechanism with progressive joke warnings

// The share link always points at the live site, not wherever the game happens
// to be running (e.g. localhost during testing).
const PRODUCTION_URL = 'https://git-lister.github.io/TheAbsentProfessor-TechFest/';

let lockboxUnlockedFlag = false;
let wrongAttemptCount = 0;

const WRONG_MESSAGES = [
    "Incorrect combination, try again.",
    "STILL incorrect combination.",
    "Nope, not this one either.",
    "Are you trying to push my buttons?!",
    "You've done it! I've run out of ways to tell you you're wrong. I hope you feel proud of yourself!"
];

function initLockbox() {
    const container = document.getElementById('lockboxContainer');
    if (!container) return;

    if (isLockboxUnlocked() || lockboxUnlockedFlag) {
        renderUnlockedState(container);
        return;
    }

    const answers = loadState().puzzleAnswers;
    const gridData = buildGridFromAnswers(answers);
    const targetCode = appConfig.targetCode; // "78227"
    renderLockboxUI(container, gridData, targetCode);
}

function buildGridFromAnswers(answers) {
    // IMPORTANT FIX: Answers are stored by (puzzleId - 1) in storage.js.
    // This array maps the visual display order to the correct storage indices.
    // Order: Open All Hours (ID4, idx 3), Check it (ID1, idx 0), Library Layers (ID2, idx 1), Email Chain (ID3, idx 2), Reading List (ID5, idx 4)
    const displayOrderIndices = [3, 0, 1, 2, 4];
    
    const maxCols = 4; // Longest answer is 4 digits
    const grid = [];

    for (let i = 0; i < displayOrderIndices.length; i++) {
        const answerIndex = displayOrderIndices[i];
        const answer = answers[answerIndex] || '';
        const digits = answer.split('');
        const row = [];
        for (let j = 0; j < maxCols; j++) {
            row.push(j < digits.length ? digits[j] : '');
        }
        grid.push(row);
    }
    return grid;
}

function renderLockboxUI(container, gridData, targetCode) {
    // Force the lockbox to have exactly 5 dials
    const NUM_DIALS = 5; 
    const targetDigits = targetCode.split('').slice(0, NUM_DIALS);
    let currentDigits = new Array(NUM_DIALS).fill('0');

    // Riddle instead of direct instruction
    const riddleHTML = `<p style="font-style: italic; margin: 5px 0 15px;">The Box is Locked, but here's the key – the puzzles are where your answers will be.</p>`;

    // Build HTML with padlock icons as column headers
    container.innerHTML = `
        <div class="lockbox-grid-section">
            <h4 style="margin-bottom: 10px;">Prof's Lockbox</h4>
            ${riddleHTML}
            <div class="lockbox-table-wrap"><table class="puzzle-grid" style="width:100%; margin-bottom: 20px;">
                    <thead>
                        <tr>
                            <th>Puzzle</th>
                            <th>🔒</th>
                            <th>🔒</th>
                            <th>🔒</th>
                            <th>🔒</th>
                        </tr>
                    </thead>
                <tbody>
                    ${gridData.map((row, rowIdx) => `
                        <tr>
                            <td style="border:1px solid #b5926a; padding:8px;">${['Open All Hours', 'Check it, Return it, Laptop Locker it!', 'Library Layers', 'Email Chain', 'Reading List Roadmap'][rowIdx]}</td>
                            ${row.map((cell, colIdx) => {
                                // Render 'X' only for Open All Hours and Check it... in the 4th column (colIdx 3)
                                if ((rowIdx === 0 || rowIdx === 1) && colIdx === 3 && cell === '') {
                                    return `<td class="grid-cell" data-row="${rowIdx}" data-col="${colIdx}" style="border:1px solid #b5926a; padding:8px; text-align:center;">X</td>`;
                                }
                                return `<td class="grid-cell" data-row="${rowIdx}" data-col="${colIdx}" style="border:1px solid #b5926a; padding:8px; text-align:center;">${cell || '▯'}</td>`;
                            }).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table></div>
            <p class="column-hint" style="font-size:0.9rem; text-align:center;">Which column holds the key? Look for the pattern…</p>
        </div>
        <div class="safe-dials">
            <h4>🔐 Enter the combination</h4>
            <div class="dials-container" style="display: flex; justify-content: center; gap: 6px; margin: 15px 0;">
                ${targetDigits.map((_, idx) => `
                    <div class="dial" data-idx="${idx}" style="text-align: center;">
                        <button class="dial-up" data-idx="${idx}" data-no-sfx="true" aria-label="Increase digit ${idx + 1}" style="background:#3a3228; color:#ffecb3; border:none; border-radius: 30px; padding: 5px 12px; cursor:pointer;">▲</button>
                        <div class="dial-value" style="font-size: 2rem; font-weight: bold; margin: 5px 0; background:#0f0e0b; padding: 0 15px; border-radius: 20px;">0</div>
                        <button class="dial-down" data-idx="${idx}" data-no-sfx="true" aria-label="Decrease digit ${idx + 1}" style="background:#3a3228; color:#ffecb3; border:none; border-radius: 30px; padding: 5px 12px; cursor:pointer;">▼</button>
                    </div>
                `).join('')}
            </div>
            <button id="checkCombinationBtn" data-no-sfx="true" style="background: #3c6e47; color: white; border: none; padding: 10px 25px; border-radius: 30px; font-size: 1.2rem; cursor: pointer;">🔓 Check Combination</button>
            <div id="lockboxMessage" class="message" style="margin-top: 15px;" role="status" aria-live="polite">Set the dials to the safe code and click Check.</div>
        </div>
    `;

    // After rendering, highlight column 3 if all puzzles solved
    if (allAnswersCollected()) {
        const cells = container.querySelectorAll('.grid-cell');
        cells.forEach(cell => {
            const col = parseInt(cell.getAttribute('data-col'));
            if (col === 2) { // column index 2 = third column
                cell.classList.add('col3-highlight');
            }
        });
        // Also highlight the column hint
        const hintPara = container.querySelector('.column-hint');
        if (hintPara) hintPara.innerHTML = '✨ The third column glows – that is your key! ✨';
    }

    // Update dial UI
    function updateDialUI() {
        for (let i = 0; i < targetDigits.length; i++) {
            const valueDiv = container.querySelector(`.dial[data-idx="${i}"] .dial-value`);
            if (valueDiv) valueDiv.textContent = currentDigits[i];
        }
    }

    // Attach dial increment/decrement
    for (let i = 0; i < targetDigits.length; i++) {
        const upBtn = container.querySelector(`.dial-up[data-idx="${i}"]`);
        const downBtn = container.querySelector(`.dial-down[data-idx="${i}"]`);
        if (upBtn) {
            upBtn.addEventListener('click', () => {
                playSfx('dial');
                let val = parseInt(currentDigits[i], 10);
                val = (val + 1) % 10;
                currentDigits[i] = val.toString();
                updateDialUI();
            });
        }
        if (downBtn) {
            downBtn.addEventListener('click', () => {
                playSfx('dial');
                let val = parseInt(currentDigits[i], 10);
                val = (val - 1 + 10) % 10;
                currentDigits[i] = val.toString();
                updateDialUI();
            });
        }
    }

    const checkBtn = container.querySelector('#checkCombinationBtn');
    const msgDiv = container.querySelector('#lockboxMessage');

    checkBtn.addEventListener('click', () => {
        playSfx('check');
        if (lockboxUnlockedFlag) return;

        const enteredCode = currentDigits.join('');
        if (enteredCode === targetCode) {
            lockboxUnlockedFlag = true;
            playSfx('unlock');
            playSfx('celebrate');
            setLockboxUnlocked(true);
            renderUnlockedState(container);
        } else {
            playSfx('wrong');
            const message = WRONG_MESSAGES[wrongAttemptCount % WRONG_MESSAGES.length];
            msgDiv.innerHTML = `❌ ${message}`;
            msgDiv.style.background = '#8b3a3a';
            setTimeout(() => {
                if (!lockboxUnlockedFlag) {
                    msgDiv.style.background = '#000000aa';
                    msgDiv.innerHTML = `Set the dials to the safe code and click Check.`;
                }
            }, 2000);
            wrongAttemptCount++;
        }
    });
}

function renderUnlockedState(container) {
    // Original confetti (keep as is, it works)
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const confettiFn = (!prefersReducedMotion && typeof confetti === 'function') ? confetti : (!prefersReducedMotion && typeof canvasConfetti === 'function' ? canvasConfetti : null);
if (confettiFn) {
    confettiFn({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    confettiFn({ particleCount: 100, spread: 100, origin: { y: 0.6, x: 0.2 }, startVelocity: 15 });
    confettiFn({ particleCount: 100, spread: 100, origin: { y: 0.6, x: 0.8 }, startVelocity: 15 });
    
    setTimeout(() => {
        confettiFn({ particleCount: 200, spread: 80, origin: { y: 0.5 }, colors: ['#d4af37', '#6aab6a'] });
    }, 300);
}

    const elapsed = getElapsedTime();
    const timeString = elapsed ? `${elapsed.minutes}m ${elapsed.seconds}s` : '0m 0s';

    container.innerHTML = `
        <div class="unlocked-celebration" style="text-align: center; animation: fadeInScale 0.5s ease;">
            <div style="font-size: 4rem; margin-bottom: 10px;">🎓📜🎉</div>
            <div class="message success" style="font-size: 1.4rem; padding: 20px;">
                🔓 Safe Unlocked 🔓
            </div>
            <div class="badge-wrap">
                <div class="badge-clip"></div>
                <div class="detective-badge">
                    <img src="images/mmu-logo.png" alt="MMU Logo" class="badge-logo">
                    <div class="badge-inner">
                        <div class="badge-header">
                            <span class="badge-icon">🕵️</span>
                            <h3>Detective ${getTeamName() || 'Anonymous'}</h3>
                        </div>
                        <div class="badge-subtitle">Licensed to Library</div>
                        <div class="badge-body">
                            <p>Case closed in</p>
                            <p class="badge-time">${timeString}</p>
                        </div>
                    </div>
                </div>
            </div>
            <button id="shareResultsBtn" class="share-btn">📤 Share Results</button>
            <div class="completion-next">
                <h3>Next Steps</h3>
                <p style="margin: 0 0 4px;">Now you know how to successfully investigate your Library resources, you're virtually ready...</p>
                <p class="know-more"><strong>Would You Like to Know More?</strong></p>
                <ul class="next-links">
                    <li>
                        <a class="next-link" href="https://virtualexperience.mmu.ac.uk/explore/study-spaces-2" target="_blank" rel="noopener noreferrer">
                            Virtual Library Tour
                            <span>Explore the library before you visit.</span>
                        </a>
                    </li>
                    <li>
                        <a class="next-link" href="https://www.mmu.ac.uk/library/search-tools/library-search" target="_blank" rel="noopener noreferrer">
                            MMU Library Search
                            <span>Find books, eBooks and journal articles.</span>
                        </a>
                    </li>
                    <li>
                        <a class="next-link" href="https://rl.talis.com/3/mmu/lists/63f6fcb5-c4be-4f42-bd5b-d10020a83fc4.html?lang=en-GB&login=1" target="_blank" rel="noopener noreferrer">
                            Your Reading Lists
                            <span>Every unit has a reading list waiting for you.</span>
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    `;
    container.classList.add('unlocked');

    // Lives on <body> so it can overlay everything; guarded so a re-render
    // cannot stack duplicate ids.
    if (!document.getElementById('shareToast')) {
        document.body.insertAdjacentHTML('beforeend',
            '<div id="shareToast" class="share-toast">📋 Case details copied to clipboard!</div>');
    }

    // Custom share modal, also on <body>. Created once and reused, so its
    // handlers persist across re-renders and always read the live field values.
    if (!document.getElementById('shareModalOverlay')) {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="shareModalOverlay" class="share-modal-overlay" role="dialog" aria-modal="true">
                <div class="share-modal-content">
                    <button class="share-modal-close" aria-label="Close share modal">&times;</button>
                    <h3>Share Your Success</h3>
                    <p>Send this to a classmate or colleague:</p>
                    <textarea id="shareTextArea" readonly></textarea>
                    <div class="share-actions">
                        <button id="copyShareBtn" class="share-action-btn copy-btn">📋 Copy Link</button>
                        <a id="whatsappShareBtn" class="share-action-btn whatsapp-btn" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
                    </div>
                </div>
            </div>
        `);

        const overlay = document.getElementById('shareModalOverlay');
        const closeShareModal = () => {
            overlay.classList.remove('show');
            // Return focus to the trigger for keyboard and screen-reader users.
            const trigger = document.getElementById('shareResultsBtn');
            if (trigger) trigger.focus();
        };

        overlay.querySelector('.share-modal-close').addEventListener('click', closeShareModal);
        // Only a click on the backdrop itself closes it, not one inside the panel.
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeShareModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.classList.contains('show')) closeShareModal();
        });

        document.getElementById('copyShareBtn').addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(document.getElementById('shareTextArea').value);
                showShareToast();
            } catch (e) {
                /* Clipboard blocked – fail silently. */
            }
        });
    }

    // Share results: fill the themed modal instead of the OS share sheet.
    const shareBtn = container.querySelector('#shareResultsBtn');
    if (shareBtn) {
        shareBtn.addEventListener('click', () => {
            const shareText = `Case closed in ${timeString}! I just solved The Case of the Absent Professor. Can you beat my record? ${PRODUCTION_URL}`;
            const overlay = document.getElementById('shareModalOverlay');
            if (!overlay) return;

            document.getElementById('shareTextArea').value = shareText;
            document.getElementById('whatsappShareBtn').href =
                `https://wa.me/?text=${encodeURIComponent(shareText)}`;
            overlay.classList.add('show');
            document.querySelector('.share-modal-close').focus();
        });
    }
}

let shareToastTimer = null;

// Slides the clipboard toast up; shared with the modal's Copy button.
function showShareToast() {
    const toast = document.getElementById('shareToast');
    if (!toast) return;

    toast.classList.add('show');
    clearTimeout(shareToastTimer);
    shareToastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}
