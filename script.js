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

    showPage("registrar");
    history.replaceState(null, "", "#registrar");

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


// =================================
// SUGESTÃO DE TREINO
// =================================

// Para mudar a intensidade, altere estes números
const intensityLevels = {
    leve: { exercises: 3, sets: 2, minReps: 12, maxReps: 15, rest: "60 s", percent: 0.55 },
    moderado: { exercises: 4, sets: 3, minReps: 10, maxReps: 12, rest: "75 s", percent: 0.62 },
    intenso: { exercises: 5, sets: 4, minReps: 8, maxReps: 10, rest: "90 s", percent: 0.70 }
};

const suggestionSection = document.createElement("section");
suggestionSection.innerHTML = `
    <h2>Sugestão de treino</h2>
    <form class="suggestion-form">
        <div class="form-group"><label for="s-group">Grupo muscular</label>
            <select id="s-group"></select></div>
        <div class="form-group"><label for="s-level">Intensidade</label>
            <select id="s-level">
                <option value="leve">Leve (iniciante)</option>
                <option value="moderado">Moderado</option>
                <option value="intenso">Intenso</option>
            </select></div>
        <div class="form-group"><label for="s-weight">Seu peso (kg)</label>
            <input type="number" id="s-weight" min="30" max="300" step="0.1" required></div>
        <div class="form-group"><label for="s-height">Sua altura (cm)</label>
            <input type="number" id="s-height" min="120" max="230" required></div>
        <button type="submit">Sugerir treino</button>
    </form>
    <div class="chart-box suggestion-result" hidden></div>
`;
document.querySelector("main").appendChild(suggestionSection);

const suggestionForm = suggestionSection.querySelector("form");
const suggestionResult = suggestionSection.querySelector(".suggestion-result");
const suggestionGroup = suggestionSection.querySelector("#s-group");
Object.keys(exercisesByGroup).forEach(group => suggestionGroup.add(new Option(group, group)));

let suggestion = null;

// Faixas de IMC para adultos
function describeBmi(bmi) {
    if (bmi < 18.5) return ["abaixo do peso", "Priorize a técnica e aumente a carga aos poucos."];
    if (bmi < 25) return ["peso normal", "Aumente a carga quando completar todas as repetições com boa técnica."];
    if (bmi < 30) return ["sobrepeso", "Comece com cargas confortáveis e respeite o descanso."];
    return ["obesidade", "Prefira movimentos estáveis e com pouco impacto, com acompanhamento."];
}

// Carga sugerida a partir dos treinos dos últimos 60 dias (null = sem base)
function suggestLoad(name, level) {
    const limit = new Date();
    limit.setDate(limit.getDate() - 60);
    const since = toDateValue(limit);

    let bestMax = 0;
    let heaviest = 0;

    workouts.filter(w => w.date >= since).forEach(w => w.exercises
        .filter(e => exerciseKey(e.name) === exerciseKey(name) && e.weight > 0)
        .forEach(function (e) {
            // Fórmula de Epley: estima a carga máxima para 1 repetição
            const estimate = e.weight * (1 + Math.min(e.reps, 12) / 30);
            bestMax = Math.max(bestMax, estimate);
            heaviest = Math.max(heaviest, e.weight);
        }));

    if (!bestMax) return null;

    // Nunca passa da maior carga já usada e arredonda para baixo (0,5 kg)
    const load = Math.min(bestMax * level.percent, heaviest);
    return Math.floor(load * 2) / 2;
}

// Cargas iniciais para quem ainda não tem histórico: [kg no formulário, orientação]
// Valores propositalmente baixos. Peça ao professor da academia para revisar.
const startLoads = {
    "Supino reto": [4, "halteres de 4 kg em cada mão"],
    "Supino inclinado": [4, "halteres de 4 kg em cada mão"],
    "Crucifixo": [2, "halteres de 2 kg em cada mão"],
    "Desenvolvimento": [3, "halteres de 3 kg em cada mão"],
    "Elevação lateral": [1, "halteres de 1 kg em cada mão"],
    "Elevação frontal": [1, "halteres de 1 kg em cada mão"],
    "Crucifixo inverso": [1, "halteres de 1 kg em cada mão"],
    "Rosca alternada": [3, "halteres de 3 kg em cada mão"],
    "Rosca martelo": [3, "halteres de 3 kg em cada mão"],
    "Tríceps francês": [3, "um halter de 3 kg"],
    "Rosca direta": ["", "barra leve, sem anilhas"],
    "Agachamento": [0, "só o peso do corpo"],
    "Flexão de braço": [0, "peso do corpo, com os joelhos no chão se precisar"],
    "Abdominal supra": [0, "peso do corpo"],
    "Abdominal infra": [0, "peso do corpo"],
    "Prancha": [0, "peso do corpo"],
    "Panturrilha em pé": [0, "peso do corpo"],
    "Stiff": ["", "bastão, para aprender o movimento com o professor"],
    "Levantamento terra": ["", "bastão, para aprender o movimento com o professor"],
    "Remada curvada": ["", "bastão, para aprender o movimento com o professor"]
};

// Aparelhos e exercícios fora da lista
const defaultStart = ["", "a menor carga do aparelho"];

suggestionForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const group = suggestionGroup.value;
    const levelName = suggestionSection.querySelector("#s-level").value;
    // Aluno sem histórico no grupo recebe um aviso nos níveis mais fortes
    const isNew = !exercisesByGroup[group].some(n => suggestLoad(n, intensityLevels.leve) !== null
        || workouts.some(w => w.exercises.some(e => exerciseKey(e.name) === exerciseKey(n))));
    const level = intensityLevels[levelName];
    const weight = Number(suggestionSection.querySelector("#s-weight").value);
    const height = Number(suggestionSection.querySelector("#s-height").value) / 100;
    const bmi = weight / (height * height);
    const [category, tip] = describeBmi(bmi);
    const names = exercisesByGroup[group].slice(0, level.exercises);

    suggestion = { group, level, names };

    const items = names.map(function (name) {
        const reps = name === "Prancha" ? "20 a 30 s" : `${level.minReps} a ${level.maxReps} repetições`;
        const suggested = suggestLoad(name, level);
        const load = suggested === null
            ? `para começar: ${(startLoads[name] || defaultStart)[1]}`
            : `carga sugerida: ${String(suggested).replace(".", ",")} kg`;
        return `<li><strong>${name}</strong><br>${level.sets} séries de ${reps} · ${load}</li>`;
    }).join("");

    suggestionResult.innerHTML = `
        <h3>${group}</h3>
        ${isNew && levelName !== "leve" ? "<p><strong>Primeiro treino deste grupo? Recomendamos começar no Leve. A carga inicial continua baixa.</strong></p>" : ""}
        <p>Aquecimento: 5 minutos de cardio leve e uma série fácil do primeiro exercício.</p>
        <ul>${items}</ul>
        <p>Descanso entre séries: ${level.rest}. No fim de cada série, devem sobrar 2 ou 3 repetições. Sobrou muito mais? Aumente um pouco. Perdeu a técnica ou sentiu dor? Pare e reduza.</p>
        <p>IMC ${bmi.toFixed(1).replace(".", ",")} (${category}). ${tip}</p>
        <p><small>O IMC não mede força nem massa muscular. Em caso de dor, lesão ou problema de saúde, consulte um profissional.</small></p>
        <button type="button">Usar este treino</button>
    `;
    suggestionResult.hidden = false;
});

// Atualiza a sugestão sempre que um campo muda (com peso e altura válidos)
function refreshSuggestion() {
    if (suggestionForm.checkValidity()) {
        suggestionForm.requestSubmit();
    } else {
        suggestionResult.hidden = true;
    }
}

suggestionForm.addEventListener("input", refreshSuggestion);

// Recalcula ao voltar para a página, pois o histórico pode ter mudado
window.addEventListener("hashchange", function () {
    if (location.hash === "#sugestao") refreshSuggestion();
});

// Leva a sugestão para o formulário de registro
suggestionResult.addEventListener("click", function (event) {
    if (event.target.tagName !== "BUTTON") return;

    resetForm();
    muscleGroup.value = suggestion.group;
    exerciseList.innerHTML = "";

    suggestion.names.forEach(function (name) {
        addExercise({
            name,
            sets: suggestion.level.sets,
            reps: name === "Prancha" ? 1 : suggestion.level.minReps,
            weight: suggestLoad(name, suggestion.level) ?? (startLoads[name] || defaultStart)[0]
        });
    });

    updateExerciseSuggestions();
    location.hash = "registrar";
});


// =================================
// AULAS COLETIVAS (grade fictícia)
// =================================

// Cada modalidade: professor, sala, vagas, duração (min) e cor
const classTypes = {
    "Bike": ["Marina", "Studio Bike", 20, 45, "#e3000b"],
    "Fit Dance": ["Carlos", "Studio Runner", 25, 45, "#ff3df2"],
    "Pilates": ["Ana", "Studio Runner", 12, 50, "#ffb000"],
    "Kickboxing": ["Bruno", "Studio Luta", 16, 60, "#ffffff"]
};

// Grade semanal: [dias (0 = domingo), horário, modalidade]
const classGrid = [
    [[1, 3], "07:00", "Bike"], [[2, 4], "07:00", "Pilates"], [[5], "07:00", "Kickboxing"],
    [[6], "09:00", "Fit Dance"], [[6], "10:00", "Pilates"],
    [[1, 3], "12:00", "Pilates"],
    [[1, 5], "18:00", "Fit Dance"], [[2, 4], "18:00", "Bike"], [[3], "18:00", "Pilates"],
    [[1, 3], "19:00", "Kickboxing"], [[2, 4], "19:00", "Fit Dance"], [[5], "19:00", "Bike"]
];

const periods = {
    "Todos": () => true,
    "Manhã": time => time < "12:00",
    "Tarde": time => time >= "12:00" && time < "18:00",
    "Noite": time => time >= "18:00"
};

let classPeriod = "Todos";
let weekOffset = 0;

const classesSection = document.createElement("section");
classesSection.innerHTML = `
    <h2>Aulas coletivas</h2>
    <p class="classes-note">Grade, professores e vagas fictícios, apenas para demonstração.</p>
    <div class="schedule"></div>
`;
document.querySelector("main").appendChild(classesSection);
const schedule = classesSection.querySelector(".schedule");

function endTime(start, minutes) {
    const [h, m] = start.split(":").map(Number);
    const total = h * 60 + m + minutes;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function classCard(date, time, name) {
    const [teacher, room, capacity, duration, color] = classTypes[name];
    // Número de inscritos inventado, mas sempre igual para a mesma aula
    const booked = (date.getDate() * 3 + Number(time.slice(0, 2))) % (capacity + 1);
    const started = new Date(`${toDateValue(date)}T${time}`) < new Date();

    return `
        <div class="class-card" style="border-left-color: ${color}">
            <div class="class-top"><span>${time} - ${endTime(time, duration)}</span>
                <span class="spots">${booked}/${capacity}</span></div>
            <strong>${name}</strong>
            <span>${teacher}</span>
            <span>${room}</span>
            ${started ? '<span class="lock" role="img" aria-label="Aula encerrada para reserva">🔒</span>' : ""}
        </div>`;
}

function renderSchedule() {
    const sunday = new Date();
    sunday.setHours(12, 0, 0, 0);
    sunday.setDate(sunday.getDate() - sunday.getDay() + weekOffset * 7);

    const week = [...Array(7)].map((_, i) => {
        const date = new Date(sunday);
        date.setDate(sunday.getDate() + i);
        return date;
    });

    const visible = classGrid.filter(c => periods[classPeriod](c[1]));
    const times = [...new Set(visible.map(c => c[1]))].sort();
    const short = d => d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
    const todayClass = d => toDateValue(d) === getToday() ? "is-today" : "";

    schedule.innerHTML = `
        <div class="schedule-toolbar">
            <div>${Object.keys(periods).map(p =>
                `<button type="button" data-period="${p}" aria-pressed="${p === classPeriod}">${p}</button>`).join("")}</div>
            <div>
                <button type="button" data-week="-1" aria-label="Semana anterior">‹</button>
                <strong>${short(week[0])} - ${short(week[6])} ${week[6].getFullYear()}</strong>
                <button type="button" data-week="1" aria-label="Próxima semana">›</button>
                <button type="button" data-week="0">Hoje</button>
            </div>
        </div>
        <div class="schedule-scroll">
            <table>
                <thead><tr><th>🕒</th>${week.map(d => `<th class="${todayClass(d)}">
                    ${d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")} ${d.getDate()}</th>`).join("")}</tr></thead>
                <tbody>${times.map(time => `<tr><th>${time}</th>${week.map((d, day) =>
                    `<td class="${todayClass(d)}">${visible
                        .filter(c => c[1] === time && c[0].includes(day))
                        .map(c => classCard(d, time, c[2])).join("")}</td>`).join("")}</tr>`).join("")}
                </tbody>
            </table>
        </div>`;
}

schedule.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.period) {
        classPeriod = button.dataset.period;
    } else {
        const step = Number(button.dataset.week);
        weekOffset = step === 0 ? 0 : weekOffset + step;
    }

    renderSchedule();
});

renderSchedule();


// =================================
// PÁGINAS DO APP
// =================================

// Cada página mostra apenas as suas seções
const pages = {
    registrar: { title: "Registrar", sections: [document.getElementById("workout-registration")] },
    sugestao: { title: "Sugestão", sections: [suggestionSection] },
    desempenho: { title: "Desempenho", sections: [document.getElementById("dashboard"), chartSection] },
    historico: { title: "Histórico", sections: [document.getElementById("workout-history")] },
    aulas: { title: "Aulas", sections: [classesSection] }
};

// Cria o menu logo abaixo do cabeçalho
const nav = document.createElement("nav");
nav.classList.add("app-nav");

Object.entries(pages).forEach(function ([key, page]) {
    const link = document.createElement("a");
    link.href = `#${key}`;
    link.textContent = page.title;
    nav.appendChild(link);
});

document.querySelector("header").after(nav);

function showPage(name) {

    // Endereço desconhecido ou vazio abre a página de registro
    const current = pages[name] ? name : "registrar";

    Object.entries(pages).forEach(function ([key, page]) {
        page.sections.forEach(section => section.hidden = key !== current);
    });

    nav.querySelectorAll("a").forEach(function (link) {
        if (link.hash === `#${current}`) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    // As cartas só podem ser posicionadas com a página visível
    if (current === "registrar") syncCards();

    window.scrollTo(0, 0);

}

// O endereço muda (#historico, por exemplo) e a página acompanha
window.addEventListener("hashchange", () => showPage(location.hash.slice(1)));
showPage(location.hash.slice(1));