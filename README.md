# TaskFlow — To-Do List App

A modern, feature-rich to-do list web application built with **pure HTML, CSS, and vanilla JavaScript**. No frameworks, no libraries — just clean, professional code.

![TaskFlow Preview](https://img.shields.io/badge/Tech-HTML%20%7C%20CSS%20%7C%20JavaScript-blue)

---

## How to Run

1. **Download/Extract** the project files to a folder on your computer.
2. **Open `index.html`** in any modern web browser (Chrome, Firefox, Edge, Safari).
3. That's it! No build tools, no server, no installation required.

> Alternatively, you can use a local development server like VS Code's **Live Server** extension for the best experience.

---

## Features

### Core Functionality
- **Add Tasks** — Enter a task description and click "Add" or press Enter.
- **Edit Tasks** — Click the edit (pencil) icon to modify any task inline. Press Enter to save or Escape to cancel.
- **Delete Tasks** — Click the trash icon to remove a task with a smooth exit animation.
- **Complete Tasks** — Check/uncheck the custom checkbox to toggle task completion.

### Validation
- Prevents adding empty or whitespace-only tasks.
- Minimum 2 characters, maximum 200 characters.
- Duplicate detection for active tasks.
- Clear, animated error/success feedback messages.

### Local Storage Persistence
- All tasks are automatically saved to `localStorage`.
- Tasks persist across page refreshes and browser restarts.
- Graceful error handling for storage failures.

### Responsive Design
- Fully responsive layout using CSS media queries.
- Optimized for desktop, tablet, and mobile devices.
- Touch-friendly controls on mobile.
- Print-friendly styles included.

### Additional Features
- **Task Prioritization** — Assign Low, Medium, or High priority to each task with color-coded indicators.
- **Task Categories** — Organize tasks into General, Work, Personal, Shopping, or Health categories.
- **Due Dates** — Set optional due dates with overdue detection and visual alerts.
- **Search** — Real-time search across task text, category, and priority.
- **Filter** — View All, Pending, or Completed tasks.
- **Sort** — Sort by Newest, Oldest, Priority, Due Date, or Alphabetical order.
- **Statistics Dashboard** — Live counters for Total, Completed, and Pending tasks with an animated progress ring.
- **Bulk Actions** — Clear all completed tasks or clear everything with confirmation modals.
- **Toast Notifications** — Non-intrusive feedback for every action.
- **Keyboard Shortcuts**:
  - `/` — Focus the task input
  - `Ctrl + K` — Focus search
  - `Escape` — Close modals or cancel editing
- **Smooth Animations** — Slide-in, fade, and removal animations throughout.
- **Glassmorphism UI** — Modern frosted-glass design with gradient accents.
- **Dark Theme** — Elegant dark color scheme that's easy on the eyes.

---

## Project Structure

```
to-do-list/
├── index.html    — Application markup and structure
├── style.css     — Complete styling, animations, and responsive design
├── script.js     — Application logic, CRUD operations, and localStorage
└── README.md     — Project documentation (this file)
```

---

## Technologies Used

| Technology  | Purpose                                      |
|-------------|----------------------------------------------|
| HTML5       | Semantic structure and accessibility          |
| CSS3        | Styling, animations, glassmorphism, responsive design |
| JavaScript  | DOM manipulation, localStorage, event handling |
| Google Fonts| Inter typeface for clean typography           |

---

## Browser Compatibility

- Google Chrome (latest)
- Mozilla Firefox (latest)
- Microsoft Edge (latest)
- Safari (latest)

---

## Author

Built as an intermediate-level front-end web development project.
