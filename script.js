/* ============================================
   TaskFlow — To-Do List App
   Core Application Logic
   Built with vanilla JavaScript
   ============================================ */

(function () {
    'use strict';

    /* ---- Constants ---- */
    const STORAGE_KEY = 'taskflow_tasks';
    const TOAST_DURATION = 3000;

    /* ---- DOM References ---- */
    const DOM = {
        taskForm: document.getElementById('taskForm'),
        taskInput: document.getElementById('taskInput'),
        taskPriority: document.getElementById('taskPriority'),
        taskCategory: document.getElementById('taskCategory'),
        taskDueDate: document.getElementById('taskDueDate'),
        taskList: document.getElementById('taskList'),
        emptyState: document.getElementById('emptyState'),
        validationMsg: document.getElementById('validationMsg'),
        searchInput: document.getElementById('searchInput'),
        sortSelect: document.getElementById('sortSelect'),
        filterBtns: document.querySelectorAll('.filter-btn'),
        bulkActions: document.getElementById('bulkActions'),
        clearCompletedBtn: document.getElementById('clearCompletedBtn'),
        clearAllBtn: document.getElementById('clearAllBtn'),
        totalTasks: document.getElementById('totalTasks'),
        completedTasks: document.getElementById('completedTasks'),
        pendingTasks: document.getElementById('pendingTasks'),
        progressRing: document.getElementById('progressRing'),
        progressText: document.getElementById('progressText'),
        confirmModal: document.getElementById('confirmModal'),
        modalTitle: document.getElementById('modalTitle'),
        modalMessage: document.getElementById('modalMessage'),
        modalConfirm: document.getElementById('modalConfirm'),
        modalCancel: document.getElementById('modalCancel'),
        toastContainer: document.getElementById('toastContainer'),
    };

    /* ---- State ---- */
    let tasks = [];
    let currentFilter = 'all';
    let currentSort = 'newest';
    let searchQuery = '';
    let pendingConfirmAction = null;

    /* ============================================
       Utility Functions
       ============================================ */

    /** Generate a unique ID */
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
    }

    /** Format a date string for display */
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T00:00:00');
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    /** Format a timestamp for display */
    function formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return date.toLocaleDateString('en-US', options);
    }

    /** Check if a due date is overdue */
    function isOverdue(dateStr) {
        if (!dateStr) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(dateStr + 'T00:00:00');
        return dueDate < today;
    }

    /** Sanitize user input to prevent XSS */
    function sanitize(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /* ============================================
       Local Storage
       ============================================ */

    /** Load tasks from localStorage */
    function loadTasks() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            tasks = data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Error loading tasks:', e);
            tasks = [];
            showToast('Failed to load saved tasks.', 'error');
        }
    }

    /** Save tasks to localStorage */
    function saveTasks() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch (e) {
            console.error('Error saving tasks:', e);
            showToast('Failed to save tasks.', 'error');
        }
    }

    /* ============================================
       Validation
       ============================================ */

    /** Validate task input and return trimmed text or null */
    function validateInput(text) {
        const trimmed = text.trim();

        if (!trimmed) {
            showValidation('Please enter a task description.', 'error');
            return null;
        }

        if (trimmed.length < 2) {
            showValidation('Task must be at least 2 characters long.', 'error');
            return null;
        }

        if (trimmed.length > 200) {
            showValidation('Task must be 200 characters or fewer.', 'error');
            return null;
        }

        /* Check for duplicate tasks */
        const duplicate = tasks.find(
            (t) => t.text.toLowerCase() === trimmed.toLowerCase() && !t.completed
        );
        if (duplicate) {
            showValidation('This task already exists!', 'error');
            return null;
        }

        hideValidation();
        return trimmed;
    }

    /** Show a validation message */
    function showValidation(message, type) {
        DOM.validationMsg.textContent = message;
        DOM.validationMsg.className = 'validation-message show ' + type;
        DOM.taskInput.style.borderColor = type === 'error' ? 'var(--danger)' : 'var(--success)';

        /* Auto-hide after 3 seconds */
        clearTimeout(showValidation._timer);
        showValidation._timer = setTimeout(hideValidation, 3000);
    }

    /** Hide the validation message */
    function hideValidation() {
        DOM.validationMsg.className = 'validation-message';
        DOM.taskInput.style.borderColor = '';
    }

    /* ============================================
       Task CRUD Operations
       ============================================ */

    /** Add a new task */
    function addTask(text, priority, category, dueDate) {
        const task = {
            id: generateId(),
            text: text,
            completed: false,
            priority: priority || 'medium',
            category: category || 'general',
            dueDate: dueDate || '',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        tasks.unshift(task);
        saveTasks();
        renderTasks();
        updateStats();
        showToast('Task added successfully!', 'success');
    }

    /** Toggle task completion */
    function toggleTask(id) {
        const task = tasks.find((t) => t.id === id);
        if (!task) return;

        task.completed = !task.completed;
        task.updatedAt = Date.now();
        saveTasks();
        renderTasks();
        updateStats();

        showToast(
            task.completed ? 'Task marked as completed!' : 'Task marked as pending.',
            'info'
        );
    }

    /** Delete a task */
    function deleteTask(id) {
        const index = tasks.findIndex((t) => t.id === id);
        if (index === -1) return;

        /* Animate removal */
        const taskEl = document.querySelector(`[data-id="${id}"]`);
        if (taskEl) {
            taskEl.classList.add('removing');
            setTimeout(() => {
                tasks.splice(index, 1);
                saveTasks();
                renderTasks();
                updateStats();
                showToast('Task deleted.', 'info');
            }, 350);
        } else {
            tasks.splice(index, 1);
            saveTasks();
            renderTasks();
            updateStats();
        }
    }

    /** Enter edit mode for a task */
    function editTask(id) {
        const task = tasks.find((t) => t.id === id);
        if (!task) return;

        const taskEl = document.querySelector(`[data-id="${id}"]`);
        if (!taskEl) return;

        const contentEl = taskEl.querySelector('.task-content');
        const originalText = task.text;

        contentEl.innerHTML = `
            <input type="text" class="task-edit-input" value="${sanitize(task.text)}" maxlength="200" autofocus>
            <div class="edit-actions">
                <button class="btn btn-add edit-save-btn" style="padding: 6px 14px; font-size: 0.8rem;">Save</button>
                <button class="btn btn-outline edit-cancel-btn" style="padding: 6px 14px; font-size: 0.8rem;">Cancel</button>
            </div>
        `;

        const input = contentEl.querySelector('.task-edit-input');
        const saveBtn = contentEl.querySelector('.edit-save-btn');
        const cancelBtn = contentEl.querySelector('.edit-cancel-btn');

        /* Focus and select all text */
        input.focus();
        input.select();

        /** Save the edit */
        function saveEdit() {
            const newText = input.value.trim();
            if (!newText) {
                input.style.borderColor = 'var(--danger)';
                input.focus();
                return;
            }
            if (newText.length < 2) {
                input.style.borderColor = 'var(--danger)';
                input.focus();
                return;
            }

            task.text = newText;
            task.updatedAt = Date.now();
            saveTasks();
            renderTasks();
            showToast('Task updated!', 'success');
        }

        /** Cancel the edit */
        function cancelEdit() {
            task.text = originalText;
            renderTasks();
        }

        saveBtn.addEventListener('click', saveEdit);
        cancelBtn.addEventListener('click', cancelEdit);

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveEdit();
            }
            if (e.key === 'Escape') {
                cancelEdit();
            }
        });
    }

    /** Clear all completed tasks */
    function clearCompleted() {
        const completedCount = tasks.filter((t) => t.completed).length;
        if (completedCount === 0) {
            showToast('No completed tasks to clear.', 'info');
            return;
        }

        showConfirmModal(
            'Clear Completed Tasks?',
            `This will remove ${completedCount} completed task${completedCount > 1 ? 's' : ''}.`,
            () => {
                tasks = tasks.filter((t) => !t.completed);
                saveTasks();
                renderTasks();
                updateStats();
                showToast(`${completedCount} completed task${completedCount > 1 ? 's' : ''} cleared.`, 'success');
            }
        );
    }

    /** Clear all tasks */
    function clearAll() {
        if (tasks.length === 0) {
            showToast('No tasks to clear.', 'info');
            return;
        }

        showConfirmModal(
            'Clear All Tasks?',
            `This will permanently delete all ${tasks.length} task${tasks.length > 1 ? 's' : ''}.`,
            () => {
                tasks = [];
                saveTasks();
                renderTasks();
                updateStats();
                showToast('All tasks cleared.', 'success');
            }
        );
    }

    /* ============================================
       Filtering, Sorting & Searching
       ============================================ */

    /** Get filtered, searched, and sorted tasks */
    function getProcessedTasks() {
        let result = [...tasks];

        /* Filter */
        if (currentFilter === 'pending') {
            result = result.filter((t) => !t.completed);
        } else if (currentFilter === 'completed') {
            result = result.filter((t) => t.completed);
        }

        /* Search */
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(
                (t) =>
                    t.text.toLowerCase().includes(query) ||
                    t.category.toLowerCase().includes(query) ||
                    t.priority.toLowerCase().includes(query)
            );
        }

        /* Sort */
        const priorityOrder = { high: 0, medium: 1, low: 2 };

        switch (currentSort) {
            case 'newest':
                result.sort((a, b) => b.createdAt - a.createdAt);
                break;
            case 'oldest':
                result.sort((a, b) => a.createdAt - b.createdAt);
                break;
            case 'priority':
                result.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
                break;
            case 'dueDate':
                result.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
                break;
            case 'alphabetical':
                result.sort((a, b) => a.text.localeCompare(b.text));
                break;
        }

        return result;
    }

    /* ============================================
       Rendering
       ============================================ */

    /** Render the task list */
    function renderTasks() {
        const processed = getProcessedTasks();

        DOM.taskList.innerHTML = '';

        if (processed.length === 0) {
            DOM.emptyState.classList.add('show');
            if (tasks.length > 0 && (searchQuery || currentFilter !== 'all')) {
                DOM.emptyState.querySelector('h3').textContent = 'No matching tasks';
                DOM.emptyState.querySelector('p').textContent = 'Try adjusting your search or filter.';
            } else {
                DOM.emptyState.querySelector('h3').textContent = 'No tasks yet';
                DOM.emptyState.querySelector('p').textContent = 'Add your first task above to get started!';
            }
        } else {
            DOM.emptyState.classList.remove('show');
        }

        processed.forEach((task, index) => {
            const li = createTaskElement(task, index);
            DOM.taskList.appendChild(li);
        });

        /* Show/hide bulk actions */
        if (tasks.length > 0) {
            DOM.bulkActions.classList.add('show');
        } else {
            DOM.bulkActions.classList.remove('show');
        }
    }

    /** Create a single task list item element */
    function createTaskElement(task, index) {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority}${task.completed ? ' completed' : ''}`;
        li.dataset.id = task.id;
        li.style.animationDelay = `${index * 0.04}s`;

        /* Priority badge label */
        const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);

        /* Category badge */
        const categoryLabel = task.category.charAt(0).toUpperCase() + task.category.slice(1);

        /* Due date badge */
        let dueBadge = '';
        if (task.dueDate) {
            const overdue = isOverdue(task.dueDate) && !task.completed;
            dueBadge = `
                <span class="task-badge badge-due${overdue ? ' overdue' : ''}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    ${overdue ? 'Overdue' : formatDate(task.dueDate)}
                </span>
            `;
        }

        li.innerHTML = `
            <label class="task-checkbox">
                <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}">
                <span class="checkmark">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </span>
            </label>
            <div class="task-content">
                <p class="task-text">${sanitize(task.text)}</p>
                <div class="task-meta">
                    <span class="task-badge badge-priority-${task.priority}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                            <line x1="4" y1="22" x2="4" y2="15"></line>
                        </svg>
                        ${priorityLabel}
                    </span>
                    <span class="task-badge badge-category">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                            <line x1="7" y1="7" x2="7.01" y2="7"></line>
                        </svg>
                        ${categoryLabel}
                    </span>
                    ${dueBadge}
                    <span class="task-date">${formatTimestamp(task.createdAt)}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" title="Edit task" aria-label="Edit task">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="action-btn delete-btn" title="Delete task" aria-label="Delete task">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                </button>
            </div>
        `;

        /* Event listeners */
        const checkbox = li.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', () => toggleTask(task.id));

        const editBtn = li.querySelector('.edit-btn');
        editBtn.addEventListener('click', () => editTask(task.id));

        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        return li;
    }

    /* ============================================
       Stats & Progress
       ============================================ */

    /** Update the stats bar */
    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter((t) => t.completed).length;
        const pending = total - completed;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        /* Animate number changes */
        animateNumber(DOM.totalTasks, total);
        animateNumber(DOM.completedTasks, completed);
        animateNumber(DOM.pendingTasks, pending);

        /* Update progress ring */
        DOM.progressRing.setAttribute('stroke-dasharray', `${percentage}, 100`);
        DOM.progressText.textContent = `${percentage}%`;
    }

    /** Animate a number change */
    function animateNumber(el, target) {
        const current = parseInt(el.textContent) || 0;
        if (current === target) return;

        const duration = 400;
        const start = performance.now();

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            /* Ease out */
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(current + (target - current) * eased);

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    /* ============================================
       Confirmation Modal
       ============================================ */

    /** Show the confirmation modal */
    function showConfirmModal(title, message, onConfirm) {
        DOM.modalTitle.textContent = title;
        DOM.modalMessage.textContent = message;
        pendingConfirmAction = onConfirm;
        DOM.confirmModal.classList.add('show');
        DOM.modalConfirm.focus();
    }

    /** Hide the confirmation modal */
    function hideConfirmModal() {
        DOM.confirmModal.classList.remove('show');
        pendingConfirmAction = null;
    }

    /* ============================================
       Toast Notifications
       ============================================ */

    /** Show a toast notification */
    function showToast(message, type) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type || 'info'}`;

        let iconPath = '';
        switch (type) {
            case 'success':
                iconPath = '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>';
                break;
            case 'error':
                iconPath = '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>';
                break;
            default:
                iconPath = '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>';
                break;
        }

        toast.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                ${iconPath}
            </svg>
            <span>${sanitize(message)}</span>
        `;

        DOM.toastContainer.appendChild(toast);

        /* Auto-remove */
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, TOAST_DURATION);
    }

    /* ============================================
       Event Listeners
       ============================================ */

    /** Form submission — add task */
    DOM.taskForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const text = validateInput(DOM.taskInput.value);
        if (!text) {
            DOM.taskInput.focus();
            return;
        }

        const priority = DOM.taskPriority.value;
        const category = DOM.taskCategory.value;
        const dueDate = DOM.taskDueDate.value;

        addTask(text, priority, category, dueDate);

        /* Reset form */
        DOM.taskInput.value = '';
        DOM.taskPriority.value = 'medium';
        DOM.taskCategory.value = 'general';
        DOM.taskDueDate.value = '';
        DOM.taskInput.focus();
    });

    /** Filter buttons */
    DOM.filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            DOM.filterBtns.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    /** Sort select */
    DOM.sortSelect.addEventListener('change', () => {
        currentSort = DOM.sortSelect.value;
        renderTasks();
    });

    /** Search input */
    let searchDebounce = null;
    DOM.searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
            searchQuery = DOM.searchInput.value.trim();
            renderTasks();
        }, 250);
    });

    /** Bulk actions */
    DOM.clearCompletedBtn.addEventListener('click', clearCompleted);
    DOM.clearAllBtn.addEventListener('click', clearAll);

    /** Modal actions */
    DOM.modalConfirm.addEventListener('click', () => {
        if (pendingConfirmAction) {
            pendingConfirmAction();
        }
        hideConfirmModal();
    });

    DOM.modalCancel.addEventListener('click', hideConfirmModal);

    DOM.confirmModal.addEventListener('click', (e) => {
        if (e.target === DOM.confirmModal) {
            hideConfirmModal();
        }
    });

    /** Keyboard shortcuts */
    document.addEventListener('keydown', (e) => {
        /* Escape to close modal */
        if (e.key === 'Escape' && DOM.confirmModal.classList.contains('show')) {
            hideConfirmModal();
        }

        /* Ctrl/Cmd + K to focus search */
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            DOM.searchInput.focus();
        }

        /* "/" to focus task input (when not already in an input) */
        if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
            e.preventDefault();
            DOM.taskInput.focus();
        }
    });

    /* ============================================
       Initialization
       ============================================ */

    function init() {
        loadTasks();
        renderTasks();
        updateStats();

        /* Set minimum date to today for the due date input */
        const today = new Date().toISOString().split('T')[0];
        DOM.taskDueDate.setAttribute('min', today);
    }

    /* Start the app */
    init();
})();
