const STORAGE_KEY = "taskflow.todo.items";
const PREFS_KEY = "taskflow.todo.prefs";
const PROFILE_KEY = "taskflow.todo.profile";
const COMPLETION_LOG_KEY = "taskflow.todo.completionLog";
const SYNC_QUEUE_KEY = "taskflow.todo.syncQueue";

const state = {
    tasks: [],
    completionLog: [],
    syncQueue: [],
    filter: "all",
    query: "",
    sortBy: "newest",
    category: "all",
    selectedDate: "",
    viewMode: "list",
    calendarMonth: startOfMonth(new Date()),
    prefs: {
        theme: "system",
        accent: "#0f9d8a",
        highContrast: false,
        dailyGoal: 3
    },
    profile: {
        name: "",
        signedIn: false,
        lastSyncedAt: 0
    }
};

const elements = {
    form: document.getElementById("taskForm"),
    titleInput: document.getElementById("taskTitle"),
    dueDateInput: document.getElementById("taskDueDate"),
    priorityInput: document.getElementById("taskPriority"),
    categoryInput: document.getElementById("taskCategory"),
    recurrenceInput: document.getElementById("taskRecurrence"),
    reminderInput: document.getElementById("taskReminder"),
    tagsInput: document.getElementById("taskTags"),
    notesInput: document.getElementById("taskNotes"),
    attachmentInput: document.getElementById("taskAttachment"),
    searchInput: document.getElementById("searchInput"),
    sortSelect: document.getElementById("sortSelect"),
    categoryFilter: document.getElementById("categoryFilter"),
    taskList: document.getElementById("taskList"),
    emptyState: document.getElementById("emptyState"),
    filterButtons: Array.from(document.querySelectorAll(".filter-btn")),
    totalCount: document.getElementById("totalCount"),
    activeCount: document.getElementById("activeCount"),
    completedCount: document.getElementById("completedCount"),
    overdueCount: document.getElementById("overdueCount"),
    completionRate: document.getElementById("completionRate"),
    progressBar: document.getElementById("progressBar"),
    clearCompletedBtn: document.getElementById("clearCompletedBtn"),
    toggleAllBtn: document.getElementById("toggleAllBtn"),
    deleteAllBtn: document.getElementById("deleteAllBtn"),
    exportBtn: document.getElementById("exportBtn"),
    importBtn: document.getElementById("importBtn"),
    importInput: document.getElementById("importInput"),
    dailyGoalInput: document.getElementById("dailyGoalInput"),
    todayDoneCount: document.getElementById("todayDoneCount"),
    streakCount: document.getElementById("streakCount"),
    monthLabel: document.getElementById("monthLabel"),
    calendarGrid: document.getElementById("calendarGrid"),
    prevMonthBtn: document.getElementById("prevMonthBtn"),
    nextMonthBtn: document.getElementById("nextMonthBtn"),
    clearDateFilterBtn: document.getElementById("clearDateFilterBtn"),
    listViewBtn: document.getElementById("listViewBtn"),
    calendarViewBtn: document.getElementById("calendarViewBtn"),
    themeSelect: document.getElementById("themeSelect"),
    accentColorInput: document.getElementById("accentColorInput"),
    contrastToggleBtn: document.getElementById("contrastToggleBtn"),
    notifyPermissionBtn: document.getElementById("notifyPermissionBtn"),
    networkStatus: document.getElementById("networkStatus"),
    profileNameInput: document.getElementById("profileNameInput"),
    signInBtn: document.getElementById("signInBtn"),
    signOutBtn: document.getElementById("signOutBtn"),
    syncNowBtn: document.getElementById("syncNowBtn"),
    syncStatus: document.getElementById("syncStatus"),
    statusMessage: document.getElementById("statusMessage")
};

initialize();

function initialize() {
    loadState();
    applyPreferences();
    bindEvents();
    renderCalendar();
    render();
    registerServiceWorker();
    updateNetworkStatus();
    setInterval(checkReminders, 60000);
    checkReminders();
}

function bindEvents() {
    elements.form.addEventListener("submit", handleTaskSubmit);

    elements.searchInput.addEventListener("input", (event) => {
        state.query = event.target.value.trim().toLowerCase();
        render();
    });

    elements.sortSelect.addEventListener("change", (event) => {
        state.sortBy = event.target.value;
        render();
    });

    elements.categoryFilter.addEventListener("change", (event) => {
        state.category = event.target.value;
        render();
    });

    elements.filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            state.filter = button.dataset.filter;
            elements.filterButtons.forEach((btn) => btn.classList.remove("active"));
            button.classList.add("active");
            render();
        });
    });

    elements.clearCompletedBtn.addEventListener("click", () => {
        state.tasks = state.tasks.filter((task) => !task.completed);
        queueSyncChange("clearCompleted", {});
        persistState();
        render();
    });

    elements.toggleAllBtn.addEventListener("click", () => {
        const hasActive = state.tasks.some((task) => !task.completed);
        state.tasks = state.tasks.map((task) => ({
            ...task,
            completed: hasActive,
            completedAt: hasActive ? Date.now() : 0
        }));
        if (hasActive) {
            addCompletionLog(todayKey());
        }
        queueSyncChange("toggleAll", { completed: hasActive });
        persistState();
        render();
    });

    elements.deleteAllBtn.addEventListener("click", () => {
        if (!state.tasks.length) {
            return;
        }
        const ok = window.confirm("Delete all tasks? This cannot be undone.");
        if (!ok) {
            return;
        }
        state.tasks = [];
        queueSyncChange("deleteAll", {});
        persistState();
        render();
    });

    elements.exportBtn.addEventListener("click", exportData);
    elements.importBtn.addEventListener("click", () => elements.importInput.click());
    elements.importInput.addEventListener("change", importDataFromFile);

    elements.dailyGoalInput.addEventListener("change", () => {
        state.prefs.dailyGoal = clampNumber(Number(elements.dailyGoalInput.value), 1, 50, 3);
        savePreferences();
        render();
    });

    elements.prevMonthBtn.addEventListener("click", () => {
        state.calendarMonth = addMonths(state.calendarMonth, -1);
        renderCalendar();
    });

    elements.nextMonthBtn.addEventListener("click", () => {
        state.calendarMonth = addMonths(state.calendarMonth, 1);
        renderCalendar();
    });

    elements.clearDateFilterBtn.addEventListener("click", () => {
        state.selectedDate = "";
        state.viewMode = "list";
        renderCalendar();
        render();
    });

    elements.listViewBtn.addEventListener("click", () => {
        state.viewMode = "list";
        render();
    });

    elements.calendarViewBtn.addEventListener("click", () => {
        state.viewMode = "calendar";
        if (!state.selectedDate) {
            state.selectedDate = todayKey();
        }
        renderCalendar();
        render();
    });

    elements.themeSelect.addEventListener("change", () => {
        state.prefs.theme = elements.themeSelect.value;
        savePreferences();
        applyPreferences();
    });

    elements.accentColorInput.addEventListener("input", () => {
        state.prefs.accent = elements.accentColorInput.value;
        savePreferences();
        applyPreferences();
    });

    elements.contrastToggleBtn.addEventListener("click", () => {
        state.prefs.highContrast = !state.prefs.highContrast;
        savePreferences();
        applyPreferences();
    });

    elements.notifyPermissionBtn.addEventListener("click", requestNotificationPermission);

    elements.signInBtn.addEventListener("click", saveProfile);
    elements.signOutBtn.addEventListener("click", clearProfile);
    elements.syncNowBtn.addEventListener("click", () => syncNow(true));

    window.addEventListener("online", () => {
        updateNetworkStatus();
        syncNow(false);
    });
    window.addEventListener("offline", updateNetworkStatus);

    document.addEventListener("keydown", (event) => {
        if (event.key === "/" && document.activeElement !== elements.searchInput) {
            event.preventDefault();
            elements.searchInput.focus();
        }
        if (event.key.toLowerCase() === "n" && document.activeElement !== elements.titleInput) {
            event.preventDefault();
            elements.titleInput.focus();
        }
        if (event.key.toLowerCase() === "t") {
            event.preventDefault();
            cycleTheme();
        }
    });
}

function handleTaskSubmit(event) {
    event.preventDefault();
    const title = elements.titleInput.value.trim();
    if (!title) {
        return;
    }

    const task = {
        id: crypto.randomUUID(),
        title,
        completed: false,
        createdAt: Date.now(),
        completedAt: 0,
        dueDate: elements.dueDateInput.value || "",
        priority: sanitizeOption(elements.priorityInput.value, ["high", "medium", "low"], "medium"),
        category: sanitizeOption(elements.categoryInput.value, ["personal", "work", "study", "health", "other"], "personal"),
        recurrence: sanitizeOption(elements.recurrenceInput.value, ["none", "daily", "weekly", "monthly"], "none"),
        reminder: sanitizeOption(elements.reminderInput.value, ["none", "atTime", "5m", "15m", "1h", "1d"], "none"),
        tags: parseTags(elements.tagsInput.value),
        notes: elements.notesInput.value.trim(),
        attachment: sanitizeAttachment(elements.attachmentInput.value),
        reminderSentFor: ""
    };

    state.tasks.unshift(task);
    queueSyncChange("create", { id: task.id });
    persistState();
    elements.form.reset();
    elements.priorityInput.value = "medium";
    elements.categoryInput.value = "personal";
    elements.recurrenceInput.value = "none";
    elements.reminderInput.value = "none";
    render();
    announce("Task added");
}

function loadState() {
    try {
        const parsedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        state.tasks = Array.isArray(parsedTasks) ? parsedTasks.map(normalizeTask) : [];
    } catch (error) {
        state.tasks = [];
    }

    try {
        const parsedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
        state.prefs = {
            ...state.prefs,
            ...parsedPrefs,
            dailyGoal: clampNumber(Number(parsedPrefs.dailyGoal), 1, 50, state.prefs.dailyGoal)
        };
    } catch (error) {
        // Keep default preferences.
    }

    try {
        const parsedProfile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
        state.profile = {
            ...state.profile,
            ...parsedProfile,
            signedIn: Boolean(parsedProfile.signedIn)
        };
    } catch (error) {
        // Keep default profile.
    }

    try {
        const parsedLog = JSON.parse(localStorage.getItem(COMPLETION_LOG_KEY) || "[]");
        state.completionLog = Array.isArray(parsedLog) ? parsedLog.filter(Boolean) : [];
    } catch (error) {
        state.completionLog = [];
    }

    try {
        const parsedQueue = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || "[]");
        state.syncQueue = Array.isArray(parsedQueue) ? parsedQueue : [];
    } catch (error) {
        state.syncQueue = [];
    }

    elements.dailyGoalInput.value = String(state.prefs.dailyGoal);
    elements.profileNameInput.value = state.profile.name || "";
    updateSyncStatus();
}

function persistState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    localStorage.setItem(COMPLETION_LOG_KEY, JSON.stringify(state.completionLog));
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(state.syncQueue));
}

function savePreferences() {
    localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs));
}

function saveProfile() {
    const name = elements.profileNameInput.value.trim();
    if (!name) {
        announce("Enter a profile name first");
        return;
    }
    state.profile.name = name;
    state.profile.signedIn = true;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
    updateSyncStatus();
    announce("Profile saved");
}

function clearProfile() {
    state.profile = {
        name: "",
        signedIn: false,
        lastSyncedAt: 0
    };
    elements.profileNameInput.value = "";
    localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
    updateSyncStatus();
    announce("Profile cleared");
}

function updateNetworkStatus() {
    const online = navigator.onLine;
    elements.networkStatus.textContent = online ? "Online" : "Offline";
    elements.networkStatus.style.background = online ? "#dbf8ea" : "#ffe2e6";
}

function getVisibleTasks() {
    const filtered = state.tasks.filter((task) => {
        if (state.filter === "active" && task.completed) {
            return false;
        }
        if (state.filter === "completed" && !task.completed) {
            return false;
        }
        if (state.category !== "all" && task.category !== state.category) {
            return false;
        }
        if (state.selectedDate && task.dueDate !== state.selectedDate) {
            return false;
        }
        if (state.query) {
            const haystack = [task.title, task.notes, task.category, task.tags.join(" ")].join(" ").toLowerCase();
            if (!haystack.includes(state.query)) {
                return false;
            }
        }
        return true;
    });

    return filtered.sort(compareTasks);
}

function render() {
    const visibleTasks = getVisibleTasks();
    elements.taskList.innerHTML = "";

    visibleTasks.forEach((task) => {
        elements.taskList.appendChild(createTaskElement(task));
    });

    const hasVisibleTasks = visibleTasks.length > 0;
    elements.emptyState.style.display = hasVisibleTasks ? "none" : "block";

    elements.listViewBtn.classList.toggle("active-view", state.viewMode === "list");
    elements.calendarViewBtn.classList.toggle("active-view", state.viewMode === "calendar");
    if (state.viewMode === "calendar" && !state.selectedDate) {
        state.selectedDate = todayKey();
        renderCalendar();
    }

    updateStats();
    updateSyncStatus();
}

function createTaskElement(task) {
    const item = document.createElement("li");
    item.className = `task ${task.completed ? "completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.title} as complete`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const main = document.createElement("div");
    main.className = "task-main";

    const titleRow = document.createElement("div");
    titleRow.className = "title-row";

    const title = document.createElement("p");
    title.className = "title";
    title.textContent = task.title;

    titleRow.appendChild(title);
    main.appendChild(titleRow);

    const meta = document.createElement("div");
    meta.className = "meta";

    meta.appendChild(makeTag(`Priority: ${capitalize(task.priority)}`, `priority-${task.priority}`));
    meta.appendChild(makeTag(`Category: ${capitalize(task.category)}`, "category-tag"));

    if (task.recurrence !== "none") {
        meta.appendChild(makeTag(`Repeats: ${capitalize(task.recurrence)}`, "recurring-tag"));
    }

    if (task.dueDate) {
        meta.appendChild(makeTag(`Due: ${formatDate(task.dueDate)}`, ""));
        if (!task.completed && isOverdue(task)) {
            meta.appendChild(makeTag("Overdue", "overdue-tag"));
        }
    }

    if (task.tags.length) {
        task.tags.forEach((tagValue) => {
            meta.appendChild(makeTag(`#${tagValue}`, "tag-chip"));
        });
    }

    main.appendChild(meta);

    if (task.notes) {
        const notes = document.createElement("p");
        notes.className = "notes";
        notes.textContent = task.notes;
        main.appendChild(notes);
    }

    if (task.attachment) {
        const attachment = document.createElement("a");
        attachment.className = "attachment";
        attachment.textContent = "Open attachment";
        attachment.href = task.attachment;
        attachment.target = "_blank";
        attachment.rel = "noopener noreferrer";
        main.appendChild(attachment);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.className = "icon-btn";
    editButton.type = "button";
    editButton.textContent = "E";
    editButton.title = "Edit task";
    editButton.addEventListener("click", () => editTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "icon-btn delete";
    deleteButton.type = "button";
    deleteButton.textContent = "X";
    deleteButton.title = "Delete task";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    item.appendChild(checkbox);
    item.appendChild(main);
    item.appendChild(actions);

    return item;
}

function makeTag(text, className) {
    const el = document.createElement("span");
    el.className = `tag ${className}`.trim();
    el.textContent = text;
    return el;
}

function toggleTask(taskId) {
    const task = state.tasks.find((entry) => entry.id === taskId);
    if (!task) {
        return;
    }

    const willComplete = !task.completed;
    task.completed = willComplete;
    task.completedAt = willComplete ? Date.now() : 0;

    if (willComplete) {
        addCompletionLog(todayKey());
        maybeGenerateRecurringTask(task);
    }

    queueSyncChange("toggle", { id: taskId, completed: willComplete });
    persistState();
    render();
}

function maybeGenerateRecurringTask(task) {
    if (task.recurrence === "none" || !task.dueDate) {
        return;
    }

    const nextDueDate = shiftDate(task.dueDate, task.recurrence);
    const duplicateExists = state.tasks.some((entry) => {
        return !entry.completed && entry.title === task.title && entry.dueDate === nextDueDate && entry.recurrence === task.recurrence;
    });

    if (duplicateExists) {
        return;
    }

    const nextTask = {
        ...task,
        id: crypto.randomUUID(),
        completed: false,
        completedAt: 0,
        createdAt: Date.now(),
        dueDate: nextDueDate,
        reminderSentFor: ""
    };
    state.tasks.unshift(nextTask);
    queueSyncChange("createRecurring", { sourceId: task.id, newId: nextTask.id });
}

function deleteTask(taskId) {
    state.tasks = state.tasks.filter((task) => task.id !== taskId);
    queueSyncChange("delete", { id: taskId });
    persistState();
    render();
}

function editTask(taskId) {
    const task = state.tasks.find((entry) => entry.id === taskId);
    if (!task) {
        return;
    }

    const updatedTitle = window.prompt("Edit task name:", task.title);
    if (updatedTitle === null) {
        return;
    }
    const cleanTitle = updatedTitle.trim();
    if (!cleanTitle) {
        return;
    }

    task.title = cleanTitle;
    queueSyncChange("edit", { id: taskId });
    persistState();
    render();
}

function compareTasks(left, right) {
    if (state.sortBy === "oldest") {
        return left.createdAt - right.createdAt;
    }
    if (state.sortBy === "alphabetical") {
        return left.title.localeCompare(right.title);
    }
    if (state.sortBy === "priority") {
        return getPriorityRank(right.priority) - getPriorityRank(left.priority);
    }
    if (state.sortBy === "dueSoon") {
        return getDueTime(left) - getDueTime(right);
    }
    return right.createdAt - left.createdAt;
}

function renderCalendar() {
    const dayHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    elements.calendarGrid.innerHTML = "";

    dayHeaders.forEach((name) => {
        const label = document.createElement("div");
        label.className = "calendar-label";
        label.textContent = name;
        elements.calendarGrid.appendChild(label);
    });

    const monthDate = state.calendarMonth;
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    elements.monthLabel.textContent = firstDay.toLocaleDateString(undefined, { month: "long", year: "numeric" });

    for (let i = 0; i < startWeekday; i += 1) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "calendar-cell";
        emptyCell.setAttribute("aria-hidden", "true");
        elements.calendarGrid.appendChild(emptyCell);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
        const cellDate = new Date(year, month, day);
        const key = dateToKey(cellDate);
        const taskCount = state.tasks.filter((task) => task.dueDate === key && !task.completed).length;

        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "calendar-cell";
        if (key === todayKey()) {
            cell.classList.add("today");
        }
        if (state.selectedDate === key) {
            cell.classList.add("selected");
        }

        cell.innerHTML = `<div>${day}</div>${taskCount ? `<span class="calendar-count">${taskCount} due</span>` : ""}`;
        cell.addEventListener("click", () => {
            state.selectedDate = key;
            state.viewMode = "calendar";
            renderCalendar();
            render();
        });

        elements.calendarGrid.appendChild(cell);
    }
}

function requestNotificationPermission() {
    if (!("Notification" in window)) {
        announce("This browser does not support notifications");
        return;
    }

    Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
            announce("Reminders enabled");
            checkReminders();
        } else {
            announce("Notification permission not granted");
        }
    });
}

function checkReminders() {
    const now = Date.now();
    state.tasks.forEach((task) => {
        if (task.completed || !task.dueDate || task.reminder === "none") {
            return;
        }

        const due = new Date(task.dueDate + "T09:00:00").getTime();
        if (Number.isNaN(due)) {
            return;
        }

        const reminderOffset = reminderToMilliseconds(task.reminder);
        const reminderTime = due - reminderOffset;
        const key = `${task.id}:${task.dueDate}`;

        if (now >= reminderTime && task.reminderSentFor !== key) {
            if ("Notification" in window && Notification.permission === "granted") {
                new Notification(`Task reminder: ${task.title}`, {
                    body: task.dueDate ? `Due ${formatDate(task.dueDate)}` : "Task due"
                });
            }
            task.reminderSentFor = key;
            persistState();
        }
    });
}

function reminderToMilliseconds(value) {
    if (value === "atTime") {
        return 0;
    }
    if (value === "5m") {
        return 5 * 60 * 1000;
    }
    if (value === "15m") {
        return 15 * 60 * 1000;
    }
    if (value === "1h") {
        return 60 * 60 * 1000;
    }
    if (value === "1d") {
        return 24 * 60 * 60 * 1000;
    }
    return 0;
}

function exportData() {
    const payload = {
        exportedAt: new Date().toISOString(),
        app: "TaskFlow",
        tasks: state.tasks,
        preferences: state.prefs,
        profile: state.profile,
        completionLog: state.completionLog
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importDataFromFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(String(reader.result));
            const sourceTasks = Array.isArray(parsed) ? parsed : parsed.tasks;
            if (!Array.isArray(sourceTasks)) {
                throw new Error("Invalid format");
            }

            state.tasks = sourceTasks.map(normalizeTask).filter((task) => task.title.length > 0);
            if (Array.isArray(parsed.completionLog)) {
                state.completionLog = parsed.completionLog.filter(Boolean);
            }
            if (parsed.preferences && typeof parsed.preferences === "object") {
                state.prefs = {
                    ...state.prefs,
                    ...parsed.preferences,
                    dailyGoal: clampNumber(Number(parsed.preferences.dailyGoal), 1, 50, state.prefs.dailyGoal)
                };
                savePreferences();
                applyPreferences();
            }
            persistState();
            renderCalendar();
            render();
            announce("Import successful");
        } catch (error) {
            window.alert("Import failed. Please select a valid TaskFlow JSON file.");
        } finally {
            elements.importInput.value = "";
        }
    };
    reader.readAsText(file);
}

function updateStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((task) => task.completed).length;
    const active = total - completed;
    const overdue = state.tasks.filter((task) => !task.completed && isOverdue(task)).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    const today = todayKey();
    const todayCompleted = state.completionLog.filter((entry) => entry === today).length;
    const streak = calculateStreak(state.completionLog);

    elements.totalCount.textContent = String(total);
    elements.activeCount.textContent = String(active);
    elements.completedCount.textContent = String(completed);
    elements.overdueCount.textContent = String(overdue);
    elements.completionRate.textContent = `${percentage}%`;
    elements.progressBar.style.width = `${percentage}%`;
    elements.todayDoneCount.value = String(todayCompleted);
    elements.streakCount.textContent = `${streak} days`;
}

function applyPreferences() {
    let theme = state.prefs.theme;
    if (theme === "system") {
        theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }

    document.documentElement.setAttribute("data-theme", theme);
    document.body.classList.toggle("high-contrast", Boolean(state.prefs.highContrast));

    document.documentElement.style.setProperty("--accent", state.prefs.accent);
    document.documentElement.style.setProperty("--accent-strong", darkenHex(state.prefs.accent, 22));

    elements.themeSelect.value = state.prefs.theme;
    elements.accentColorInput.value = state.prefs.accent;
    elements.contrastToggleBtn.textContent = `High Contrast: ${state.prefs.highContrast ? "On" : "Off"}`;
}

function cycleTheme() {
    const order = ["light", "dark", "system"];
    const index = order.indexOf(state.prefs.theme);
    state.prefs.theme = order[(index + 1) % order.length];
    savePreferences();
    applyPreferences();
    announce(`Theme changed to ${state.prefs.theme}`);
}

function queueSyncChange(type, payload) {
    state.syncQueue.push({
        id: crypto.randomUUID(),
        type,
        payload,
        queuedAt: Date.now()
    });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(state.syncQueue));
}

function syncNow(userInitiated) {
    if (!navigator.onLine) {
        updateSyncStatus("Offline: sync queued");
        if (userInitiated) {
            announce("You are offline. Changes are queued.");
        }
        return;
    }

    if (!state.profile.signedIn) {
        updateSyncStatus("No profile saved: using local mode");
        if (userInitiated) {
            announce("Save a profile name to use sync-ready mode");
        }
        return;
    }

    if (!state.syncQueue.length) {
        updateSyncStatus("Synced: no pending changes");
        return;
    }

    state.syncQueue = [];
    state.profile.lastSyncedAt = Date.now();
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(state.syncQueue));
    localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
    updateSyncStatus("Synced to local adapter");
    if (userInitiated) {
        announce("Sync completed with local adapter");
    }
}

function updateSyncStatus(message) {
    if (message) {
        elements.syncStatus.textContent = `Sync status: ${message}`;
        return;
    }
    if (!state.profile.signedIn) {
        elements.syncStatus.textContent = "Sync status: Local-only mode";
        return;
    }
    if (!state.profile.lastSyncedAt) {
        elements.syncStatus.textContent = "Sync status: Profile ready, waiting for sync";
        return;
    }
    elements.syncStatus.textContent = `Sync status: Last synced ${new Date(state.profile.lastSyncedAt).toLocaleString()}`;
}

function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        return;
    }

    navigator.serviceWorker.register("./sw.js").catch(() => {
        // Keep app usable even if SW registration fails.
    });
}

function addCompletionLog(dateKey) {
    state.completionLog.push(dateKey);
    if (state.completionLog.length > 5000) {
        state.completionLog = state.completionLog.slice(-5000);
    }
}

function calculateStreak(logEntries) {
    if (!logEntries.length) {
        return 0;
    }

    const uniqueDays = new Set(logEntries);
    let current = new Date();
    current.setHours(0, 0, 0, 0);
    let streak = 0;

    while (true) {
        const key = dateToKey(current);
        if (uniqueDays.has(key)) {
            streak += 1;
            current.setDate(current.getDate() - 1);
            continue;
        }
        break;
    }

    return streak;
}

function normalizeTask(task) {
    return {
        id: task && task.id ? String(task.id) : crypto.randomUUID(),
        title: task && task.title ? String(task.title).trim() : "",
        completed: Boolean(task && task.completed),
        createdAt: Number(task && task.createdAt) || Date.now(),
        completedAt: Number(task && task.completedAt) || 0,
        dueDate: task && task.dueDate ? String(task.dueDate) : "",
        priority: sanitizeOption(task && task.priority, ["high", "medium", "low"], "medium"),
        category: sanitizeOption(task && task.category, ["personal", "work", "study", "health", "other"], "personal"),
        recurrence: sanitizeOption(task && task.recurrence, ["none", "daily", "weekly", "monthly"], "none"),
        reminder: sanitizeOption(task && task.reminder, ["none", "atTime", "5m", "15m", "1h", "1d"], "none"),
        tags: Array.isArray(task && task.tags) ? task.tags.map((entry) => String(entry).toLowerCase()).slice(0, 10) : [],
        notes: task && task.notes ? String(task.notes).slice(0, 600) : "",
        attachment: sanitizeAttachment(task && task.attachment ? String(task.attachment) : ""),
        reminderSentFor: task && task.reminderSentFor ? String(task.reminderSentFor) : ""
    };
}

function sanitizeOption(value, allowed, fallback) {
    if (!value) {
        return fallback;
    }
    const normalized = String(value).toLowerCase();
    return allowed.includes(normalized) ? normalized : fallback;
}

function sanitizeAttachment(value) {
    const trimmed = String(value || "").trim();
    if (!trimmed) {
        return "";
    }
    try {
        const url = new URL(trimmed);
        return url.href;
    } catch (error) {
        return "";
    }
}

function parseTags(value) {
    if (!value) {
        return [];
    }
    const seen = new Set();
    return value
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => entry.length > 0)
        .filter((entry) => {
            if (seen.has(entry)) {
                return false;
            }
            seen.add(entry);
            return true;
        })
        .slice(0, 10);
}

function isOverdue(task) {
    if (!task.dueDate) {
        return false;
    }
    const due = new Date(task.dueDate + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
}

function getPriorityRank(priority) {
    if (priority === "high") {
        return 3;
    }
    if (priority === "medium") {
        return 2;
    }
    return 1;
}

function getDueTime(task) {
    if (!task.dueDate) {
        return Number.MAX_SAFE_INTEGER;
    }
    const date = new Date(task.dueDate + "T00:00:00");
    const time = date.getTime();
    return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

function shiftDate(baseDateKey, recurrence) {
    const date = new Date(baseDateKey + "T00:00:00");
    if (recurrence === "daily") {
        date.setDate(date.getDate() + 1);
    } else if (recurrence === "weekly") {
        date.setDate(date.getDate() + 7);
    } else if (recurrence === "monthly") {
        date.setMonth(date.getMonth() + 1);
    }
    return dateToKey(date);
}

function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, delta) {
    return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function dateToKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function todayKey() {
    return dateToKey(new Date());
}

function clampNumber(value, min, max, fallback) {
    if (!Number.isFinite(value)) {
        return fallback;
    }
    return Math.min(Math.max(Math.round(value), min), max);
}

function announce(message) {
    elements.statusMessage.textContent = message;
}

function darkenHex(hex, amount) {
    const cleaned = hex.replace("#", "");
    const parsed = cleaned.length === 3
        ? cleaned.split("").map((c) => c + c).join("")
        : cleaned;
    const number = parseInt(parsed, 16);
    if (Number.isNaN(number)) {
        return "#0a7768";
    }

    const r = Math.max(0, ((number >> 16) & 0xff) - amount);
    const g = Math.max(0, ((number >> 8) & 0xff) - amount);
    const b = Math.max(0, (number & 0xff) - amount);
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function capitalize(value) {
    if (!value) {
        return "";
    }
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDate(value) {
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}