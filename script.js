/* =================================
   1. CONFIGURAÇÕES INICIAIS
================================= */

// Ano atual do acompanhamento
const currentYear = new Date().getFullYear();

// Chave usada para guardar os treinos no navegador
const STORAGE_KEY = "gym-tracker-workouts";

// Carrega os treinos salvos (ou começa com uma lista vazia)
function loadWorkouts() {

    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        console.error("Erro ao carregar os treinos:", error);
        // Guarda uma cópia do conteúdo com problema antes que ele seja sobrescrito
        try {
            localStorage.setItem(STORAGE_KEY + "-backup", localStorage.getItem(STORAGE_KEY));
        } catch (backupError) {
            console.error(backupError);
        }
        return [];
    }

}

function saveWorkouts() {

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
        return true;
    } catch (error) {
        console.error("Erro ao salvar os treinos:", error);
        return false;
    }

}

let workouts = loadWorkouts();
let editingWorkoutId = null;

// Biblioteca de exercícios populares
const exercisesByGroup = {
    "Peito": ["Supino reto", "Supino inclinado", "Crucifixo", "Crossover", "Flexão de braço"],
    "Costas": ["Puxada alta", "Remada baixa", "Remada curvada", "Pulldown", "Barra fixa"],
    "Ombros": ["Desenvolvimento", "Elevação lateral", "Elevação frontal", "Crucifixo inverso"],
    "Bíceps": ["Rosca direta", "Rosca alternada", "Rosca martelo", "Rosca Scott"],
    "Tríceps": ["Tríceps corda", "Tríceps francês", "Tríceps testa", "Tríceps pulley"],
    "Quadríceps": ["Agachamento", "Leg press", "Cadeira extensora", "Agachamento hack"],
    "Posterior": ["Mesa flexora", "Cadeira flexora", "Stiff", "Levantamento terra"],
    "Glúteos": ["Elevação pélvica", "Cadeira abdutora", "Coice na polia"],
    "Panturrilha": ["Panturrilha em pé", "Panturrilha sentado"],
    "Abdômen": ["Abdominal supra", "Abdominal infra", "Prancha"]
};


// =================================
// 2. ELEMENTOS DO HTML
// =================================

const workoutForm = document.getElementById("workout-form");
const workoutDate = document.getElementById("workout-date");
const muscleGroup = document.getElementById("muscle-group");
const workoutNotes = document.getElementById("workout-notes");
const exerciseList = document.getElementById("exercise-list");
const addExerciseButton = document.getElementById("add-exercise");
const historyList = document.getElementById("history-list");
const formTitle = document.querySelector("#workout-registration h2");
const submitButton = workoutForm.querySelector('button[type="submit"]');

// Botão "Cancelar edição" (só aparece durante a edição)
const cancelEditButton = document.createElement("button");
cancelEditButton.type = "button";
cancelEditButton.classList.add("cancel-edit");
cancelEditButton.textContent = "Cancelar edição";
cancelEditButton.hidden = true;
workoutForm.appendChild(cancelEditButton);


// =================================
// JANELA DE MENSAGENS
// =================================

const messageDialog = document.createElement("dialog");
messageDialog.classList.add("message-dialog");
messageDialog.innerHTML = `
    <form method="dialog">
        <p></p>
        <div class="dialog-actions">
            <button value="cancel" class="dialog-cancel">Cancelar</button>
            <button value="ok" class="dialog-ok">OK</button>
        </div>
    </form>
`;
document.body.appendChild(messageDialog);

// Abre a janela e responde true se o botão principal for clicado
function openDialog(message, okText, canCancel) {

    messageDialog.querySelector("p").textContent = message;
    messageDialog.querySelector(".dialog-ok").textContent = okText;
    messageDialog.querySelector(".dialog-cancel").hidden = !canCancel;
    messageDialog.returnValue = "";
    messageDialog.showModal();

    // Na confirmação, o foco começa em "Cancelar" para evitar exclusões sem querer
    messageDialog.querySelector(canCancel ? ".dialog-cancel" : ".dialog-ok").focus();

    return new Promise(function (resolve) {
        messageDialog.addEventListener("close", function () {
            resolve(messageDialog.returnValue === "ok");
        }, { once: true });
    });

}

function showMessage(message) {
    return openDialog(message, "OK", false);
}

function askConfirm(message, okText) {
    return openDialog(message, okText, true);
}


// =================================
// 3. CONFIGURAÇÃO DA DATA
// =================================

function getToday() {

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

workoutDate.value = getToday();


// =================================
// 4. ADICIONAR EXERCÍCIOS
// =================================

// Se receber um exercício, preenche os campos (usado na edição)
function addExercise(exercise) {

    const exerciseItem = document.createElement("div");

    exerciseItem.classList.add("exercise-item");

    exerciseItem.innerHTML = `
        <div class="form-group">
            <label>Exercício</label>
            <input type="text" class="exercise-name" list="popular-exercises"
                placeholder="Ex: Supino reto" required>
        </div>

        <div class="form-group">
            <label>Séries</label>
            <input type="number" class="exercise-sets" min="1" placeholder="Ex: 4" required>
        </div>

        <div class="form-group">
            <label>Repetições</label>
            <input type="number" class="exercise-reps" min="1" placeholder="Ex: 12" required>
        </div>

        <div class="form-group">
            <label>Carga (kg)</label>
            <input type="number" class="exercise-weight" min="0" step="0.5"
                placeholder="Ex: 20" required>
        </div>

        <button type="button" class="remove-exercise">Remover</button>
    `;

    if (exercise) {
        exerciseItem.querySelector(".exercise-name").value = exercise.name;
        exerciseItem.querySelector(".exercise-sets").value = exercise.sets;
        exerciseItem.querySelector(".exercise-reps").value = exercise.reps;
        exerciseItem.querySelector(".exercise-weight").value = exercise.weight;
    }

    exerciseList.appendChild(exerciseItem);
}


// Criar o primeiro exercício automaticamente
addExercise();


// Botão para adicionar exercícios
addExerciseButton.addEventListener("click", function () {
    addExercise();
});


// =================================
// 5. REMOVER EXERCÍCIOS
// =================================

exerciseList.addEventListener("click", function (event) {

    if (event.target.classList.contains("remove-exercise")) {
        event.target.closest(".exercise-item").remove();
    }

});


// =================================
// 6. SUGESTÕES DE EXERCÍCIOS
// =================================

const datalist = document.createElement("datalist");

datalist.id = "popular-exercises";

document.body.appendChild(datalist);


function updateExerciseSuggestions() {

    const exercises = exercisesByGroup[muscleGroup.value] || [];

    datalist.innerHTML = "";

    syncCards();
    syncCalendar();

    exercises.forEach(function (exercise) {
        const option = document.createElement("option");
        option.value = exercise;
        datalist.appendChild(option);
    });

}


// Atualizar sugestões quando mudar o grupo muscular
muscleGroup.addEventListener("change", updateExerciseSuggestions);


// =================================
// 7. EDITAR UM TREINO
// =================================

function startEdit(id) {

    const workout = workouts.find(function (item) {
        return item.id === id;
    });

    if (!workout) return;

    editingWorkoutId = id;

    // Preencher o formulário com os dados salvos
    workoutDate.value = workout.date;
    muscleGroup.value = workout.group;
    workoutNotes.value = workout.notes;

    exerciseList.innerHTML = "";
    workout.exercises.forEach(addExercise);

    updateExerciseSuggestions();

    formTitle.textContent = "Editar treino";
    submitButton.textContent = "Salvar alterações";
    cancelEditButton.hidden = false;

    workoutForm.scrollIntoView({ behavior: "smooth" });

}


// Volta o formulário ao estado de novo registro
function resetForm() {

    editingWorkoutId = null;

    workoutForm.reset();
    workoutDate.value = getToday();

    exerciseList.innerHTML = "";
    addExercise();

    updateExerciseSuggestions();

    formTitle.textContent = "Registrar treino";
    submitButton.textContent = "Salvar treino";
    cancelEditButton.hidden = true;

}


cancelEditButton.addEventListener("click", resetForm);


async function deleteWorkout(id) {

    const workout = workouts.find(function (item) {
        return item.id === id;
    });

    if (!workout) return;

    const date = workout.date.split("-").reverse().join("/");

    if (!(await askConfirm(`Excluir o treino de ${workout.group} do dia ${date}? Não dá para desfazer.`, "Excluir"))) {
        return;
    }

    workouts = workouts.filter(function (item) {
        return item.id !== id;
    });

    if (!saveWorkouts()) {
        showMessage("Não foi possível salvar a exclusão no navegador.");
    }

    // Se o treino excluído estava em edição, limpa o formulário
    if (editingWorkoutId === id) {
        resetForm();
    }

    updateDashboard();
    renderHistory();
    updateChartOptions();
    renderCalendar();

}


// Cliques nos botões do histórico
historyList.addEventListener("click", function (event) {

    if (event.target.classList.contains("edit-workout")) {
        startEdit(Number(event.target.dataset.id));
    }

    if (event.target.classList.contains("delete-workout")) {
        deleteWorkout(Number(event.target.dataset.id));
    }

});


// =================================
// 8. REGISTRAR OU ATUALIZAR UM TREINO
// =================================

workoutForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const date = workoutDate.value;
    const group = muscleGroup.value;
    const notes = workoutNotes.value;

    if (!group) {
        showMessage("Escolha um grupo muscular.");
        return;
    }

    // Validar o ano
    if (Number(date.slice(0, 4)) !== currentYear) {
        showMessage(`Você está registrando treinos de ${currentYear}.`);
        return;
    }

    // Impedir datas futuras
    if (date > getToday()) {
        showMessage("Não é possível registrar um treino futuro.");
        return;
    }

    // Capturar todos os exercícios
    const exerciseItems = document.querySelectorAll(".exercise-item");

    if (exerciseItems.length === 0) {
        showMessage("Adicione pelo menos um exercício.");
        return;
    }

    const exercises = [];

    for (const item of exerciseItems) {

        const name = item.querySelector(".exercise-name").value.trim();
        const sets = Number(item.querySelector(".exercise-sets").value);
        const reps = Number(item.querySelector(".exercise-reps").value);
        const weight = Number(item.querySelector(".exercise-weight").value);

        if (!name || sets < 1 || reps < 1 || weight < 0 ||
            !Number.isInteger(sets) || !Number.isInteger(reps) ||
            !Number.isFinite(weight)) {

            showMessage("Verifique os dados dos exercícios.");
            return;

        }

        exercises.push({ name: name, sets: sets, reps: reps, weight: weight });

    }

    const isEditing = editingWorkoutId !== null;

    // Na edição, o treino mantém o mesmo id
    const workout = {
        id: isEditing ? editingWorkoutId : Date.now(),
        date: date,
        group: group,
        exercises: exercises,
        notes: notes
    };

    if (isEditing) {
        workouts = workouts.map(function (item) {
            return item.id === editingWorkoutId ? workout : item;
        });
    } else {
        workouts.push(workout);
    }

    const saved = saveWorkouts();

    updateDashboard();
    renderHistory();
    updateChartOptions();
    resetForm();

    if (!saved) {
        showMessage("Não foi possível salvar no navegador. O treino será perdido ao recarregar a página.");
        return;
    }

    showMessage(isEditing ? "Treino atualizado com sucesso!" : "Treino registrado com sucesso!");

});


// =================================
// 9. ATUALIZAR ESTATÍSTICAS
// =================================

function updateDashboard() {

    const yearWorkouts = workouts.filter(function (workout) {
        return Number(workout.date.slice(0, 4)) === currentYear;
    });

    // Total de treinos
    document.getElementById("total-workouts").textContent = yearWorkouts.length;

    // Treinos do mês atual
    const currentMonth = getToday().slice(0, 7);

    const monthlyWorkouts = yearWorkouts.filter(function (workout) {
        return workout.date.startsWith(currentMonth);
    });

    document.getElementById("monthly-workouts").textContent = monthlyWorkouts.length;

    // Contabilizar grupos musculares
    const muscleCounts = {};

    yearWorkouts.forEach(function (workout) {
        muscleCounts[workout.group] = (muscleCounts[workout.group] || 0) + 1;
    });

    // Encontrar grupo mais treinado
    const topMuscle = Object.entries(muscleCounts)
        .sort(function (a, b) {
            return b[1] - a[1];
        })[0];

    document.getElementById("top-muscle").textContent = topMuscle ? topMuscle[0] : "-";

}


// =================================
// 10. MOSTRAR HISTÓRICO
// =================================

function renderHistory() {

    historyList.innerHTML = "";

    const yearWorkouts = workouts
        .filter(function (workout) {
            return Number(workout.date.slice(0, 4)) === currentYear;
        })
        .sort(function (a, b) {
            return b.date.localeCompare(a.date);
        });

    if (yearWorkouts.length === 0) {
        historyList.textContent = "Nenhum treino registrado ainda.";
        return;
    }

    yearWorkouts.forEach(function (workout) {

        const card = document.createElement("article");
        card.classList.add("workout-card");

        const title = document.createElement("h3");
        title.textContent =
            `${workout.group} - ${workout.date.split("-").reverse().join("/")}`;

        const exerciseContainer = document.createElement("ul");

        workout.exercises.forEach(function (exercise) {
            const item = document.createElement("li");
            item.textContent =
                `${exercise.name} | ${exercise.sets} séries | ` +
                `${exercise.reps} repetições | ${exercise.weight} kg`;
            exerciseContainer.appendChild(item);
        });

        card.appendChild(title);
        card.appendChild(exerciseContainer);

        if (workout.notes) {
            const notes = document.createElement("p");
            notes.textContent = `Observações: ${workout.notes}`;
            card.appendChild(notes);
        }

        // Botão de edição
        const actions = document.createElement("div");
        actions.classList.add("history-actions");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.classList.add("edit-workout");
        editButton.textContent = "Editar";
        editButton.dataset.id = workout.id;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.classList.add("delete-workout");
        deleteButton.textContent = "Excluir";
        deleteButton.dataset.id = workout.id;

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);
        card.appendChild(actions);

        historyList.appendChild(card);

    });

}


// =================================
// GRÁFICO DE EVOLUÇÃO
// =================================

// A seção é criada aqui, antes do histórico
const chartSection = document.createElement("section");
chartSection.innerHTML = `
    <h2>Evolução de carga</h2>
    <div class="chart-box">
        <select aria-label="Exercício do gráfico"></select>
        <div class="chart-area"></div>
        <p class="chart-summary"></p>
    </div>
`;
document.getElementById("workout-history").before(chartSection);

const chartSelect = chartSection.querySelector("select");
const chartArea = chartSection.querySelector(".chart-area");
const chartSummary = chartSection.querySelector(".chart-summary");

chartSelect.addEventListener("change", renderChart);

// Ignora maiúsculas e espaços ao comparar nomes
function exerciseKey(name) {
    return name.trim().toLowerCase();
}

// Atualiza a lista de exercícios do gráfico, mantendo a escolha atual
function updateChartOptions() {
    const selected = chartSelect.value;
    const names = new Map();

    workouts
        .filter(w => Number(w.date.slice(0, 4)) === currentYear)
        .forEach(w => w.exercises.forEach(e => names.set(exerciseKey(e.name), e.name)));

    chartSelect.innerHTML = "";
    names.forEach((name, key) => chartSelect.add(new Option(name, key)));

    if (names.has(selected)) chartSelect.value = selected;
    chartSelect.hidden = names.size === 0;
    renderChart();
}

// Desenha a maior carga de cada dia para o exercício escolhido
function renderChart() {
    const byDate = {};

    workouts
        .filter(w => Number(w.date.slice(0, 4)) === currentYear)
        .forEach(w => w.exercises
            .filter(e => exerciseKey(e.name) === chartSelect.value)
            .forEach(e => byDate[w.date] = Math.max(byDate[w.date] || 0, e.weight)));

    const dates = Object.keys(byDate).sort();

    if (dates.length === 0) {
        chartArea.innerHTML = "";
        chartSummary.textContent = "Registre um treino para ver sua evolução.";
        return;
    }

    const values = dates.map(d => byDate[d]);
    const max = Math.max(...values) * 1.15 || 1;
    const time = d => new Date(d).getTime();
    const span = time(dates[dates.length - 1]) - time(dates[0]);
    const x = d => span ? 50 + (time(d) - time(dates[0])) / span * 520 : 310;
    const y = v => 210 - v / max * 190;
    const label = d => d.slice(8) + "/" + d.slice(5, 7);

    const grid = [0, max / 2, max].map(v => `
        <line x1="45" x2="580" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)"/>
        <text x="38" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`).join("");

    const points = dates.map(d => `${x(d)},${y(byDate[d])}`).join(" ");

    const dots = dates.map(d => `
        <circle cx="${x(d)}" cy="${y(byDate[d])}" r="5" fill="var(--primary)">
            <title>${label(d)}: ${byDate[d]} kg</title>
        </circle>`).join("");

    const ends = [...new Set([dates[0], dates[dates.length - 1]])].map(d =>
        `<text x="${x(d)}" y="232" text-anchor="middle">${label(d)}</text>`).join("");

    chartArea.innerHTML = `
        <svg viewBox="0 0 600 240" role="img" aria-label="Carga em kg por data">
            ${grid}
            <polyline points="${points}" fill="none" stroke="var(--primary)" stroke-width="3"/>
            ${dots}${ends}
        </svg>`;

    const diff = values[values.length - 1] - values[0];

    chartSummary.textContent = dates.length === 1
        ? `Carga registrada: ${values[0]} kg. Treine em outro dia para comparar.`
        : `De ${values[0]} kg para ${values[values.length - 1]} kg (${diff > 0 ? "+" : ""}${diff} kg).`;
}


// =================================
// CARTAS DOS GRUPOS MUSCULARES
// =================================

// Partes do corpo destacadas: [x, y, largura, altura]
const muscleAreas = {
    "Peito": [[34,35,15,14],[51,35,15,14]],
    "Costas": [[34,35,32,30]],
    "Ombros": [[22,32,12,13],[66,32,12,13]],
    "Bíceps": [[20,46,11,20],[69,46,11,20]],
    "Tríceps": [[20,46,11,20],[69,46,11,20]],
    "Quadríceps": [[35,89,14,36],[51,89,14,36]],
    "Posterior": [[35,93,14,32],[51,93,14,32]],
    "Glúteos": [[35,77,14,15],[51,77,14,15]],
    "Panturrilha": [[36,129,12,28],[52,129,12,28]],
    "Abdômen": [[39,51,22,26]]
};
const backGroups = ["Costas", "Tríceps", "Posterior", "Glúteos", "Panturrilha"];

// Silhueta base do corpo
const bodyShape = [
    [34,33,32,46], [21,33,11,35], [68,33,11,35], [19,69,10,28], [71,69,10,28],
    [35,80,14,47], [51,80,14,47], [36,128,12,38], [52,128,12,38]
];

function drawRects(list, color) {
    return list.map(([x, y, w, h]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${color}"/>`).join("");
}

const picker = document.createElement("div");
picker.classList.add("muscle-picker");
picker.innerHTML = `
    <button type="button" class="picker-arrow" data-step="-1" aria-label="Carta anterior">‹</button>
    <div class="muscle-track"></div>
    <button type="button" class="picker-arrow" data-step="1" aria-label="Próxima carta">›</button>
`;
const muscleTrack = picker.querySelector(".muscle-track");

// Fotos das cartas (ajuste aqui se o nome ou a extensão forem diferentes)
const muscleImages = {
    "Peito": "img/peito.jpg",
    "Costas": "img/costas.jpg",
    "Ombros": "img/ombros.jpg",
    "Bíceps": "img/biceps.jpg",
    "Tríceps": "img/triceps.jpg",
    "Quadríceps": "img/quadriceps.jpg",
    "Posterior": "img/posterior.jpg",
    "Glúteos": "img/gluteos.jpg",
    "Panturrilha": "img/panturrilha.jpg",
    "Abdômen": "img/abdomen.jpg"
};

Object.keys(muscleAreas).forEach(function (group) {
    const card = document.createElement("button");
    card.type = "button";
    card.classList.add("muscle-card");
    card.dataset.group = group;
    card.setAttribute("aria-pressed", "false");
    card.innerHTML = `
        <svg viewBox="0 0 100 170" aria-hidden="true">
            <circle cx="50" cy="17" r="12" fill="#4a4a4a"/>
            ${drawRects(bodyShape, "#4a4a4a")}
            ${drawRects(muscleAreas[group], "var(--primary)")}
        </svg>
        <strong>${group}</strong>
        <small>${backGroups.includes(group) ? "Costas do corpo" : "Frente do corpo"}</small>
    `;
    // Troca o desenho pela foto; se a foto não carregar, o desenho continua
    const photo = new Image();
    photo.alt = "";
    photo.onload = function () {
        card.querySelector("svg").replaceWith(photo);
    };
    // Se o .jpg não existir, tenta os outros formatos
    const basePath = muscleImages[group].replace(/\.\w+$/, "");
    const extensions = ["jpg", "png", "jpeg", "webp"];
    let attempt = 0;
    photo.onerror = function () {
        attempt++;
        if (attempt < extensions.length) {
            photo.src = `${basePath}.${extensions[attempt]}`;
        }
    };
    photo.src = `${basePath}.${extensions[0]}`;

    muscleTrack.appendChild(card);
});

// As cartas substituem a lista suspensa, que continua guardando o valor
muscleGroup.hidden = true;
muscleGroup.required = false;
muscleGroup.after(picker);

function syncCards() {
    muscleTrack.querySelectorAll(".muscle-card").forEach(function (card) {
        const selected = card.dataset.group === muscleGroup.value;
        card.setAttribute("aria-pressed", String(selected));
        if (selected || (!muscleGroup.value && card === muscleTrack.firstElementChild)) {
            muscleTrack.scrollTo({
                left: card.offsetLeft - (muscleTrack.clientWidth - card.offsetWidth) / 2,
                behavior: "smooth"
            });
        }
    });
}

picker.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.group) {
        muscleGroup.value = button.dataset.group;
        updateExerciseSuggestions();
    } else {
        const cardWidth = muscleTrack.firstElementChild.offsetWidth + 12;
        muscleTrack.scrollBy({ left: Number(button.dataset.step) * cardWidth, behavior: "smooth" });
    }
});


// =================================
// CALENDÁRIO DO TREINO
// =================================

const calendar = document.createElement("div");
calendar.classList.add("calendar");
workoutDate.hidden = true;
workoutDate.after(calendar);

// Mês exibido no calendário (0 = janeiro)
let calendarMonth = new Date().getMonth();

function toDateValue(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

function renderCalendar() {
    const today = getToday();
    const selected = workoutDate.value;
    const first = new Date(currentYear, calendarMonth, 1);
    const totalDays = new Date(currentYear, calendarMonth + 1, 0).getDate();
    const monthName = first.toLocaleDateString("pt-BR", { month: "long" });

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = toDateValue(yesterdayDate);

    let days = "<span></span>".repeat(first.getDay());

    for (let day = 1; day <= totalDays; day++) {
        const value = toDateValue(new Date(currentYear, calendarMonth, day));
        const trained = workouts.some(w => w.date === value);

        days += `<button type="button" data-date="${value}"
            class="day${trained ? " trained" : ""}${value === today ? " today" : ""}"
            aria-pressed="${value === selected}"
            aria-label="${day} de ${monthName}${trained ? ", com treino" : ""}"
            ${value > today ? "disabled" : ""}>${day}</button>`;
    }

    const fullDate = new Date(selected + "T12:00:00").toLocaleDateString("pt-BR",
        { weekday: "long", day: "numeric", month: "long" });

    // Ontem só aparece se for do ano atual (em 1º de janeiro não é)
    const yesterdayButton = yesterday.startsWith(String(currentYear))
        ? `<button type="button" data-date="${yesterday}">Ontem</button>` : "";

    calendar.innerHTML = `
        <p class="calendar-selected">${fullDate}</p>
        <div class="calendar-shortcuts">
            <button type="button" data-date="${today}">Hoje</button>
            ${yesterdayButton}
        </div>
        <div class="calendar-header">
            <button type="button" data-month="-1" aria-label="Mês anterior"
                ${calendarMonth === 0 ? "disabled" : ""}>‹</button>
            <strong>${monthName} ${currentYear}</strong>
            <button type="button" data-month="1" aria-label="Próximo mês"
                ${calendarMonth >= new Date().getMonth() ? "disabled" : ""}>›</button>
        </div>
        <div class="calendar-grid">
            ${["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(d => `<small>${d}</small>`).join("")}
            ${days}
        </div>
    `;
}

// Mostra o mês da data selecionada
function syncCalendar() {
    calendarMonth = Number(workoutDate.value.slice(5, 7)) - 1;
    renderCalendar();
}

calendar.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.date) {
        workoutDate.value = button.dataset.date;
        syncCalendar();
    } else {
        calendarMonth += Number(button.dataset.month);
        renderCalendar();
    }
});

syncCalendar();


// =================================
// 11. INICIALIZAÇÃO
// =================================

updateDashboard();
renderHistory();
updateChartOptions();


// =================================
// RASTRO DO MOUSE (apague este bloco para desativar)
// =================================

if (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

    let lastDot = 0;

    document.addEventListener("pointermove", function (event) {

        // No máximo um ponto a cada 25 ms
        if (event.pointerType !== "mouse" || event.timeStamp - lastDot < 25) return;
        lastDot = event.timeStamp;

        const dot = document.createElement("span");
        dot.classList.add("mouse-trail");
        dot.style.left = `${event.clientX}px`;
        dot.style.top = `${event.clientY}px`;
        document.body.appendChild(dot);

        // Cada ponto encolhe, some e é removido da página
        dot.animate(
            [{ opacity: 0.45, scale: 1 }, { opacity: 0, scale: 0.2 }],
            { duration: 450, easing: "ease-out" }
        ).onfinish = () => dot.remove();

    });

}