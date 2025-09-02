# Personal Planner UI
[![Visual Studio Code](https://custom-icon-badges.demolab.com/badge/Visual%20Studio%20Code-0078d7.svg?logo=vsc&logoColor=white)](https://code.visualstudio.com/)
[![Angular](https://img.shields.io/badge/Angular-%23DD0031.svg?logo=angular&logoColor=white)](https://angular.dev/)
[![Angular CLI](https://img.shields.io/badge/Angular_CLI-DD0031?logo=angular&logoColor=white)](https://angular.dev/tools/cli)
[![NodeJS](https://img.shields.io/badge/Node.js-6DA55F?logo=node.js&logoColor=white)](https://nodejs.org/en)
[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=fff)](https://www.npmjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![HTML](https://img.shields.io/badge/HTML-%23E34F26.svg?logo=html5&logoColor=white)](#)
[![CSS](https://img.shields.io/badge/CSS-639?logo=css&logoColor=fff)](#)

Welcome to the Personal Planner UI! This is a single-page application built with Angular that provides a comprehensive interface for managing your daily tasks, events, and journal entries. It features a full-sized calendar for a high-level overview and a detailed day view to manage your schedule.

## ✨ Features

* **Dynamic Calendar**: A monthly and weekly calendar powered by FullCalendar that displays a summary of your schedule.
* **Detailed Day View**: Click any day to see a detailed breakdown of all tasks, events, and journal entries.
* **Task Management**:
    * Create, edit, and delete tasks with due dates and optional start/end times.
    * Mark tasks as complete.
    * Support for recurring tasks (daily or weekly).
    * Track time spent on tasks with a built-in timer.
* **Event Scheduling**:
    * Create, edit, and delete events with specific start and end times.
* **Journaling**:
    * Log different types of journal entries:
        * **Mood**: Record how you're feeling.
        * **Meal**: Keep track of what you've eaten.
        * **Sleep**: Log your sleep and wake times.
* **Modern & Responsive**: A clean, dark-themed interface that works across devices.

---

## 🛠️ Technologies Used

* **Angular**: The core framework for building the application.
* **TypeScript**: For robust, type-safe code.
* **FullCalendar**: For the rich, interactive calendar view.
* **Angular Signals**: For modern, fine-grained reactive state management.
* **RxJS**: For handling asynchronous operations and events.

---

## 🚀 Getting Started

### Prerequisites

* Node.js and npm
* Angular CLI (`npm install -g @angular/cli`)
* A running instance of the [Personal Planner backend API](https://github.com/EricBrown589/personal-planner). The frontend is configured to connect to the API at `http://127.0.0.1:5000`.

### Installation and Setup

1.  **Clone the repository:**
    ```bash
    git clone [https://github.com/ericbrown589/personal-planner-ui.git](https://github.com/ericbrown589/personal-planner-ui.git)
    ```
2.  **Navigate to the project directory:**
    ```bash
    cd personal-planner-ui
    ```
3.  **Install the dependencies:**
    ```bash
    npm install
    ```
4.  **Run the development server:**
    ```bash
    npm start
    ```
5.  Open your browser and navigate to `http://localhost:4200/`.

---

## 📜 Available Scripts

The following scripts are defined in `package.json`:

* `npm start`: Starts the development server.
* `npm run build`: Builds the application for production.
* `npm run watch`: Builds the app in development mode and watches for file changes.
* `npm test`: Runs unit tests with Karma and Jasmine.

---


## 📂 Project Structure

```
└───src
    │   index.html
    │   main.ts
    │   styles.css
    │
    └───app
        │   app.config.ts
        │   app.css
        │   app.html
        │   app.routes.ts
        │   app.spec.ts
        │   app.ts
        │
        ├───Models
        │       data.ts
        │
        └───Services
                planner-service.spec.ts
                planner-service.ts
```

---

## 🔌 API

The application communicates with a backend API for data persistence. The service definitions are located in `src/app/Services/planner-service.ts`.

### Tasks

| Method | Endpoint      | Description                                          |
| :----- | :------------ | :--------------------------------------------------- |
| `GET`  | `/tasks`      | Retrieves all tasks.                                 |
| `POST` | `/tasks`      | Creates a new task.                                  |
| `PUT`  | `/tasks/:id`  | Updates an existing task.                            |
| `DELETE`| `/tasks/:id`  | Deletes a task. A query param (`apply_to=all_future`) can be used for recurring tasks. |

### Events

| Method | Endpoint     | Description               |
| :----- | :----------- | :------------------------ |
| `GET`  | `/events`    | Retrieves all events.     |
| `POST` | `/events`    | Creates a new event.      |
| `PUT`  | `/events/:id`| Updates an existing event.|
| `DELETE`| `/events/:id`| Deletes an event.         |

### Journal Entries

| Method | Endpoint      | Description                     |
| :----- | :------------ | :------------------------------ |
| `GET`  | `/journal`    | Retrieves all journal entries.  |
| `POST` | `/journal`    | Creates a new journal entry.    |
| `PUT`  | `/journal/:id`| Updates an existing journal entry.|
| `DELETE`| `/journal/:id`| Deletes a journal entry.        |

---
