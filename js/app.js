document.addEventListener('DOMContentLoaded', async () => {
    await loadConfig();

    // --- TYPEWRITER ENGINE (Restores the intro) ---
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let typewriterTarget = null;
    let resizeTimer = null;

    function finishTyping(element) {
        if (!element || element.dataset.isTypingComplete === 'true') return false;
        if (element.dataset.typewriterInterval) {
            clearInterval(Number(element.dataset.typewriterInterval));
            element.dataset.typewriterInterval = null;
        }
        element.innerHTML = element._typeFullHtml || element.dataset.originalHtml || '';
        element.dataset.isTypingComplete = 'true';
        const cb = element._typeOnComplete;
        element._typeOnComplete = null;
        if (typewriterTarget === element) typewriterTarget = null;
        if (cb) cb();
        return true;
    }

    function typeHTML(element, htmlString, speed = 18, onComplete = null) {
        element._typeFullHtml = htmlString;
        element._typeOnComplete = onComplete || null;
        typewriterTarget = element;

        if (prefersReducedMotion) {
            element.innerHTML = htmlString;
            element.dataset.isTypingComplete = 'true';
            element.dataset.typewriterInterval = null;
            if (typewriterTarget === element) typewriterTarget = null;
            const cb = element._typeOnComplete;
            element._typeOnComplete = null;
            if (cb) cb();
            return;
        }

        const tokens = htmlString.match(/(<[^>]+>)|([^<]+)/g);
        let currentTokenIndex = 0;
        let charIndex = 0;
        let typedText = '';
        let intervalId = null;

        function processNext() {
            if (currentTokenIndex >= tokens.length) {
                clearInterval(intervalId);
                element.dataset.typewriterInterval = null;
                element.dataset.isTypingComplete = 'true';
                if (typewriterTarget === element) typewriterTarget = null;
                const cb = element._typeOnComplete;
                element._typeOnComplete = null;
                if (cb) cb();
                return;
            }

            let token = tokens[currentTokenIndex];
            if (token.startsWith('<')) {
                typedText += token;
                element.innerHTML = typedText;
                currentTokenIndex++;
                processNext();
                return;
            }

            if (charIndex < token.length) {
                typedText += token[charIndex];
                element.innerHTML = typedText;
                charIndex++;
            } else {
                charIndex = 0;
                currentTokenIndex++;
                processNext();
            }
        }

        intervalId = setInterval(processNext, speed);
        element.dataset.typewriterInterval = intervalId;
        element.dataset.isTypingComplete = 'false';
    }

    function reserveMissionHeight() {
        const storyModal = document.getElementById('storyModal');
        if (!storyModal || storyModal.style.display === 'none') return;

        const slides = document.querySelectorAll('#storySlidesContainer .story-slide');
        const lastSlide = slides[slides.length - 1];
        if (!lastSlide || !lastSlide.dataset.originalHtml) return;
        // Measure only while the last slide is in flow, so the scrollbar width matches.
        if (!lastSlide.classList.contains('active-slide')) return;

        const savedHtml = lastSlide.innerHTML;
        lastSlide.style.removeProperty('--mission-card-h');
        lastSlide.innerHTML = lastSlide.dataset.originalHtml;

        const card = lastSlide.querySelector('.mission-card');
        const height = card ? Math.ceil(card.getBoundingClientRect().height) : 0;

        lastSlide.innerHTML = savedHtml;
        if (height > 0) lastSlide.style.setProperty('--mission-card-h', height + 'px');
    }

    function reserveSlideHeight(slide) {
        const container = document.getElementById('storySlidesContainer');
        if (!slide || !container || !slide.dataset.originalHtml) return;

        const savedHtml = slide.innerHTML;
        const savedDisplay = slide.style.display;
        slide.innerHTML = slide.dataset.originalHtml;
        slide.style.display = 'block';
        const height = Math.ceil(slide.getBoundingClientRect().height);
        slide.innerHTML = savedHtml;
        slide.style.display = savedDisplay;

        if (height > 0) container.style.minHeight = height + 'px';
    }

    function refreshStoryHeights() {
        const active = document.querySelector('#storySlidesContainer .story-slide.active-slide');
        if (!active) return;
        reserveSlideHeight(active);
        reserveMissionHeight();
    }
    // --- END TYPEWRITER ENGINE ---

    // --- MODAL SCROLL LOCK ---
    // Toggles the body class that stops the page scrolling behind an overlay.
    function setModalState(isOpen) {
        document.body.classList.toggle('modal-open', isOpen);
    }

    // Team entry screen elements
    const teamEntryScreen = document.getElementById('teamEntryScreen');
    const mainGameUI = document.getElementById('mainGameUI');
    const initialTeamInput = document.getElementById('initialTeamName');
    const startBtn = document.getElementById('startGameBtn');
    const displayTeamSpan = document.getElementById('displayTeamName');
    const resetBtn = document.getElementById('resetGameBtn');

    // Resume a previously saved game (no entry screen, no story)
    const existingTeam = getTeamName();
    if (existingTeam) {
        teamEntryScreen.style.display = 'none';
        mainGameUI.style.display = 'block';
        displayTeamSpan.textContent = existingTeam;
        if (!isLockboxUnlocked()) {
            setStartTime();
        }
        initGame();
    }

    // Start Quest Button - Opens the story introduction (name is collected at the end)
    startBtn.addEventListener('click', () => {
        // The ambience starts on this first interaction, not after the name step.
        if (typeof startAmbient === 'function') startAmbient();
        teamEntryScreen.style.display = 'none';

        // Story modal setup
        const storyModal = document.getElementById('storyModal');
        const slidesContainer = document.getElementById('storySlidesContainer');
        const slides = slidesContainer.querySelectorAll('.story-slide');
        const continueBtn = document.getElementById('storyContinueBtn');
        const beginBtn = document.getElementById('beginGameBtn');
        const namePromptReset = document.getElementById('nameEntryPrompt');
        const nameFieldsReset = document.getElementById('nameEntryFields');
        const nameBlockReset = document.getElementById('nameEntryBlock');

        // Remember the full content before it is blanked for the typewriter.
        slides.forEach((slide) => {
            if (!slide.dataset.originalHtml) slide.dataset.originalHtml = slide.innerHTML;
        });
        if (namePromptReset && !namePromptReset.dataset.originalHtml) {
            namePromptReset.dataset.originalHtml = namePromptReset.innerHTML;
        }

        storyModal.style.display = 'flex';
        setModalState(true);

        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(refreshStoryHeights, 150);
        });

        // Reset to Slide 1
        slides.forEach((slide) => {
            slide.innerHTML = '';
            slide.classList.remove('active-slide');
            slide.dataset.typewriterInterval = null;
            slide.dataset.isTypingComplete = 'false';
            slide._typeOnComplete = null;
        });

        slides[0].classList.add('active-slide');
        reserveSlideHeight(slides[0]);
        typeHTML(slides[0], slides[0].dataset.originalHtml, 18);

        continueBtn.style.display = 'inline-block';
        beginBtn.style.display = 'none';
        if (nameBlockReset) nameBlockReset.style.display = 'none';
        if (nameFieldsReset) nameFieldsReset.style.display = 'none';
    });

    // Add listener for the begin button (collects the player's name)
    const beginBtn = document.getElementById('beginGameBtn');
    if (beginBtn) beginBtn.setAttribute('data-no-sfx', 'true');
    beginBtn.addEventListener('click', () => {
        playSfx('start');
        const nameInput = document.getElementById('initialTeamName');
        const nameError = document.getElementById('nameError');
        const teamName = nameInput.value.trim();

        if (teamName === '') {
            if (nameError) nameError.style.display = 'block';
            nameInput.focus();
            return;
        }
        if (nameError) nameError.style.display = 'none';

        setTeamName(teamName);
        displayTeamSpan.textContent = teamName;

        const storyModal = document.getElementById('storyModal');
        storyModal.style.display = 'none';
        setModalState(false);
        mainGameUI.style.display = 'block';
        initGame();
        setStartTime();
    });

    // Final slide: mission types, then the prompt, then the name fields.
    function startFinalSlide(slide) {
        const nameBlock = document.getElementById('nameEntryBlock');
        const fields = document.getElementById('nameEntryFields');
        const instruction = document.getElementById('nameEntryPrompt');
        const continueBtnEl = document.getElementById('storyContinueBtn');
        const beginBtnEl = document.getElementById('beginGameBtn');

        // Reserve the final name layout (transparent, not removed) so the box width
        // stays constant while the mission and prompt type in. The primary button
        // stays hidden until the prompt finishes, so the button row never changes size.
        if (nameBlock) { nameBlock.style.display = 'block'; nameBlock.style.opacity = '0'; nameBlock.style.pointerEvents = 'none'; }
        if (fields) { fields.style.display = 'block'; fields.style.opacity = '0'; fields.style.pointerEvents = 'none'; }
        if (continueBtnEl) continueBtnEl.style.display = 'inline-block';

        // Measure the mission card at its final width before typing.
        reserveMissionHeight();

        typeHTML(slide, slide.dataset.originalHtml, 18, () => {
            if (instruction) instruction.innerHTML = '';
            if (nameBlock) { nameBlock.style.opacity = '1'; nameBlock.style.pointerEvents = ''; }
            if (fields) { fields.style.opacity = '0'; fields.style.pointerEvents = 'none'; }

            const promptHtml = instruction && (instruction.dataset.originalHtml || instruction.innerHTML);
            const revealFields = () => {
                if (fields) { fields.style.opacity = '1'; fields.style.pointerEvents = ''; }
                if (continueBtnEl) continueBtnEl.style.display = 'none';
                if (beginBtnEl) {
                    beginBtnEl.style.display = 'inline-block';
                    beginBtnEl.style.opacity = '1';
                    beginBtnEl.style.pointerEvents = '';
                }
            };

            if (instruction && promptHtml) {
                typeHTML(instruction, promptHtml, 18, revealFields);
            } else {
                revealFields();
            }
        });
    }

    // "Continue" Button Logic
    document.getElementById('storyContinueBtn').addEventListener('click', function() {
        // If anything is currently typing (mission or prompt), finish it first.
        if (typewriterTarget && typewriterTarget.dataset.isTypingComplete !== 'true') {
            finishTyping(typewriterTarget);
            return;
        }

        const slidesContainer = document.getElementById('storySlidesContainer');
        const slides = slidesContainer.querySelectorAll('.story-slide');
        const currentActive = slidesContainer.querySelector('.story-slide.active-slide');

        if (!slides || slides.length === 0 || !currentActive) return;

        const currentIndex = Array.from(slides).indexOf(currentActive);

        // Advance to next slide
        if (currentIndex < slides.length - 1) {
            currentActive.classList.remove('active-slide');
            const nextSlide = slides[currentIndex + 1];
            nextSlide.classList.add('active-slide');
            reserveSlideHeight(nextSlide);
            if (currentIndex + 1 === slides.length - 1) {
                startFinalSlide(nextSlide);
            } else {
                typeHTML(nextSlide, nextSlide.dataset.originalHtml, 18);
            }
        }
    });

    // Reset button logic
    resetBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to reset all progress? Your progress will be lost.")) {
            resetGame();
            location.reload();
        }
    });

    function initGame() {
        const grid = document.getElementById('puzzlesGrid');
        if (grid && appConfig) {
            grid.innerHTML = '';
            appConfig.puzzles.forEach(puzzle => {
                const card = document.createElement('div');
                card.className = 'puzzle-card';
                card.dataset.id = puzzle.id;
                const answer = getPuzzleAnswer(puzzle.id);
                const displayAnswer = answer ? (answer.length > 6 ? answer.substring(0,6)+'…' : answer) : '?';
                card.innerHTML = `
                    <h3>${puzzle.title}</h3>
                    <div class="digit">${answer ? displayAnswer : '?'}</div>
                    <div class="status">${answer ? 'Solved' : 'Click to solve'}</div>
                `;
                card.addEventListener('click', () => openPuzzle(puzzle.id));
                grid.appendChild(card);
            });
        }
        initLockbox();
    }

    window.openPuzzle = openPuzzle;

    function openPuzzle(puzzleId) {
        const puzzle = appConfig.puzzles.find(p => p.id === puzzleId);
        if (!puzzle) return;

        if (getPuzzleAnswer(puzzleId)) {
            const modalContent = document.getElementById('modalContent');
            if (modalContent) {
                modalContent.innerHTML = '<button class="close-modal" aria-label="Close puzzle">&times;</button><div id="puzzleDynamicContent"><p role="status" style="text-align:center; padding:20px;">You have already solved this puzzle.</p></div>';
                const closeSpan = modalContent.querySelector('.close-modal');
                if (closeSpan) closeSpan.onclick = () => { document.getElementById('modalOverlay').style.display = 'none'; setModalState(false); };
                document.getElementById('modalOverlay').style.display = 'flex';
                setModalState(true);
            }
            return;
        }

        const modalOverlay = document.getElementById('modalOverlay');
        const modalContent = document.getElementById('modalContent');
        if (!modalOverlay || !modalContent) return;

        modalContent.innerHTML = '<button class="close-modal" aria-label="Close puzzle">&times;</button><div id="puzzleDynamicContent"></div>';
        const dynamicDiv = modalContent.querySelector('#puzzleDynamicContent');
        const closeSpan = modalContent.querySelector('.close-modal');
        const lastFocus = document.activeElement;
        closeSpan.onclick = () => { modalOverlay.style.display = 'none'; setModalState(false); if (lastFocus && lastFocus.focus) lastFocus.focus(); };
        modalOverlay.style.display = 'flex';
        setModalState(true);
        if (closeSpan && closeSpan.focus) closeSpan.focus();

        const onSolve = (answerString) => {
            playSfx('solved');
            updatePuzzleAnswer(puzzleId, answerString);
            const card = document.querySelector(`.puzzle-card[data-id='${puzzleId}']`);
            if (card) {
                card.classList.add('solved');
                const displayAnswer = answerString.length > 6 ? answerString.substring(0,6)+'…' : answerString;
                card.querySelector('.digit').textContent = displayAnswer;
                card.querySelector('.status').textContent = 'Solved';
                // Narrative text
                const narrativeTexts = {
                    4: "✅ The Library is open 24/7! Now you've accessed the building, let's access the information...",
                    1: "✅ The matching images are found! You've uncovered the lockers. Next stop: the floors...",
                    2: "✅ The study zones are mapped! Quiet and social spaces found. What's next?",
                    3: "✅ The year is uncovered! Professor's email leads to her reading list...",
                    5: "✅ The reading list is unlocked! Time to crack the safe."
                };
                const spriteMap = { 4: '🌙', 1: '🔐', 2: '📖', 3: '✉️', 5: '📚' };
                let narrativeDiv = card.querySelector('.completion-narrative');
                if (!narrativeDiv) {
                    narrativeDiv = document.createElement('div');
                    narrativeDiv.className = 'completion-narrative';
                    card.appendChild(narrativeDiv);
                }
                narrativeDiv.innerHTML = `<span class="sprite-icon">${spriteMap[puzzleId] || '✨'}</span> ${narrativeTexts[puzzleId] || "Puzzle complete. Move on to the next!"}`;
            }
            modalOverlay.style.display = 'none';
            setModalState(false);
            initLockbox();
        };

        switch (puzzleId) {
            case 4: renderPuzzle1(dynamicDiv, onSolve); break;
            case 1: renderPuzzle2(dynamicDiv, onSolve); break;
            case 2: renderPuzzle3(dynamicDiv, onSolve); break;
            case 3: renderPuzzle4(dynamicDiv, onSolve); break;
            case 5: renderPuzzle5(dynamicDiv, onSolve); break;
            default: dynamicDiv.innerHTML = '<p>Puzzle not found.</p>';
        }
    }

    // High contrast mode
    if (localStorage.getItem('highContrast') === 'true') {
        document.body.classList.add('high-contrast');
    }
    const globalA11yBtn = document.getElementById('globalAccessibilityToggle');
    if (globalA11yBtn) {
        globalA11yBtn.addEventListener('click', () => {
            const isNowHighContrast = !document.body.classList.contains('high-contrast');
            if (isNowHighContrast) {
                document.body.classList.add('high-contrast');
                localStorage.setItem('highContrast', 'true');
            } else {
                document.body.classList.remove('high-contrast');
                localStorage.setItem('highContrast', 'false');
            }
        });
    }

    // Help button toggle
    const helpBtn = document.getElementById('globalHelpToggle');
    const helpModal = document.getElementById('helpModal');
    const closeHelpBtn = document.getElementById('closeHelpBtn');
    if (helpBtn && helpModal && closeHelpBtn) {
        helpBtn.addEventListener('click', () => {
            helpModal.style.display = 'flex';
            setModalState(true);
            if (closeHelpBtn.focus) closeHelpBtn.focus();
        });
        closeHelpBtn.addEventListener('click', () => {
            helpModal.style.display = 'none';
            if (document.getElementById('modalOverlay').style.display === 'none' &&
                document.getElementById('storyModal').style.display === 'none') setModalState(false);
        });
        helpModal.addEventListener('click', (e) => {
            if (e.target === helpModal) {
                helpModal.style.display = 'none';
                if (document.getElementById('modalOverlay').style.display === 'none' &&
                    document.getElementById('storyModal').style.display === 'none') setModalState(false);
            }
        });
    }

    // Escape-to-close for modals
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const modalOverlay = document.getElementById('modalOverlay');
        const storyModal = document.getElementById('storyModal');
        const helpModalEl = document.getElementById('helpModal');
        if (modalOverlay && modalOverlay.style.display !== 'none') {
            modalOverlay.style.display = 'none';
            if (document.getElementById('helpModal').style.display === 'none') {
                setModalState(false);
            }
        } else if (storyModal && storyModal.style.display !== 'none') {
            // story is a cutscene; do nothing on escape (avoid skipping)
        } else if (helpModalEl && helpModalEl.style.display !== 'none') {
            helpModalEl.style.display = 'none';
            setModalState(false);
        }
    });
});
