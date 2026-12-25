let quizzes = JSON.parse(localStorage.getItem("quizzes")) || [];
let polls = JSON.parse(localStorage.getItem("polls")) || [];

let editingId = null;
let currentQuiz = null;
let timerInterval = null;
let remainingTime = 0;
let quizSubmitted = false;

function saveData() {
    localStorage.setItem("quizzes", JSON.stringify(quizzes));
    localStorage.setItem("polls", JSON.stringify(polls));
}

function showTab(tab, btn) {
    document.querySelectorAll(".container > section").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(tab).classList.remove("hidden");

    document.querySelectorAll(".tabs button").forEach(button => {
        button.classList.remove("active");
    });

    if (btn) btn.classList.add("active");
}

function updateDashboard() {
    document.getElementById("totalQuizzes").innerText = quizzes.length;

    document.getElementById("totalQuestions").innerText =
        quizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0);

    document.getElementById("totalPolls").innerText = polls.length;
}

function addQuestion(data = null) {
    let area = document.getElementById("questionArea");

    let box = document.createElement("div");
    box.className = "question-box";

    box.innerHTML = `
        <label>Question</label>
        <input class="question" placeholder="Enter your question">

        <label>Option 1</label>
        <input class="option-input" placeholder="Option 1">

        <label>Option 2</label>
        <input class="option-input" placeholder="Option 2">

        <label>Option 3</label>
        <input class="option-input" placeholder="Option 3">

        <label>Option 4</label>
        <input class="option-input" placeholder="Option 4">

        <label>Correct Answer</label>
        <select class="correct">
            <option value="0">Option 1</option>
            <option value="1">Option 2</option>
            <option value="2">Option 3</option>
            <option value="3">Option 4</option>
        </select>

        <button class="delete remove-question">Remove Question</button>
    `;

    area.appendChild(box);

    if (data) {
        box.querySelector(".question").value = data.question;

        box.querySelectorAll(".option-input").forEach((input, i) => {
            input.value = data.options[i] || "";
        });

        box.querySelector(".correct").value = data.correct;
    }

    box.querySelector(".remove-question").addEventListener("click", () => {
        box.remove();
    });
}

function resetForm() {
    editingId = null;
    document.getElementById("quizTitle").value = "";
    document.getElementById("quizTime").value = 10;
    document.getElementById("questionArea").innerHTML = "";
    document.getElementById("formHeading").innerText = "Create New Quiz";
    addQuestion();
}

function saveQuiz() {
    let title = document.getElementById("quizTitle").value.trim();
    let time = Number(document.getElementById("quizTime").value);

    if (!title) {
        alert("Please enter quiz title");
        return;
    }

    if (!Number.isFinite(time) || time < 0) {
        alert("Please enter a valid time limit");
        return;
    }

    let boxes = document.querySelectorAll("#questionArea .question-box");
    let questions = [];

    for (let box of boxes) {
        let question = box.querySelector(".question").value.trim();

        let options = Array.from(box.querySelectorAll(".option-input"))
            .map(input => input.value.trim());

        let correct = Number(box.querySelector(".correct").value);

        if (!question || options.some(option => !option)) {
            alert("Please complete every question and its four options");
            return;
        }

        questions.push({ question, options, correct });
    }

    if (questions.length === 0) {
        alert("Please add at least one question");
        return;
    }

    if (editingId !== null) {
        let index = quizzes.findIndex(q => q.id === editingId);
        quizzes[index] = { id: editingId, title, time, questions };
    } else {
        quizzes.push({
            id: Date.now(),
            title,
            time,
            questions
        });
    }

    saveData();
    updateDashboard();
    renderQuizzes();
    resetForm();
    showTab("quizzes", document.querySelector(".tabs button"));

    alert("Quiz saved successfully!");
}

function renderQuizzes() {
    let list = document.getElementById("quizList");
    list.innerHTML = "";

    if (quizzes.length === 0) {
        list.innerHTML = "<p>No quizzes created yet.</p>";
        return;
    }

    quizzes.forEach(quiz => {
        let item = document.createElement("div");
        item.className = "quiz-item";

        let info = document.createElement("div");
        let title = document.createElement("h3");
        title.textContent = quiz.title;

        let details = document.createElement("p");
        details.textContent =
            quiz.questions.length + " Questions | " +
            (quiz.time ? quiz.time + " Minutes" : "No time limit");

        info.append(title, details);

        let actions = document.createElement("div");
        actions.className = "small-buttons";

        let preview = document.createElement("button");
        preview.textContent = "Preview";
        preview.onclick = () => startQuiz(quiz.id);

        let edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.className = "secondary";
        edit.onclick = () => editQuiz(quiz.id);

        let del = document.createElement("button");
        del.textContent = "Delete";
        del.className = "delete";
        del.onclick = () => deleteQuiz(quiz.id);

        actions.append(preview, edit, del);
        item.append(info, actions);
        list.appendChild(item);
    });
}

function editQuiz(id) {
    let quiz = quizzes.find(q => q.id === id);
    if (!quiz) return;

    editingId = id;
    document.getElementById("quizTitle").value = quiz.title;
    document.getElementById("quizTime").value = quiz.time;
    document.getElementById("formHeading").innerText = "Edit Quiz";

    document.getElementById("questionArea").innerHTML = "";

    quiz.questions.forEach(q => addQuestion(q));

    showTab("create", document.querySelectorAll(".tabs button")[1]);
}

function deleteQuiz(id) {
    if (!confirm("Are you sure you want to delete this quiz?")) return;

    quizzes = quizzes.filter(q => q.id !== id);
    saveData();
    updateDashboard();
    renderQuizzes();
}

function startQuiz(id) {
    currentQuiz = quizzes.find(q => q.id === id);
    if (!currentQuiz) return;

    quizSubmitted = false;
    document.getElementById("quizResult").innerHTML = "";
    document.getElementById("submitQuiz").disabled = false;
    document.getElementById("submitQuiz").classList.remove("hidden");

    document.getElementById("previewTitle").innerText = currentQuiz.title;

    let area = document.getElementById("quizQuestions");
    area.innerHTML = "";

    currentQuiz.questions.forEach((q, index) => {
        let box = document.createElement("div");
        box.className = "question-box";

        let heading = document.createElement("h3");
        heading.textContent = (index + 1) + ". " + q.question;
        box.appendChild(heading);

        q.options.forEach((option, i) => {
            let label = document.createElement("label");
            label.className = "option";

            let radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "answer" + index;
            radio.value = i;

            label.append(radio, document.createTextNode(option));
            box.appendChild(label);
        });

        area.appendChild(box);
    });

    showTab("preview", null);

    clearInterval(timerInterval);
    remainingTime = currentQuiz.time * 60;
    updateTimer();

    if (remainingTime > 0) {
        timerInterval = setInterval(() => {
            remainingTime--;
            updateTimer();

            if (remainingTime <= 0) {
                clearInterval(timerInterval);
                submitQuiz();
            }
        }, 1000);
    } else {
        document.getElementById("timerText").innerText = "No time limit";
    }
}

function updateTimer() {
    if (remainingTime <= 0) return;

    let minutes = Math.floor(remainingTime / 60);
    let seconds = remainingTime % 60;

    document.getElementById("timerText").innerText =
        "Time Left: " + minutes + ":" + String(seconds).padStart(2, "0");
}

function submitQuiz() {
    if (!currentQuiz || quizSubmitted) return;

    quizSubmitted = true;
    clearInterval(timerInterval);

    let score = 0;
    let review = "";

    currentQuiz.questions.forEach((q, index) => {
        let selected = document.querySelector(
            'input[name="answer' + index + '"]:checked'
        );

        let answer = selected ? Number(selected.value) : -1;

        if (answer === q.correct) score++;

        review += `
            <div class="result">
                <b>${index + 1}. ${escapeHTML(q.question)}</b><br>
                Your Answer: ${answer === -1 ? "Not answered" : escapeHTML(q.options[answer])}<br>
                Correct Answer: ${escapeHTML(q.options[q.correct])}<br>
                ${answer === q.correct ? "✅ Correct" : "❌ Incorrect"}
            </div>
        `;
    });

    document.getElementById("quizQuestions")
        .querySelectorAll("input").forEach(input => input.disabled = true);

    document.getElementById("submitQuiz").classList.add("hidden");

    document.getElementById("quizResult").innerHTML =
        "<h2>Your Score: " + score + " / " +
        currentQuiz.questions.length + "</h2>" +
        "<h3>Answer Review</h3>" + review;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function createPoll() {
    let question = document.getElementById("pollQuestion").value.trim();

    let options = [
        document.getElementById("pollOption1").value.trim(),
        document.getElementById("pollOption2").value.trim(),
        document.getElementById("pollOption3").value.trim()
    ].filter(Boolean);

    if (!question || options.length < 2) {
        alert("Enter a question and at least two options");
        return;
    }

    polls.push({
        id: Date.now(),
        question,
        options,
        votes: options.map(() => 0),
        voted: false
    });

    saveData();
    renderPolls();
    updateDashboard();

    document.getElementById("pollQuestion").value = "";
    document.getElementById("pollOption1").value = "";
    document.getElementById("pollOption2").value = "";
    document.getElementById("pollOption3").value = "";

    alert("Poll created successfully!");
}

function renderPolls() {
    let list = document.getElementById("pollList");
    list.innerHTML = "";

    if (polls.length === 0) {
        list.innerHTML = "<p>No polls available.</p>";
        return;
    }

    polls.forEach(poll => {
        let box = document.createElement("div");
        box.className = "question-box";

        let heading = document.createElement("h3");
        heading.textContent = poll.question;
        box.appendChild(heading);

        poll.options.forEach((option, index) => {
            let label = document.createElement("label");
            label.className = "option";

            let radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "poll" + poll.id;
            radio.value = index;
            radio.disabled = poll.voted;

            label.append(radio, document.createTextNode(option));
            box.appendChild(label);
        });

        let voteButton = document.createElement("button");
        voteButton.textContent = poll.voted ? "Already Voted" : "Vote";
        voteButton.disabled = poll.voted;

        voteButton.onclick = () => {
            let selected = box.querySelector('input[type="radio"]:checked');

            if (!selected) {
                alert("Please select an option");
                return;
            }

            poll.votes[Number(selected.value)]++;
            poll.voted = true;

            saveData();
            renderPolls();
        };

        box.appendChild(voteButton);

        let total = poll.votes.reduce((sum, vote) => sum + vote, 0);

        let results = document.createElement("div");
        results.innerHTML = "<h4 style='margin-top:15px'>Poll Results</h4>";

        poll.options.forEach((option, index) => {
            let percentage = total
                ? Math.round(poll.votes[index] / total * 100)
                : 0;

            let result = document.createElement("div");
            result.className = "result";
            result.textContent = option + " — " +
                poll.votes[index] + " votes (" + percentage + "%)";

            results.appendChild(result);
        });

        box.appendChild(results);
        list.appendChild(box);
    });
}

function toggleDark() {
    document.body.id =
        document.body.id === "darkMode" ? "" : "darkMode";
}

updateDashboard();
renderQuizzes();
renderPolls();
resetForm();
