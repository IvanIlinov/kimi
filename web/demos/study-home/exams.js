import { checkTaskAnswer, configureTaskFile, configureTaskInput } from "./task-ui.js";

const levels = { easy: "Простой", medium: "Средний", hard: "Сложный" };
const formats = {
    ege: "авторский вариант по формату ЕГЭ 2027",
    standard: "стандарт",
    extended: "расширенный",
};
const shortVariants = [
    { id: "main", title: "Тренировка №5 и №8", level: "medium", format: "standard", tasks: { 5: [1], 8: [1] } },
    { id: "retake", title: "Повторение №5 и №8", level: "hard", format: "standard", tasks: { 5: [2], 8: [2] } },
    { id: "standard-easy", title: "Разминка", level: "easy", format: "standard", tasks: { 5: [0], 8: [0] } },
    { id: "standard-medium", title: "Тренировочный вариант", level: "medium", format: "standard", tasks: { 5: [2], 8: [1] } },
    { id: "standard-hard", title: "Контрольный вариант", level: "hard", format: "standard", tasks: { 5: [1], 8: [2] } },
    { id: "foundation", title: "Базовые типажи", level: "easy", format: "extended", tasks: { 5: [0, 2], 8: [0, 2] } },
    { id: "mixed", title: "Смешанные типажи", level: "medium", format: "extended", tasks: { 5: [1, 2], 8: [1, 2] } },
    { id: "advanced", title: "Сложные типажи", level: "hard", format: "extended", tasks: { 5: [1, 2], 8: [1, 2] } },
];

const totalTasks = variant => Object.values(variant.tasks).reduce((sum, indexes) => sum + indexes.length, 0);
const plural = (n, forms) => forms[n % 100 >= 11 && n % 100 <= 14 ? 2 : n % 10 === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 ? 1 : 2];

function element(tag, content, className) {
    const item = document.createElement(tag);
    if (content) item.textContent = content;
    if (className) item.className = className;
    return item;
}

function scoreAnswer(task, value, maxPoints) {
    if (checkTaskAnswer(task, value)) return maxPoints;
    if (maxPoints === 1) return 0;

    const input = value.trim().split(/\s+/);
    const [first, second] = task.answer.split(" ");
    const [a, b] = input;
    return input.length <= 2 && (a === first || b === second || (a === second && b === first)) ? 1 : 0;
}

export function createExams(catalog, root = document) {
    const byId = id => root.querySelector(`#${id}`);
    const formatButtons = [...root.querySelectorAll("[data-format]")];
    const filters = [...root.querySelectorAll("[data-level]")];
    const dialog = byId("exam-problem");
    const answerForm = byId("exam-answer-form");
    const feedback = byId("exam-feedback");
    const scores = new Map();
    const variants = [{
        id: "demo", title: "Полный пробник ЕГЭ 2027", format: "ege",
        tasks: Object.fromEntries(Object.entries(catalog).map(([number, entry]) => [number, [entry.tasks.indexOf(entry.examTask)]])),
    }, ...shortVariants];
    let activeProblem = null;

    let format = "ege";
    let level = "all";

    function renderLists() {
        const list = byId("exam-results");
        byId("exam-levels").hidden = format === "ege";
        const matches = variants.filter(item => item.format === format && (format === "ege" || level === "all" || item.level === level));
        list.replaceChildren();

        for (const variant of matches) {
            const tasks = totalTasks(variant);
            const marks = [...(scores.get(variant.id)?.values() ?? [])];
            const points = marks.reduce((sum, mark) => sum + mark.points, 0);
            const progress = marks.filter(mark => mark.points === mark.maxPoints).length;
            const questions = Object.keys(variant.tasks).length;
            const questionLabel = plural(questions, ["задание", "задания", "заданий"]);
            const meta = variant.format !== "extended"
                ? `${questions} ${questionLabel}`
                : `${questions} ${questionLabel} · ${tasks} ${plural(tasks, ["задача", "задачи", "задач"])}`;
            const link = element("a", "", "exam-link");
            link.href = `#exam-${variant.id}`;
            const copy = element("div", "", "exam-copy");
            const detail = variant.format === "ege"
                ? `${meta} · ${points}/29 баллов`
                : progress ? `${meta} · решено ${progress}/${tasks}` : meta;
            copy.append(element("strong", variant.title), element("small", detail));
            link.append(copy);
            if (variant.level) link.append(element("span", levels[variant.level], "exam-difficulty"));
            list.append(link);
        }

    }

    for (const button of formatButtons) {
        button.addEventListener("click", () => {
            format = button.dataset.format;
            for (const item of formatButtons) item.setAttribute("aria-pressed", String(item === button));
            renderLists();
        });
    }

    for (const button of filters) {
        button.addEventListener("click", () => {
            level = button.dataset.level;
            for (const filter of filters) filter.setAttribute("aria-pressed", String(filter === button));
            renderLists();
        });
    }

    renderLists();

    function show(variant, focus = true) {
        const title = byId("exam-title");
        title.textContent = variant.title;
        const fullExam = variant.format === "ege";
        byId("exam-summary").textContent = fullExam
            ? "Авторский вариант по формату ЕГЭ 2027 · 235 минут"
            : `${levels[variant.level]} · ${formats[variant.format]} · тренировочный вариант`;
        const marks = scores.get(variant.id) ?? new Map();
        const points = [...marks.values()].reduce((sum, mark) => sum + mark.points, 0);
        const bar = byId("exam-progress-bar");
        byId("exam-progress-label").textContent = fullExam
            ? `Первичные баллы: ${points} из 29`
            : `Решено ${points} из ${totalTasks(variant)}`;
        bar.setAttribute("aria-label", fullExam ? "Первичные баллы" : "Решено задач");
        bar.max = fullExam ? 29 : totalTasks(variant);
        bar.value = points;

        const list = byId("exam-problems");
        list.replaceChildren();
        for (const [number, indexes] of Object.entries(variant.tasks)) {
            const entry = catalog[number];
            const section = element("section", "", "panel exam-question");
            section.append(element("h2", `№${number} · ${entry.title}`));
            for (const index of indexes) {
                const task = entry.tasks[index];
                const key = `${number}-${index}`;
                const button = element("button", "", "exam-task");
                button.type = "button";
                button.dataset.problem = key;
                const maxPoints = fullExam && Number(number) >= 26 ? 2 : 1;
                const mark = marks.get(key)?.points ?? 0;
                const status = mark === maxPoints ? "Решено" : mark ? `${mark}/${maxPoints} балла` : task.type;
                button.append(element("strong", task.title), element("small", status));
                button.addEventListener("click", () => {
                    const answer = configureTaskInput(answerForm, task);
                    activeProblem = { variant, key, task, maxPoints, answer };
                    feedback.textContent = "";
                    byId("exam-problem-title").textContent = task.title;
                    byId("exam-problem-text").textContent = task.text;
                    configureTaskFile(byId("exam-problem-file"), task.file);
                    dialog.showModal();
                });
                section.append(button);
            }
            list.append(section);
        }
        if (focus) title.focus();
    }

    dialog.addEventListener("close", () => {
        if (!activeProblem) return;
        const { variant, key } = activeProblem;
        activeProblem = null;
        if (location.hash === `#exam-${variant.id}`) root.querySelector(`[data-problem="${key}"]`)?.focus();
    });

    answerForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!activeProblem) return;
        const { variant, key, task, maxPoints, answer } = activeProblem;
        const points = scoreAnswer(task, answer.value, maxPoints);
        if (!points) {
            feedback.textContent = "Пока неверно. Попробуй ещё раз.";
            return;
        }

        const marks = scores.get(variant.id) ?? new Map();
        const previous = marks.get(key)?.points ?? 0;
        marks.set(key, { points: Math.max(previous, points), maxPoints });
        scores.set(variant.id, marks);
        feedback.textContent = points === maxPoints ? "Верно!" : "Ответ засчитан частично: 1 из 2 баллов.";
        show(variant, false);
        renderLists();
    });

    return {
        show,
        fromHash: hash => variants.find(variant => `#exam-${variant.id}` === hash),
        closeProblem: () => { if (dialog.open) dialog.close(); },
    };
}
