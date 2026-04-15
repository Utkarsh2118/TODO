# TaskFlow TODO App

A modern, responsive TODO website built with plain HTML, CSS, and JavaScript.

## Project Structure

- `index.html` - App structure and UI layout
- `styles.css` - App styling, theme, and responsive design
- `app.js` - Task logic, storage, filters, sorting, and import/export

## Features

- Create tasks with:
  - title
  - due date
  - priority (High, Medium, Low)
  - category (Personal, Work, Study, Health, Other)
- Mark tasks as complete/incomplete
- Edit and delete individual tasks
- Search tasks by title
- Filter by status (All, Active, Completed)
- Filter by category
- Sort tasks by:
  - newest
  - oldest
  - due soon
  - priority
  - alphabetical
- Overdue detection and overdue count
- Bulk actions:
  - clear completed
  - toggle all complete/incomplete
  - delete all tasks
- Progress panel with:
  - total tasks
  - active tasks
  - completed tasks
  - overdue tasks
  - completion percentage
- Data persistence using browser localStorage
- JSON backup support:
  - export tasks to JSON
  - import tasks from JSON

## How To Run

1. Open `index.html` in your browser.
2. Start creating and managing tasks.

No server or package installation is required.

## Data Storage

Tasks are stored in browser localStorage using key:

`taskflow.todo.items`

Clearing browser storage for this site will remove saved tasks.

## Browser Support

Works in all modern browsers that support:

- localStorage
- FileReader API
- Blob and URL.createObjectURL

## Future Improvements

- Drag-and-drop reordering
- Due-date reminders
- Recurring tasks
- Dark/light theme toggle

## Selected Next Features (Roadmap)

Chosen feature set: `1, 5, 7, 9, 10, 14, 15, 16, 19, 20`

1. Recurring tasks
  - Daily/weekly/monthly repeat rules
  - Auto-create next occurrence after completion

2. Calendar view
  - Month and week layout for due tasks
  - Click a day to filter tasks

3. Reminder notifications
  - Browser notifications for upcoming and overdue tasks
  - User-configurable reminder timing

4. Notes and attachments
  - Add detailed notes to each task
  - Attach links/files metadata to tasks

5. Tags with color labels
  - Multiple tags per task
  - Tag-based filtering and quick search

6. Streaks and goals
  - Daily completion goal tracking
  - Streak counter and weekly consistency stats

7. Offline-first and sync-ready architecture
  - Keep working offline with local caching
  - Prepare sync conflict strategy for future cloud support

8. Multi-device user accounts
  - Optional login/signup flow
  - Cross-device task sync

9. Accessibility upgrades
  - Improved keyboard navigation and focus handling
  - Better ARIA labels and high-contrast support

10. Theme customization
  - Light/dark themes
  - User-selectable accent palette and saved preferences

## Suggested Build Order

1. Recurring tasks + tags
2. Calendar view + reminders
3. Notes/attachments + accessibility upgrades
4. Streaks/goals + themes
5. Offline-first architecture + account sync
