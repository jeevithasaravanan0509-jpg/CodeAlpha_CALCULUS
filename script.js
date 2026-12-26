
const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
const stepsDisplay = document.getElementById("steps");

let expression = "";
let history = JSON.parse(localStorage.getItem("calculusHistory") || "[]");
let justCalculated = false;

const operators = ["+", "-", "*", "/"];

function formatNumber(number) {
    if (!Number.isFinite(number)) throw new Error("Invalid calculation");
    return Number(number.toPrecision(12)).toString();
}

// Safe arithmetic parser: supports numbers, parentheses and operators.
function tokenize(input) {
    const tokens = input.match(/\d*\.?\d+|[()+*/-]/g) || [];
    const compact = input.replace(/\s/g, "");

    if (tokens.join("") !== compact) {
        throw new Error("Invalid expression");
    }

    return tokens;
}

function evaluate(input) {
    const tokens = tokenize(input);
    let position = 0;

    function primary() {
        const token = tokens[position++];

        if (token === undefined) throw new Error("Incomplete expression");

        if (token === "-") return -primary();
        if (token === "+") return primary();

        if (token === "(") {
            const value = addSubtract();

            if (tokens[position++] !== ")") {
                throw new Error("Missing closing bracket");
            }

            return value;
        }

        const number = Number(token);

        if (!Number.isFinite(number)) throw new Error("Invalid number");

        return number;
    }

    function multiplyDivide() {
        let value = primary();

        while (tokens[position] === "*" || tokens[position] === "/") {
            const operator = tokens[position++];
            const next = primary();

            if (operator === "/" && next === 0) {
                throw new Error("Cannot divide by zero");
            }

            value = operator === "*" ? value * next : value / next;
        }

        return value;
    }

    function addSubtract() {
        let value = multiplyDivide();

        while (tokens[position] === "+" || tokens[position] === "-") {
            const operator = tokens[position++];
            const next = multiplyDivide();

            value = operator === "+" ? value + next : value - next;
        }

        return value;
    }

    const result = addSubtract();

    if (position !== tokens.length || !Number.isFinite(result)) {
        throw new Error("Invalid expression");
    }

    return result;
}

function display() {
    expressionDisplay.textContent = expression || "0";

    if (!expression) {
        resultDisplay.textContent = "0";
        return;
    }

    try {
        const value = evaluate(expression);
        resultDisplay.textContent = formatNumber(value);
    } catch {
        resultDisplay.textContent = "—";
    }
}

function showSteps(input) {
    const parts = input.match(/\d*\.?\d+|[()+*/-]/g) || [];

    const operationNames = {
        "+": "Addition",
        "-": "Subtraction",
        "*": "Multiplication",
        "/": "Division"
    };

    const operations = parts
        .filter(token => operators.includes(token))
        .map(token => operationNames[token]);

    if (!operations.length) {
        stepsDisplay.textContent = "A single numerical value. No arithmetic operation needed.";
        return;
    }

    stepsDisplay.innerHTML = `
        <strong>Expression:</strong> ${input}<br>
        <strong>Operations:</strong> ${[...new Set(operations)].join(", ")}<br>
        <strong>Order:</strong> Multiplication and division are evaluated before addition and subtraction. Parentheses are handled first.
    `;
}

function saveCalculation(input, answer) {
    const item = {
        id: Date.now() + Math.random(),
        expression: input,
        result: answer,
        date: new Date().toLocaleString()
    };

    history.unshift(item);
    history = history.slice(0, 100);

    localStorage.setItem("calculusHistory", JSON.stringify(history));

    renderHistory();
    renderCompare();
    updateInsights();
}

function calculate() {
    if (!expression) return;

    const currentExpression = expression;

    try {
        const answer = evaluate(currentExpression);
        const formatted = formatNumber(answer);

        showSteps(currentExpression);
        saveCalculation(currentExpression, formatted);

        expression = formatted;
        justCalculated = true;

        display();
    } catch (error) {
        resultDisplay.textContent = "Error";
        stepsDisplay.textContent = error.message;
    }
}

function appendValue(value) {
    if (justCalculated) {
        if (operators.includes(value)) {
            justCalculated = false;
        } else {
            expression = "";
            justCalculated = false;
        }
    }

    const lastChar = expression.slice(-1);

    if (operators.includes(value)) {
        if (!expression && value !== "-") return;

        if (operators.includes(lastChar)) {
            if (value === "-" && lastChar !== "-") {
                expression += value;
            } else {
                expression = expression.slice(0, -1) + value;
            }
        } else {
            expression += value;
        }
    } else if (value === ".") {
        const currentNumber = expression.split(/[+\-*/]/).pop();

        if (currentNumber.includes(".")) return;

        expression += currentNumber ? "." : "0.";
    } else {
        expression += value;
    }

    display();
}

function clearCalculator() {
    expression = "";
    justCalculated = false;
    stepsDisplay.textContent = "Your calculation steps will appear here after you calculate.";
    display();
}

function deleteLast() {
    if (justCalculated) {
        expression = "";
        justCalculated = false;
    } else {
        expression = expression.slice(0, -1);
    }

    display();
}

function percentage() {
    const match = expression.match(/(\d*\.?\d+)$/);

    if (!match) return;

    const value = Number(match[0]) / 100;

    expression = expression.slice(0, -match[0].length) + formatNumber(value);

    justCalculated = false;
    display();
}

function toggleSign() {
    if (!expression) return;

    const match = expression.match(/(\d*\.?\d+)$/);

    if (!match) return;

    const number = match[0];
    const start = expression.slice(0, -number.length);

    if (start.endsWith("-") && !start.endsWith("+") &&
        !start.endsWith("*") && !start.endsWith("/")) {
        expression = start.slice(0, -1) + number;
    } else {
        expression = start + "(-" + number + ")";
    }

    justCalculated = false;
    display();
}

// Calculator buttons
document.querySelector(".keypad").addEventListener("click", event => {
    const button = event.target.closest("button");

    if (!button) return;

    const action = button.dataset.action;
    const value = button.dataset.value;

    if (value !== undefined) appendValue(value);

    if (action === "clear") clearCalculator();
    if (action === "delete") deleteLast();
    if (action === "equals") calculate();
    if (action === "percent") percentage();
    if (action === "sign") toggleSign();
});

// Keyboard support
document.addEventListener("keydown", event => {
    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        appendValue(key);
    } else if (operators.includes(key)) {
        appendValue(key);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
    } else if (key === "Backspace") {
        deleteLast();
    } else if (key === "Escape") {
        clearCalculator();
    } else if (key === "%") {
        percentage();
    } else if (key === "(" || key === ")") {
        appendValue(key);
    }
});

// Page navigation
function navigate(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.toggle("active", section.id === page);
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});

// Journal
function renderHistory() {
    const container = document.getElementById("history-list");

    if (!history.length) {
        container.innerHTML = '<div class="empty-state">Your journal is waiting for its first calculation.</div>';
        return;
    }

    container.innerHTML = history.map(item => `
        <article class="history-item">
            <div>
                <small>${item.date}</small>
                <strong>${item.expression} = ${item.result}</strong>
            </div>
            <div class="history-actions">
                <button data-reuse="${item.id}">REUSE</button>
                <button data-remove="${item.id}">REMOVE</button>
            </div>
        </article>
    `).join("");
}

document.getElementById("history-list").addEventListener("click", event => {
    const reuse = event.target.closest("[data-reuse]");
    const remove = event.target.closest("[data-remove]");

    if (reuse) {
        const item = history.find(x => x.id == reuse.dataset.reuse);

        if (item) {
            expression = item.result;
            justCalculated = false;
            display();
            navigate("studio");
        }
    }

    if (remove) {
        history = history.filter(x => x.id != remove.dataset.remove);
        persistHistory();
    }
});

document.getElementById("clear-history").addEventListener("click", () => {
    if (!history.length) return;

    if (confirm("Clear your entire calculation journal?")) {
        history = [];
        persistHistory();
    }
});

function persistHistory() {
    localStorage.setItem("calculusHistory", JSON.stringify(history));
    renderHistory();
    renderCompare();
    updateInsights();
}

// Compare workspace
function renderCompare() {
    const container = document.getElementById("compare-options");

    if (!history.length) {
        container.innerHTML = '<p class="empty-state">Complete some calculations first. They will appear here.</p>';
        updateComparison();
        return;
    }

    container.innerHTML = history.map(item => `
        <label class="compare-option">
            <input type="checkbox" value="${item.id}">
            ${item.expression}
            <span>${item.result}</span>
        </label>
    `).join("");

    updateComparison();
}

document.getElementById("compare-options").addEventListener("change", updateComparison);

function updateComparison() {
    const selected = [...document.querySelectorAll("#compare-options input:checked")];

    document.getElementById("compare-count").textContent =
        `${selected.length} SELECTED`;

    const items = selected
        .map(input => history.find(item => item.id == input.value))
        .filter(Boolean);

    const result = document.getElementById("comparison-result");

    if (items.length < 2) {
        result.textContent = "Select at least two calculations to compare.";
        return;
    }

    const sorted = [...items].sort((a, b) => Number(a.result) - Number(b.result));

    result.innerHTML = `
        <strong>COMPARISON SUMMARY</strong><br>
        Lowest result: ${sorted[0].result}<br>
        Highest result: ${sorted[sorted.length - 1].result}<br>
        Difference: ${formatNumber(Number(sorted[sorted.length - 1].result) - Number(sorted[0].result))}<br>
        Calculations compared: ${items.length}
    `;
}

// Dashboard insights
function updateInsights() {
    document.getElementById("latest-result").textContent =
        history.length ? history[0].result : "—";

    const today = new Date().toDateString();

    const count = history.filter(item =>
        new Date(item.id).toDateString() === today
    ).length;

    document.getElementById("today-count").textContent = count;
}

// Initial load
display();
renderHistory();
renderCompare();
updateInsights();
