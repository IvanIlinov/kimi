const normalize = value => value.trim().toLowerCase().replace(/\s+/g, " ");

export function checkTaskAnswer(task, value) {
    const actual = normalize(value);
    const expected = normalize(task.answer);
    return task.encoding
        ? /^[0-9]+$/.test(actual) && Number(actual) === Number(expected)
        : actual === expected;
}

export function configureTaskInput(form, task) {
    const single = form.querySelector("input");
    const rows = form.querySelector("textarea");
    const multiline = task.answer.includes("\n");
    single.hidden = single.disabled = multiline;
    rows.hidden = rows.disabled = !multiline;
    const input = multiline ? rows : single;
    input.value = "";
    input.required = true;
    form.querySelector("label").htmlFor = input.id;
    const numeric = /^\d+$/.test(task.answer);
    input.inputMode = numeric ? "numeric" : "text";
    input.placeholder = multiline ? "Одна пара на строку" : numeric ? "Введи число" : "Введи ответ";
    return input;
}

export function configureTaskFile(link, file) {
    link.hidden = !file;
    if (file) {
        link.href = file.url;
        link.download = file.name;
        link.textContent = `Скачать ${file.name}`;
    } else {
        link.removeAttribute("href");
        link.removeAttribute("download");
        link.textContent = "";
    }
}
