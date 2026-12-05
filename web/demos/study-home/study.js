import { checkTaskAnswer, configureTaskFile, configureTaskInput } from "./task-ui.js";
import { createExams } from "./exams.js";
import { topic11 } from "./topic-11.js";
import { extendCatalog, sourcePractice } from "./practice-catalog.js";

const catalog = extendCatalog({
    5: {
        title: "Алгоритмы",
        cheat: [["Приписать 0", "N → 2N"], ["Приписать 1", "N → 2N + 1"], ["k разрядов", "N → N × 2ᵏ + S; S — значение приписанного блока"]],
        lesson: [["Исходное число", "N = 6; приписываем 01"], ["Дописываем 0", "6 × 2 = 12"], ["Дописываем 1", "12 × 2 + 1 = 25"]],
        tasks: [
            { type: "Двоичная запись", title: "Допиши разряд", text: "К двоичной записи числа 13 справа приписали 0. Какое число получилось в десятичной системе?", answer: "26", solution: [["Сдвиг", "Ноль справа → N × 2"], ["Подстановка", "13 × 2 = 26"]] },
            { type: "Двоичная запись", title: "Два новых разряда", text: "К двоичной записи числа 6 справа приписали 01. Какое число получилось в десятичной системе?", answer: "25", solution: [["Два разряда", "01₂ = 1; сдвиг на 2 разряда → N × 4"], ["Подстановка", "6 × 4 + 1 = 25"]] },
            { type: "Поиск числа", title: "Найди минимальное N", text: "К двоичной записи натурального числа N справа приписывают 1. Найди минимальное N, при котором результат больше 30.", answer: "15", solution: [["Условие", "2N + 1 > 30"], ["Граница", "N = 14 → 29; N = 15 → 31"], ["Минимум", "N = 15"]] },
        ],
    },
    8: {
        title: "Комбинаторика",
        cheat: [["Независимый выбор", "Всего = a₁ × a₂ × … × aₙ"], ["Без повторов", "Для k мест из n знаков: n × (n − 1) × … × (n − k + 1)"], ["Первый разряд числа", "Ноль исключаем только на первой позиции"]],
        lesson: [["Место буквы А", "3 варианта"], ["Остальные позиции", "Б или В → 2 × 2 варианта"], ["Всего", "3 × 2 × 2 = 12 кодов"]],
        tasks: [
            { type: "Слова", title: "Код из трёх букв", text: "Сколько трёхбуквенных кодов можно составить из букв А, Б, В, если буквы могут повторяться?", answer: "27", solution: [["Выбор", "3 буквы на каждую из 3 позиций"], ["Всего", "3 × 3 × 3 = 27"]] },
            { type: "Слова", title: "Ровно одна буква А", text: "Сколько трёхбуквенных кодов из букв А, Б, В содержат ровно одну букву А? Другие буквы могут повторяться.", answer: "12", solution: [["Место для А", "3 позиции"], ["Остальные", "2 × 2 варианта"], ["Всего", "3 × 2 × 2 = 12"]] },
            { type: "Числа", title: "Число без повторений", text: "Сколько трёхзначных чисел можно составить из цифр 0, 1, 2, 3 без повторения цифр?", answer: "18", solution: [["Первая цифра", "3 варианта: 1, 2, 3"], ["Следующие", "3 варианта, затем 2"], ["Всего", "3 × 3 × 2 = 18"]] },
        ],
    },
    11: { ...topic11, title: "Текст", tasks: [sourcePractice, ...topic11.tasks] },
});

const statuses = ["Не изучено", "В изучении", "Изучено", "Закреплено"];

export function createDemoSnapshot() {
    return {
        statuses: [3, 3, 2, 1, 3, 2, 0, 1, 3, 0, 2, 1, 3, 3, 0, 2, 1, 3, 0, 1, 0, 0, 2, 0, 0, 0, 0],
        profile: {
            name: "Мира Волкова", standing: "ontrack", start: "2026-09-01",
            solved: 183, week: 18, weekGoal: 25, exam: 72, examMax: 100,
            weekActivity: { days: [4, 2, 6, 6, 0, 0, 0], today: 3, start: Date.UTC(2026, 7, 30, 21) },
        },
    };
}

export function mountStudyHome(root = document, service = null) {
    const all = selector => root.querySelectorAll(selector);
    const byId = id => root.querySelector(`#${id}`);
    const { statuses: initialStatuses, profile: initialProfile } = createDemoSnapshot();
    const settingsKey = "study-home-settings-v1";
    let saved;
    if (!service) {
        try {
            saved = JSON.parse(localStorage.getItem(settingsKey));
        } catch {
            saved = null;
        }
    }
    const profile = service ? { ...service.profile } : { ...initialProfile };
    const hasProfile = !service || !!service.profile;
    if (typeof saved?.profile?.name === "string" && saved.profile.name.trim()) profile.name = saved.profile.name;
    if (/^\d{4}-\d{2}-\d{2}$/.test(saved?.profile?.start) && Number.isFinite(Date.parse(saved.profile.start))) {
        profile.start = saved.profile.start;
    }
    const savedDays = saved?.profile?.weekActivity?.days;
    if (!service && Array.isArray(savedDays) && savedDays.length === 7 && savedDays.every(Number.isSafeInteger)) {
        profile.weekActivity = { ...profile.weekActivity, days: savedDays };
    }
    for (const [key, max] of Object.entries({ solved: 999999, week: 999999, exam: 100 })) {
        const value = saved?.profile?.[key];
        if (Number.isInteger(value) && value >= 0 && value <= max) profile[key] = value;
    }
    const topicStatuses = initialStatuses.map((status, index) => {
        const stored = saved?.statuses?.[index];
        return service ? service.statuses?.[index] ?? 0 : Number.isInteger(stored) && stored >= 0 && stored < statuses.length ? stored : status;
    });

    function saveSettings() {
        try {
            localStorage.setItem(settingsKey, JSON.stringify({ profile, statuses: topicStatuses }));
            return true;
        } catch {
            return false;
        }
    }

    const carousel = byId("topics");
    const topicTrack = carousel.firstElementChild;
    const topicRail = byId("topic-rail");
    const topicPicker = byId("topic-picker");
    const topicOverview = byId("topic-overview");
    const topicOverviewGrid = byId("topic-overview-grid");
    const topicViewToggle = byId("topic-view-toggle");
    const topicSweep = byId("topic-sweep");
    const topicPreview = [carousel.parentElement, byId("selected-topic-title").parentElement, topicRail];
    const showWeeklyTarget = Boolean(service) || document.documentElement.dataset.design === "2";
    const dialog = byId("problem");
    const exams = createExams(catalog, root);
    let activeNumber = null;
    let activeType = "Все";
    let selectedTopic = 11;
    const materialDialog = byId("material");
    const materialButtons = all("[data-material]");

    function showMaterial(kind) {
        const entry = catalog[activeNumber];
        if (!entry || materialDialog.open) return;
        materialDialog.showModal();

        byId("material-title").textContent = kind === "cheat" ? "Шпаргалка" : "Обучение";
        const content = byId("material-content");
        content.replaceChildren();
        if (kind === "lesson" && entry.lessons) {
            for (const [index, lesson] of entry.lessons.entries()) {
                const example = document.createElement("details");
                const title = document.createElement("summary");
                example.className = "worked-example";
                example.open = index === 0;
                title.textContent = lesson.title;
                const prompt = document.createElement("p");
                prompt.className = "task-condition";
                prompt.textContent = lesson.prompt;
                example.append(title, prompt);
                if (lesson.file) {
                    const download = document.createElement("a");
                    download.className = "task-file";
                    configureTaskFile(download, lesson.file);
                    example.append(download);
                }
                example.append(formulaChain(lesson.steps));
                content.append(example);
            }
            if (entry.workedExamples?.length) appendWorkedPractice(content, entry.workedExamples);
            return;
        }
        if (kind === "cheat" && entry.cheatSections) {
            for (const { title, steps } of entry.cheatSections) {
                const heading = document.createElement("h3");
                heading.textContent = title;
                content.append(heading, formulaChain(steps));
            }
            return;
        }
        content.append(formulaChain(entry[kind]));
    }

    function appendWorkedPractice(content, examples) {
        const heading = document.createElement("h3");
        heading.textContent = "Разобранные задачи";
        content.append(heading);
        const types = new Set(examples.map(task => task.type));
        for (const type of types) {
            const group = document.createElement("details");
            const label = document.createElement("summary");
            group.className = "worked-example";
            label.textContent = type;
            group.append(label);
            for (const task of examples.filter(item => item.type === type)) {
                const example = document.createElement("details");
                const title = document.createElement("summary");
                const prompt = document.createElement("p");
                const answer = document.createElement("p");
                example.className = "worked-example";
                title.textContent = task.title;
                prompt.textContent = task.text;
                answer.textContent = `Ответ: ${task.answer}`;
                answer.className = "worked-answer";
                example.append(title, prompt, formulaChain(task.solution), answer);
                group.append(example);
            }
            content.append(group);
        }
    }

    function formulaChain(steps) {
        const list = document.createElement("ol");
        list.className = "formula-chain";
        for (const [label, expression, explanation] of steps) {
            const item = document.createElement("li");
            const title = document.createElement("strong");
            const formula = document.createElement("span");
            title.textContent = label;
            formula.textContent = expression;
            item.append(title, formula);
            if (explanation) {
                const note = document.createElement("small");
                note.textContent = explanation;
                item.className = "explained-step";
                item.append(note);
            }
            list.append(item);
        }
        return list;
    }

    for (const button of materialButtons) {
        button.addEventListener("click", () => {
            showMaterial(button.dataset.material);
        });
    }

    function statusMeter(count) {
        const marks = document.createElement("span");
        marks.className = "status-meter";
        marks.setAttribute("aria-hidden", "true");
        for (let index = 0; index < 3; index++) {
            const segment = document.createElement("i");
            if (index < count) segment.className = "filled";
            marks.append(segment);
        }
        return marks;
    }

    function updateTile(tile, number, status) {
        tile.dataset.status = status;
        tile.setAttribute("aria-label", `Задание ${number}. ${statuses[status]}`);
        const meter = tile.querySelector(".status-meter");
        if (status === 3) meter?.remove();
        else if (meter) meter.replaceWith(statusMeter(status));
        else tile.append(statusMeter(status));
    }

    function showSelectedTopic() {
        const entry = catalog[selectedTopic];
        byId("selected-topic-title").textContent = entry?.title ?? `Задание №${selectedTopic}`;
        const label = byId("selected-topic-status");
        label.textContent = hasProfile ? statuses[topicStatuses[selectedTopic - 1]] : "";
        byId("selected-topic-link").href = `#task-${selectedTopic}`;
    }

    function taskCount(count) {
        const last = count % 10;
        const ending = count % 100 >= 11 && count % 100 <= 14 ? "задач"
            : last === 1 ? "задача" : last >= 2 && last <= 4 ? "задачи" : "задач";
        return `${count} ${ending}`;
    }

    function updateChoice(choice, number, status) {
        const tile = choice.firstElementChild;
        updateTile(tile, number, status);
        choice.setAttribute("aria-label", tile.getAttribute("aria-label"));
    }

    function updateOverviewTile(button, number, status) {
        const label = `№${number} · ${catalog[number].title}`;
        button.title = label;
        button.setAttribute("aria-label", hasProfile ? `${label}. ${statuses[status]}` : label);
        button.textContent = number;
        if (hasProfile) button.append(statusMeter(status));
    }

    let markedTopic;
    let choiceWidth = 0;
    let automaticRailLeft;

    function markSelection(number, { syncRail = true } = {}) {
        selectedTopic = number;
        if (markedTopic !== number) {
            const neighbors = [number - 1, number, number + 1];
            if (markedTopic !== undefined) neighbors.push(markedTopic - 1, markedTopic, markedTopic + 1);
            for (const topic of new Set(neighbors)) {
                const choice = topicTrack.children[topic - 1];
                if (!choice) continue;
                if (topic === number) choice.setAttribute("aria-current", "true");
                else choice.removeAttribute("aria-current");
                choice.toggleAttribute("data-nearby", Math.abs(topic - number) === 1);
                choice.tabIndex = topic === number ? 0 : -1;
            }
            if (markedTopic !== undefined) {
                topicRail.children[markedTopic - 1].removeAttribute("aria-current");
                topicOverviewGrid.children[markedTopic - 1].removeAttribute("aria-current");
            }
            topicRail.children[number - 1].setAttribute("aria-current", "true");
            topicOverviewGrid.children[number - 1].setAttribute("aria-current", "true");
            markedTopic = number;
        }
        if (syncRail) alignRail();
        showSelectedTopic();
    }

    function alignRail() {
        const max = topicRail.scrollWidth - topicRail.clientWidth;
        if (!max) return;
        // Match the endpoints of the strip to the first and last tasks.
        topicRail.scrollLeft = max * (selectedTopic - 1) / (topicStatuses.length - 1);
        automaticRailLeft = topicRail.scrollLeft;
    }

    topicRail.addEventListener("scroll", () => {
        if (byId("home").hidden || !topicOverview.hidden || topicRail.scrollLeft === automaticRailLeft) return;
        automaticRailLeft = undefined;
        const max = topicRail.scrollWidth - topicRail.clientWidth;
        if (!max) return;
        const position = Math.max(0, Math.min(1, topicRail.scrollLeft / max));
        const number = 1 + Math.round(position * (topicStatuses.length - 1));
        if (number === selectedTopic) return;

        endTopicDrag(false);
        clearTopicSwipe();
        markSelection(number, { syncRail: false });
        centerChoice(number);
    }, { passive: true });

    function installHorizontalRail(rail) {
        rail.addEventListener("wheel", event => {
            if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
            const max = rail.scrollWidth - rail.clientWidth;
            const before = rail.scrollLeft;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
            const next = Math.max(0, Math.min(max, before + event.deltaY * unit));
            if (next === before) return;
            event.preventDefault();
            rail.scrollLeft = next;
        }, { passive: false });

        let railDrag;
        let suppressRailClick = false;

        rail.addEventListener("pointerdown", event => {
            suppressRailClick = false;
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            railDrag = { id: event.pointerId, x: event.clientX, left: rail.scrollLeft };
            (event.target.closest("a, button") ?? rail).setPointerCapture(event.pointerId);
        });

        rail.addEventListener("pointermove", event => {
            if (railDrag?.id !== event.pointerId) return;
            const distance = event.clientX - railDrag.x;
            if (!suppressRailClick && Math.abs(distance) < 6) return;
            if (!suppressRailClick) {
                suppressRailClick = true;
                rail.setAttribute("data-dragging", "");
            }
            rail.scrollLeft = railDrag.left - distance;
        });

        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
            rail.addEventListener(type, event => {
                if (railDrag?.id !== event.pointerId) return;
                railDrag = undefined;
                rail.removeAttribute("data-dragging");
            });
        }

        rail.addEventListener("click", event => {
            if (suppressRailClick && event.detail && event.pointerType !== "touch") event.preventDefault();
            suppressRailClick = false;
        });
        rail.addEventListener("dragstart", event => event.preventDefault());
    }

    installHorizontalRail(topicRail);

    function measureCarousel() {
        choiceWidth = topicTrack.firstElementChild.getBoundingClientRect().width;
        if (choiceWidth) {
            carousel.style.setProperty("--topic-gutter", `${Math.max(0, (carousel.clientWidth - choiceWidth) / 2)}px`);
        }
    }

    function centerChoice(number, behavior = "instant") {
        if (!choiceWidth) measureCarousel();
        if (choiceWidth) carousel.scrollTo({ left: choiceWidth * (number - 1), behavior });
    }

    for (const [index, status] of topicStatuses.entries()) {
        const number = index + 1;
        const choice = document.createElement("button");
        choice.className = "topic-choice";
        choice.type = "button";
        choice.tabIndex = -1;
        const tile = document.createElement("span");
        tile.className = "topic-tile";
        tile.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.className = "topic-number-label";
        label.textContent = number;
        tile.append(label);
        choice.append(tile);
        updateChoice(choice, number, status);
        choice.addEventListener("click", () => {
            if (number === selectedTopic) location.hash = `#task-${number}`;
            else centerChoice(number, matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
        });
        topicTrack.append(choice);

        const link = document.createElement("a");
        link.href = `#task-${number}`;
        link.textContent = number;
        link.setAttribute("aria-label", `Задание ${number}`);
        topicRail.append(link);

        const tileButton = document.createElement("button");
        tileButton.type = "button";
        tileButton.className = "topic-overview-tile";
        tileButton.tabIndex = -1;
        updateOverviewTile(tileButton, number, status);
        tileButton.addEventListener("click", () => void switchTopicView(false, number));
        topicOverviewGrid.append(tileButton);
    }

    function topicAtScroll(left) {
        return Math.max(1, Math.min(topicStatuses.length, Math.round(left / choiceWidth) + 1));
    }

    const fastNumber = byId("topic-fast-number");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let drag;
    let holdTimer;
    let dragFrame;
    let previewTimer;
    let settleTimer;
    let suppressTopicClick = false;

    function syncTopicSelection() {
        clearTimeout(settleTimer);
        if (!choiceWidth || drag?.fast || drag?.scrolling || flingFrame !== undefined || byId("home").hidden || !topicOverview.hidden) return;
        const number = topicAtScroll(carousel.scrollLeft);
        if (number !== selectedTopic) markSelection(number);
    }

    function startTopicDrag({ clientX, clientY }, choice, kind) {
        endTopicDrag(false);
        suppressTopicClick = false;
        if (!choiceWidth) measureCarousel();
        if (!choiceWidth) return;
        drag = {
            kind, x: clientX, y: clientY, left: carousel.scrollLeft, scrolling: false, fast: false,
        };
        if (choice?.getAttribute("aria-current") !== "true") return;
        holdTimer = setTimeout(() => {
            drag.fast = true;
            fastNumber.textContent = topicAtScroll(drag.left);
            carousel.setAttribute("data-fast", "");
        }, 400);
    }

    function moveTopicDrag(clientX) {
        const dx = clientX - drag.x;
        drag.x = clientX;
        const max = choiceWidth * (topicStatuses.length - 1);
        drag.left = Math.max(0, Math.min(max, drag.left - dx * (drag.fast ? 8 : 1)));
        if (drag.fast) {
            previewTimer ??= setTimeout(() => {
                previewTimer = undefined;
                const number = String(topicAtScroll(drag.left));
                if (fastNumber.textContent !== number) fastNumber.textContent = number;
            }, 95);
        } else {
            dragFrame ??= requestAnimationFrame(() => {
                dragFrame = undefined;
                carousel.scrollLeft = drag.left;
            });
        }
    }

    function endTopicDrag(commit = true) {
        clearTimeout(holdTimer);
        clearTimeout(previewTimer);
        previewTimer = undefined;
        if (!drag) return;
        const { fast, scrolling, left } = drag;
        if (dragFrame !== undefined) {
            cancelAnimationFrame(dragFrame);
            dragFrame = undefined;
        }
        drag = undefined;
        suppressTopicClick = scrolling || fast;
        if (commit && suppressTopicClick && choiceWidth) {
            if (fast) {
                markSelection(topicAtScroll(left));
                centerChoice(selectedTopic);
            } else {
                carousel.scrollLeft = left;
                centerChoice(topicAtScroll(left), reducedMotion.matches ? "instant" : "smooth");
            }
        }
        carousel.removeAttribute("data-dragging");
        carousel.removeAttribute("data-fast");
    }

    let swipe;
    let flingFrame;

    function clearTopicSwipe() {
        swipe = undefined;
        if (flingFrame !== undefined) {
            cancelAnimationFrame(flingFrame);
            flingFrame = undefined;
            carousel.removeAttribute("data-flinging");
        }
    }

    function recordSwipePoint({ clientX: x, clientY: y }, time) {
        swipe.points.push({ x, y, time });
        const cutoff = time - 100;
        while (swipe.points.length > 2 && swipe.points[1].time < cutoff) swipe.points.shift();
    }

    function swipeDestination() {
        const points = swipe.points;
        const last = points.at(-1);
        const horizontal = swipe.startX - last.x;
        const vertical = swipe.startY - last.y;
        if (Math.abs(horizontal) < 14 || Math.abs(vertical) >= Math.abs(horizontal)) return null;

        const first = points[0];
        const second = points[1];
        const since = Math.max(first.time, last.time - 100);
        const fraction = Math.min(1, (since - first.time) / Math.max(1, second.time - first.time));
        const recentX = first.x + (second.x - first.x) * fraction;
        const velocity = (recentX - last.x) / Math.max(16, last.time - since);
        // Ease in extra momentum so a short swipe can reliably select the next topic.
        const speed = Math.abs(velocity);
        const ramp = Math.max(0, Math.min(1, (speed - 0.40) / 0.59));
        const momentum = ramp ** 2 * (3 - 2 * ramp);
        const coast = Math.sign(velocity) * speed ** 2 * choiceWidth * 10.5 * momentum;
        const target = topicAtScroll(carousel.scrollLeft + coast);
        if (target !== swipe.origin || Math.abs(horizontal) < 28 || velocity * horizontal < 0) return target;
        return Math.max(1, Math.min(topicStatuses.length, swipe.origin + Math.sign(horizontal)));
    }

    function coastToTopic(number) {
        const start = carousel.scrollLeft;
        const target = (number - 1) * choiceWidth;
        const distance = target - start;
        if (reducedMotion.matches || Math.abs(distance) < 1) {
            markSelection(number);
            centerChoice(number);
            return;
        }

        carousel.setAttribute("data-flinging", "");
        carousel.scrollLeft = start;
        const duration = Math.min(650, 155 + 95 * Math.sqrt(Math.abs(distance) / choiceWidth));
        const startedAt = performance.now();

        function animate(now) {
            const progress = Math.min(1, (now - startedAt) / duration);
            carousel.scrollLeft = start + distance * (1 - (1 - progress) ** 3);
            if (progress < 1) {
                flingFrame = requestAnimationFrame(animate);
                return;
            }
            flingFrame = undefined;
            carousel.removeAttribute("data-flinging");
            markSelection(number);
            centerChoice(number);
        }
        flingFrame = requestAnimationFrame(animate);
    }

    // The browser tracks the finger. A single decelerating motion takes over on release.
    carousel.addEventListener("touchstart", event => {
        const interruptedCoast = flingFrame !== undefined;
        clearTopicSwipe();
        if (interruptedCoast) syncTopicSelection();
        if (event.touches.length !== 1) {
            endTopicDrag(false);
            return;
        }
        const touch = event.touches[0];
        startTopicDrag(touch, event.target.closest(".topic-choice"), "touch");
        if (!drag) return;
        swipe = {
            origin: topicAtScroll(drag.left),
            startX: touch.clientX,
            startY: touch.clientY,
            points: [],
        };
        recordSwipePoint(touch, event.timeStamp);
    }, { passive: true });

    carousel.addEventListener("touchmove", event => {
        const touch = event.touches[0];
        if (drag?.kind === "touch" && drag.fast) {
            event.preventDefault();
            moveTopicDrag(touch.clientX);
            return;
        }
        if (swipe) recordSwipePoint(touch, event.timeStamp);
        if (drag?.kind === "touch" && Math.hypot(touch.clientX - drag.x, touch.clientY - drag.y) > 8) {
            endTopicDrag(false);
        }
    }, { passive: false });

    carousel.addEventListener("touchend", event => {
        if (drag?.kind === "touch" && drag.fast) {
            event.preventDefault();
            clearTopicSwipe();
            endTopicDrag();
            return;
        }
        if (drag?.kind === "touch") endTopicDrag();
        if (!swipe) return;
        recordSwipePoint(event.changedTouches[0], event.timeStamp);
        const destination = swipeDestination();
        clearTopicSwipe();
        if (destination === null) return;
        if (event.cancelable) event.preventDefault();
        suppressTopicClick = true;
        coastToTopic(destination);
    }, { passive: false });
    carousel.addEventListener("touchcancel", () => {
        clearTopicSwipe();
        if (drag?.kind === "touch") endTopicDrag(false);
    });

    carousel.addEventListener("pointerdown", event => {
        if (event.pointerType === "touch" || !event.isPrimary || event.button !== 0) return;
        clearTopicSwipe();
        const choice = event.target.closest(".topic-choice");
        startTopicDrag(event, choice, event.pointerId);
        if (drag) (choice ?? carousel).setPointerCapture(event.pointerId);
    });

    carousel.addEventListener("pointermove", event => {
        if (drag?.kind !== event.pointerId) return;
        if (!drag.scrolling && !drag.fast) {
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) <= 8) return;
            clearTimeout(holdTimer);
            if (Math.abs(dx) <= Math.abs(dy)) {
                endTopicDrag(false);
                return;
            }
            drag.scrolling = true;
            carousel.setAttribute("data-dragging", "");
        }
        moveTopicDrag(event.clientX);
    });

    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        carousel.addEventListener(type, event => {
            if (drag?.kind === event.pointerId) endTopicDrag(type === "pointerup");
        });
    }
    carousel.addEventListener("click", event => {
        if (!suppressTopicClick || !event.detail) return;
        event.preventDefault();
        event.stopPropagation();
    }, { capture: true });
    carousel.addEventListener("contextmenu", event => {
        if (drag?.kind === "touch") event.preventDefault();
    });
    carousel.addEventListener("scroll", () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(syncTopicSelection, 140);
    }, { passive: true });
    carousel.addEventListener("scrollend", syncTopicSelection);

    carousel.addEventListener("keydown", event => {
        const offset = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
        if (!offset && event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        clearTopicSwipe();
        const number = event.key === "Home" ? 1 : event.key === "End" ? topicStatuses.length
            : Math.max(1, Math.min(topicStatuses.length, selectedTopic + offset));
        markSelection(number);
        centerChoice(number);
        topicTrack.children[number - 1].focus({ preventScroll: true });
    });

    const resizeCarousel = new ResizeObserver(() => {
        measureCarousel();
        if (choiceWidth && !drag?.scrolling && flingFrame === undefined) centerChoice(selectedTopic);
    });
    resizeCarousel.observe(carousel);

    let topicTurn;

    function focusOverviewTile(index, preventScroll = false) {
        for (const tile of topicOverviewGrid.children) tile.tabIndex = -1;
        const tile = topicOverviewGrid.children[index];
        tile.tabIndex = 0;
        tile.focus({ preventScroll });
    }

    function setTopicView(expanded) {
        topicOverview.hidden = !expanded;
        for (const panel of topicPreview) panel.hidden = expanded;
        topicViewToggle.setAttribute("aria-expanded", String(expanded));
        byId("topic-view-label").textContent = expanded ? "Свернуть" : `Все ${topicStatuses.length}`;
        if (!expanded && !byId("home").hidden) {
            byId("home").scrollTop = 0;
            markSelection(selectedTopic);
            measureCarousel();
            centerChoice(selectedTopic);
        }
    }

    function cancelTopicTurn() {
        for (const animation of topicTurn ?? []) animation.cancel();
        topicTurn = undefined;
        topicSweep.hidden = true;
    }

    async function switchTopicView(expanded, number) {
        if (expanded === !topicOverview.hidden || topicTurn?.length === 1) return;
        if (topicTurn) cancelTopicTurn();
        endTopicDrag(false);
        clearTopicSwipe();
        clearTimeout(settleTimer);

        const commit = () => {
            if (number !== undefined) markSelection(number, { syncRail: false });
            setTopicView(expanded);
            if (expanded) {
                focusOverviewTile(selectedTopic - 1, true);
            } else {
                const link = byId("selected-topic-link");
                const focusTarget = number === undefined ? topicViewToggle
                    : link.getClientRects().length ? link : topicTrack.children[selectedTopic - 1];
                focusTarget.focus({ preventScroll: true });
            }
        };
        if (reducedMotion.matches || typeof topicSweep.animate !== "function") {
            commit();
            return;
        }

        const origin = "ellipse(0% 0% at 100% 0%)";
        const cover = "ellipse(152% 176% at 100% 0%)";
        const timing = { duration: 175, easing: "cubic-bezier(.45,.04,.22,1)", fill: "forwards" };
        const fromHeight = topicPicker.offsetHeight;
        topicSweep.hidden = false;
        const sweepIn = topicSweep.animate([{ clipPath: origin }, { clipPath: cover }], timing);
        const turn = [sweepIn];
        topicTurn = turn;
        await sweepIn.finished.catch(() => {});
        if (topicTurn !== turn) return;

        commit();
        const toHeight = topicPicker.offsetHeight;
        if (fromHeight !== toHeight) {
            turn.push(topicPicker.animate(
                [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
                { duration: 285, easing: "cubic-bezier(.22,.75,.22,1)" },
            ));
        }
        const sweepOut = topicSweep.animate(
            [{ clipPath: cover }, { clipPath: origin }],
            { ...timing, duration: 285, easing: "cubic-bezier(.16,.76,.32,1)" },
        );
        turn.push(sweepOut);
        await sweepOut.finished.catch(() => {});
        if (topicTurn === turn) cancelTopicTurn();
    }

    topicViewToggle.addEventListener("click", () => void switchTopicView(topicOverview.hidden));
    topicPicker.addEventListener("keydown", event => {
        if (event.key === "Escape" && !topicOverview.hidden) {
            event.preventDefault();
            void switchTopicView(false);
        }
    });
    topicOverviewGrid.addEventListener("keydown", event => {
        const tile = event.target.closest(".topic-overview-tile");
        if (!tile) return;
        const children = [...topicOverviewGrid.children];
        const index = children.indexOf(tile);
        const columns = getComputedStyle(topicOverviewGrid).gridTemplateColumns.split(" ").length;
        const positions = {
            ArrowLeft: index - 1, ArrowRight: index + 1,
            ArrowUp: index - columns, ArrowDown: index + columns,
            Home: 0, End: children.length - 1,
        };
        if (!Object.hasOwn(positions, event.key)) return;
        event.preventDefault();
        focusOverviewTile(Math.max(0, Math.min(children.length - 1, positions[event.key])));
    });

    const profileForm = byId("profile-settings");
    const progressForm = byId("progress-settings");
    const settingsGrid = byId("settings-topic");
    const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "UTC" });

    const rankingExamples = [
        { name: "Алина Соколова", progress: 82, week: 24, exam: 86, studied: 22, solved: 254, start: "2026-08-24" },
        { name: "Лев Орлов", progress: 71, week: 22, exam: 74, studied: 18, solved: 215, start: "2026-09-01" },
        { name: "Соня Лебедева", progress: 76, week: 20, exam: 79, studied: 20, solved: 230, start: "2026-09-05" },
    ];
    const rankingTabs = all("[data-ranking]");
    let rankingRequest = 0;
    let pendingWrite = false;
    const canEdit = !service || service.canEdit;
    let rankingPeriod = "global";

    function rankingElement(tag, text, className) {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    async function renderRanking() {
        const request = ++rankingRequest;
        const metric = rankingPeriod === "week" ? "week" : "progress";
        const list = byId("ranking-list");
        list.replaceChildren();
        let people;
        if (service) {
            list.append(rankingElement("li", "Загрузка…"));
            try {
                people = await service.ranking(rankingPeriod);
            } catch (error) {
                if (request === rankingRequest) list.replaceChildren(rankingElement("li", error.message));
                return;
            }
            if (request !== rankingRequest) return;
            list.replaceChildren();
        } else {
            const own = { ...profile, progress: 64, studied: topicStatuses.filter(status => status >= 2).length, current: true };
            people = [...rankingExamples, own].sort((a, b) => b[metric] - a[metric]);
        }
        if (!people.length) list.append(rankingElement("li", "Пока никого нет."));
        for (const [index, player] of people.entries()) {
            const row = document.createElement("li");
            const card = rankingElement("article", "", player.current ? "ranking-player ranking-player-own" : "ranking-player");
            const summary = rankingElement("button", "", "ranking-summary");
            summary.type = "button";
            summary.setAttribute("aria-expanded", "false");
            const place = rankingElement("span", String(index + 1).padStart(2, "0"), "ranking-place");
            const name = rankingElement("strong", player.name, "ranking-name");
            const value = rankingElement("span", metric === "week" ? player.goal ? `${player.week}/${player.goal}` : String(player.week) : `${player.progress}%`, "ranking-value");
            value.setAttribute("aria-label", metric === "week"
                ? `Решено за неделю: ${player.week}`
                : `Общий прогресс: ${player.progress}%`);
            const caret = rankingElement("span", "", "ranking-caret");
            caret.setAttribute("aria-hidden", "true");
            summary.append(place, name, value, caret);

            const body = rankingElement("div", "", "ranking-profile");
            body.id = `ranking-profile-${index}`;
            body.hidden = true;
            summary.setAttribute("aria-controls", body.id);
            const feedback = rankingElement("p");
            feedback.setAttribute("role", "status");
            const showProfile = player => {
                const metrics = rankingElement("dl", "", "ranking-metrics");
                for (const [label, amount] of [["Пробник", player.exam], ["Изучено", player.studied == null ? null : `${player.studied}/27`], ["Решено", player.solved]]) {
                    const item = document.createElement("div");
                    item.append(rankingElement("dt", label), rankingElement("dd", String(amount ?? "—")));
                    metrics.append(item);
                }
                body.replaceChildren(metrics, feedback);
                if (player.start) {
                    const start = rankingElement("div", "", "ranking-start");
                    const date = rankingElement("time", dateFormat.format(new Date(player.start)));
                    date.dateTime = player.start;
                    start.append(rankingElement("span", "Начало подготовки"), date);
                    body.append(start);
                }
            };
            showProfile(player);
            let loaded = !service;
            let loading = false;
            summary.addEventListener("click", async () => {
                if (!body.hidden) {
                    body.hidden = true;
                    summary.setAttribute("aria-expanded", "false");
                    return;
                }
                const opened = list.querySelector('.ranking-summary[aria-expanded="true"]');
                if (opened) {
                    opened.setAttribute("aria-expanded", "false");
                    byId(opened.getAttribute("aria-controls")).hidden = true;
                }
                body.hidden = false;
                summary.setAttribute("aria-expanded", "true");
                if (loaded || loading) return;
                loading = true;
                feedback.textContent = "Загрузка…";
                try {
                    showProfile(await service.player(player.id));
                    loaded = true;
                    feedback.textContent = "";
                } catch (error) {
                    feedback.textContent = error.message;
                } finally {
                    loading = false;
                }
            });
            card.append(summary, body);
            row.append(card);
            list.append(row);
        }
    }

    for (const button of rankingTabs) {
        button.addEventListener("click", () => {
            rankingPeriod = button.dataset.ranking;
            for (const item of rankingTabs) item.setAttribute("aria-pressed", String(item === button));
            renderRanking();
        });
    }

    const weekdays = [
        ["Пн", "Понедельник"], ["Вт", "Вторник"], ["Ср", "Среда"], ["Чт", "Четверг"],
        ["Пт", "Пятница"], ["Сб", "Суббота"], ["Вс", "Воскресенье"],
    ];

    const weekDayToolbar = byId("week-day-toolbar");
    const weekDayMinus = byId("week-day-minus");
    const weekDayPlus = byId("week-day-plus");
    const weekDayFeedback = byId("week-day-feedback");
    const dayMs = 86_400_000;
    let selectedWeekDay;
    let displayedWeek;

    const dayViews = weekdays.map(([shortName, name], index) => {
        const item = document.createElement("li");
        const day = document.createElement("button");
        day.type = "button";
        day.className = "week-day";
        const value = document.createElement("strong");
        const column = document.createElement("span");
        column.className = "week-activity-column";
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 10 100");
        svg.setAttribute("preserveAspectRatio", "none");
        const fill = document.createElementNS(svg.namespaceURI, "rect");
        fill.setAttribute("width", "10");
        svg.append(fill);
        column.append(svg);
        const label = document.createElement("span");
        label.textContent = shortName;
        for (const node of [value, column, label]) node.setAttribute("aria-hidden", "true");
        item.append(column, value, label, day);
        day.addEventListener("click", () => {
            selectedWeekDay = index;
            weekDayFeedback.textContent = "";
            weekDayFeedback.removeAttribute("data-error");
            updateWeekActivity(profile.weekActivity);
        });
        return { item, day, value, fill, name };
    });
    byId("week-activity-days").replaceChildren(...dayViews.map(({ item }) => item));

    function updateWeekActivity(activity) {
        byId("week-activity").hidden = !activity;
        if (!activity) return;
        const editable = !service || (service.canEditDays && Number.isFinite(activity.start));
        if (selectedWeekDay === undefined || displayedWeek !== activity.start || selectedWeekDay > activity.today) {
            selectedWeekDay = activity.today;
        }
        displayedWeek = activity.start;
        const max = Math.max(1, ...activity.days.map(Math.abs));
        for (const [index, { item, day, value, fill, name }] of dayViews.entries()) {
            const count = activity.days[index] ?? 0;
            const future = index > activity.today;
            const description = future ? "предстоит" : count < 0 ? `корректировка минус ${Math.abs(count)}` : taskCount(count);
            item.toggleAttribute("data-today", index === activity.today);
            item.toggleAttribute("data-negative", count < 0);
            day.setAttribute("aria-label", `${name}, ${description}`);
            day.disabled = !editable || future;
            const selected = index === selectedWeekDay;
            item.toggleAttribute("data-selected", editable && selected);
            if (editable) day.setAttribute("aria-pressed", String(selected));
            else day.removeAttribute("aria-pressed");
            value.textContent = future ? "–" : count < 0 ? `−${Math.abs(count)}` : count;
            const filled = future ? 0 : Math.abs(count) / max * 100;
            fill.setAttribute("y", String(100 - filled));
            fill.setAttribute("height", String(filled));
        }
        const count = activity.days[selectedWeekDay] ?? 0;
        weekDayToolbar.hidden = !editable;
        byId("week-day-label").textContent = weekdays[selectedWeekDay][1];
        byId("week-day-count").textContent = count < 0 ? `−${Math.abs(count)}` : count;
        weekDayMinus.disabled = pendingWrite || count <= 0;
        weekDayPlus.disabled = pendingWrite;
    }

    for (const [button, delta] of [[weekDayMinus, -1], [weekDayPlus, 1]]) {
        button.addEventListener("click", () => {
            const activity = profile.weekActivity;
            if (!activity || pendingWrite) return;
            if (service) {
                void writeProgress("week-day-feedback", () => service.addTasks(delta, activity.start + selectedWeekDay * dayMs));
                return;
            }
            activity.days[selectedWeekDay] += delta;
            profile.week += delta;
            profile.solved += delta;
            applySettings("week-day-feedback");
        });
    }

    function updateProfile() {
        if (!hasProfile) return;
        if (!service) renderRanking();
        const goal = profile.weekGoal;
        const weeklyTarget = byId("weekly-target");
        weeklyTarget.hidden = !showWeeklyTarget || !goal;
        if (goal) {
            const done = Math.max(profile.week, 0);
            const chart = byId("weekly-chart");
            chart.style.setProperty("--weekly-fill", `${Math.min(done / goal, 1) * 100}%`);
            chart.setAttribute("aria-valuemax", goal);
            chart.setAttribute("aria-valuenow", Math.min(done, goal));
            chart.setAttribute("aria-valuetext", `${done} из ${goal}`);
            byId("weekly-count").textContent = done;
            byId("weekly-goal").textContent = ` / ${goal}`;
        }
        updateWeekActivity(profile.weekActivity);
        showSelectedTopic();
    }

    const scoreInput = byId("settings-exam");

    function updateScore() {
        byId("settings-exam-value").textContent = scoreInput.value;
    }

    function clearProgressFeedback() {
        byId("progress-feedback").textContent = "";
    }

    profileForm.addEventListener("input", () => { byId("profile-feedback").textContent = ""; });
    progressForm.addEventListener("input", clearProgressFeedback);
    scoreInput.addEventListener("input", updateScore);

    async function writeProgress(feedback, action) {
        if (pendingWrite) return;
        pendingWrite = true;
        topicStatusControl.disabled = true;
        byId(feedback).textContent = "Сохраняем…";
        if (feedback === "week-day-feedback") {
            weekDayFeedback.removeAttribute("data-error");
            weekDayMinus.disabled = weekDayPlus.disabled = true;
        }
        try {
            const result = await action();
            const { name, ...progress } = result.profile;
            Object.assign(profile, progress);
            topicStatuses.splice(0, topicStatuses.length, ...result.statuses);
            for (const [index, status] of topicStatuses.entries()) {
                updateChoice(topicTrack.children[index], index + 1, status);
                updateOverviewTile(topicOverviewGrid.children[index], index + 1, status);
                updateSettingsTile(settingsGrid.children[index], index + 1, status);
            }
            updateProfile();
            updateTopicStatus();
            fillSettings();
            byId(feedback).textContent = "Сохранено.";
        } catch (error) {
            byId(feedback).textContent = error.message;
            if (feedback === "week-day-feedback") weekDayFeedback.setAttribute("data-error", "");
        } finally {
            pendingWrite = false;
            if (feedback === "week-day-feedback") updateWeekActivity(profile.weekActivity);
            topicStatusControl.disabled = !canEdit;
        }
    }

    for (const button of progressForm.querySelectorAll("[data-task-delta]")) {
        button.addEventListener("click", () => {
            const delta = Number(button.dataset.taskDelta);
            if (service) {
                if (canEdit) void writeProgress("progress-feedback", () => service.addTasks(delta));
                return;
            }
            for (const name of ["solved", "week"]) {
                const input = progressForm.elements.namedItem(name);
                input.value = Math.min(Number(input.max), Math.max(0, Number(input.value) + delta));
            }
            clearProgressFeedback();
        });
    }

    profileForm.addEventListener("submit", async event => {
        event.preventDefault();
        const form = new FormData(profileForm);
        const name = form.get("name").trim();
        if (!name) {
            byId("profile-feedback").textContent = "Введи имя.";
            return;
        }
        const start = form.get("start");
        if (service) {
            if (!service.canEditProfile || pendingWrite) return;
            pendingWrite = true;
            byId("profile-feedback").textContent = "Сохраняем…";
            try {
                Object.assign(profile, await service.saveProfile(name, start));
                updateProfile();
                fillSettings();
                byId("profile-feedback").textContent = "Сохранено.";
            } catch (error) {
                byId("profile-feedback").textContent = error.message;
            } finally {
                pendingWrite = false;
            }
            return;
        }
        Object.assign(profile, { name, start });
        applySettings("profile-feedback");
    });

    progressForm.addEventListener("submit", event => {
        event.preventDefault();
        const form = new FormData(progressForm);
        if (service) {
            if (canEdit) void writeProgress("progress-feedback", () => service.setExam(Number(form.get("exam"))));
            return;
        }
        Object.assign(profile, {
            solved: Number(form.get("solved")),
            week: Number(form.get("week")),
            exam: Number(form.get("exam")),
        });
        applySettings("progress-feedback");
    });

    function applySettings(feedback) {
        updateProfile();
        byId(feedback).textContent = saveSettings() ? "Сохранено." : "Применено до перезагрузки.";
    }

    function updateSettingsTile(button, number, status) {
        updateTile(button, number, status);
        button.setAttribute("aria-label", `Сменить статус задания №${number}. Сейчас: ${statuses[status]}`);
    }

    for (const [index, initial] of topicStatuses.entries()) {
        const number = index + 1;
        const button = document.createElement("button");
        const label = document.createElement("span");
        button.type = "button";
        button.disabled = !canEdit;
        button.className = "topic-tile";
        label.className = "topic-number-label";
        label.textContent = number;
        button.append(label);
        updateSettingsTile(button, number, initial);
        settingsGrid.append(button);

        button.addEventListener("click", () => cycleTopic(number, "status-feedback"));
    }

    const topicStatusControl = byId("topic-status-control");

    function updateTopicStatus() {
        if (activeNumber === null) return;
        const status = topicStatuses[activeNumber - 1];
        byId("topic-status-preview").replaceChildren(statusMeter(status));
        byId("topic-status-label").textContent = statuses[status];
    }

    async function cycleTopic(number, feedback) {
        if (!canEdit || pendingWrite) return;
        if (service) {
            await writeProgress(feedback, () => service.cycleTopic(number));
            return;
        }
        const index = number - 1;
        const status = (topicStatuses[index] + 1) % statuses.length;
        topicStatuses[index] = status;
        updateChoice(topicTrack.children[index], number, status);
        updateOverviewTile(topicOverviewGrid.children[index], number, status);
        updateSettingsTile(settingsGrid.children[index], number, status);
        updateProfile();
        updateTopicStatus();
        byId(feedback).textContent = saveSettings()
            ? `Задание №${number}: ${statuses[status].toLowerCase()}.`
            : "Применено до перезагрузки.";
    }

    topicStatusControl.addEventListener("click", () => {
        if (activeNumber !== null) void cycleTopic(activeNumber, "topic-status-feedback");
    });

    updateProfile();

    const settingsTabs = [...all("[data-settings-tab]")];

    function showSettingsTab(tab) {
        byId("settings-profile-tab").hidden = tab !== "profile";
        byId("settings-progress-tab").hidden = tab !== "progress";
        for (const button of settingsTabs) {
            button.setAttribute("aria-pressed", String(button.dataset.settingsTab === tab));
        }
    }

    for (const button of settingsTabs) {
        button.addEventListener("click", () => showSettingsTab(button.dataset.settingsTab));
    }

    function fillSettings() {
        for (const form of [profileForm, progressForm]) {
            for (const input of form.querySelectorAll("input[name]")) input.value = profile[input.name] ?? "";
        }
        updateScore();
    }

    if (service) {
        profileForm.elements.namedItem("name").maxLength = 30;
        profileForm.elements.namedItem("start").required = false;
        profileForm.querySelector(".settings-submit").hidden = !service.canEditProfile;
        for (const input of profileForm.querySelectorAll("input")) input.readOnly = !service.canEditProfile;
        progressForm.querySelector(".settings-save").textContent = "Сохранить балл";
        for (const name of ["solved", "week"]) progressForm.elements.namedItem(name).readOnly = true;
        scoreInput.max = profile.examMax ?? 100;
        scoreInput.parentElement.querySelector(".score-header output + span").textContent = ` / ${scoreInput.max}`;
        scoreInput.disabled = !canEdit;
        for (const control of progressForm.querySelectorAll("button")) control.disabled = !canEdit;
        byId("settings-page").querySelector("header").after(service.settingsActions);
    }

    function showSettings(number, profileTab) {
        fillSettings();
        byId("profile-feedback").textContent = "";
        byId("progress-feedback").textContent = "";
        byId("status-feedback").textContent = canEdit ? "Нажми на плитку, чтобы сменить статус." : "";
        showSettingsTab(!hasProfile || profileTab ? "profile" : "progress");
        if (canEdit && number >= 1 && number <= topicStatuses.length) settingsGrid.children[number - 1].focus();
        else byId("settings-page").querySelector("h1").focus();
    }

    const practiceForm = byId("practice-answer-form");
    let practiceAnswer;
    const practiceFeedback = byId("practice-feedback");
    let practiceTask;

    practiceForm.addEventListener("submit", event => {
        event.preventDefault();
        const correct = checkTaskAnswer(practiceTask, practiceAnswer.value);
        practiceFeedback.textContent = correct ? "Верно!" : "Пока неверно. Попробуй ещё раз.";
    });

    function openProblem(task) {
        practiceTask = task;
        byId("problem-title").textContent = task.title;
        byId("problem-text").textContent = task.text;
        byId("problem-encoding").textContent = task.encoding ?? "";
        byId("problem-encoding").hidden = !task.encoding;
        byId("problem-answer").textContent = task.answer;
        byId("problem-answer-panel").open = false;
        const solution = byId("problem-solution");
        solution.open = false;
        byId("problem-explanation").replaceChildren(formulaChain(task.solution));
        configureTaskFile(byId("problem-file"), task.file);
        practiceAnswer = configureTaskInput(practiceForm, task);
        practiceForm.hidden = false;
        practiceFeedback.textContent = "";
        dialog.showModal();
    }

    installHorizontalRail(byId("types"));

    function renderTasks(entry) {
        const { tasks, examTask } = entry;
        const options = ["Все", "Формат ЕГЭ", ...new Set(tasks.map(task => task.type))];
        const types = byId("types");
        types.replaceChildren();

        for (const type of options) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = type;
            button.setAttribute("aria-pressed", String(type === activeType));
            button.addEventListener("click", () => {
                activeType = type;
                for (const item of types.children) item.setAttribute("aria-pressed", String(item === button));
                showTasks(activeType === "Формат ЕГЭ" ? [examTask] : tasks);
            });
            types.append(button);
        }
        showTasks(tasks);
    }

    function showTasks(tasks) {
        const list = byId("task-list");
        list.replaceChildren();
        for (const task of tasks) {
            if (activeType !== "Все" && activeType !== "Формат ЕГЭ" && task.type !== activeType) continue;
            const button = document.createElement("button");
            const title = document.createElement("strong");
            const type = document.createElement("small");
            button.type = "button";
            title.textContent = task.title;
            type.textContent = task.type;
            button.append(title, type);
            button.addEventListener("click", () => openProblem(task));
            list.append(button);
        }
    }

    function showPage() {
        const match = /^#task-(\d+)$/.exec(location.hash);
        const hash = location.hash || (service?.startAtRanking ? "#ranking" : "#tasks");
        const number = match ? Number(match[1]) : 0;
        const showTopic = number >= 1 && number <= topicStatuses.length;
        const previous = activeNumber;
        activeNumber = showTopic ? number : null;
        if (dialog.open) dialog.close();
        if (materialDialog.open) materialDialog.close();
        endTopicDrag(false);
        clearTopicSwipe();
        clearTimeout(settleTimer);
        const exam = exams.fromHash(location.hash);
        const settings = /^#settings(?:(-profile)|-task-(\d+))?$/.exec(location.hash);
        const section = settings ? "settings" : exam || hash === "#exams" ? "exams" : hash === "#ranking" ? "ranking" : "tasks";
        byId("settings-page").hidden = !settings;
        byId("ranking-page").hidden = section !== "ranking";
        byId("exams-page").hidden = section !== "exams" || !!exam;
        byId("exam-page").hidden = !exam;
        byId("home").hidden = showTopic || section !== "tasks";
        if (byId("home").hidden) {
            cancelTopicTurn();
            if (!topicOverview.hidden) setTopicView(false);
        }
        exams.closeProblem();
        for (const link of all(".dock a")) {
            if (link.dataset.section === section) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        }
        byId("topic").hidden = !showTopic;

        if (showTopic) {
            const entry = catalog[number];
            markSelection(number);
            for (const button of materialButtons) button.disabled = !entry;
            topicStatusControl.hidden = !hasProfile;
            topicStatusControl.disabled = !canEdit;
            topicStatusControl.querySelector(".topic-status-edit").hidden = !canEdit;
            byId("topic-status-feedback").textContent = "";
            updateTopicStatus();
            byId("topic-number").textContent = number;
            byId("topic-title").textContent = entry?.title ?? `Задание ${number}`;
            activeType = "Все";
            if (entry) {
                renderTasks(entry);
            } else {
                byId("types").replaceChildren();
                byId("task-list").textContent = "Материалы для этого задания ещё готовятся.";
            }
            byId("topic-title").focus();
        } else if (settings) {
            showSettings(Number(settings[2]), Boolean(settings[1]));
        } else if (exam) {
            exams.show(exam);
        } else if (section === "exams") {
            byId("exams-page").querySelector("h1").focus();
        } else if (section === "ranking") {
            if (service) void renderRanking();
            byId("ranking-page").querySelector("h1").focus();
        } else {
            markSelection(selectedTopic);
            measureCarousel();
            centerChoice(selectedTopic);
            if (previous) topicTrack.children[selectedTopic - 1].focus({ preventScroll: true });
        }
    }

    if (service && !hasProfile) {
        profileForm.hidden = true;
        byId("settings-page").querySelector(".settings-tabs").hidden = true;
    }

    if (service?.startAtRanking && !location.hash) history.replaceState(history.state, "", "#ranking");
    window.addEventListener("hashchange", showPage);
    showPage();
    return {
        close() {
            window.removeEventListener("hashchange", showPage);
            cancelTopicTurn();
            resizeCarousel.disconnect();
            endTopicDrag(false);
            clearTopicSwipe();
            clearTimeout(settleTimer);
            if (dialog.open) dialog.close();
            if (materialDialog.open) materialDialog.close();
            exams.closeProblem();
        },
        back() {
            if (dialog.open) dialog.close();
            else if (materialDialog.open) materialDialog.close();
            else if (byId("exam-problem").open) exams.closeProblem();
            else if (!topicOverview.hidden) void switchTopicView(false);
            else if (/^#task-/.test(location.hash)) location.hash = "#tasks";
            else if (/^#exam-/.test(location.hash)) location.hash = "#exams";
            else if (/^#settings-task-/.test(location.hash)) location.hash = "#settings";
            else return false;
            return true;
        },
    };
}
