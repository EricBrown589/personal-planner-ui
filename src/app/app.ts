import { Component, OnInit, ChangeDetectionStrategy, signal, computed, effect, inject, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Calendar, EventClickArg, EventInput, EventSourceFuncArg, DayCellMountArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { DateClickArg } from '@fullcalendar/interaction';
import { PlannerService } from './Services/planner-service';
import { Task, Event, JournalEntry } from './Models/data';
import { forkJoin, interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, TitleCasePipe, DatePipe],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  // ==========================================================================
  // Component Properties
  // ==========================================================================
  @ViewChild('calendar') calendarEl!: ElementRef;
  private calendar: Calendar | undefined;
  private plannerService = inject(PlannerService);
  private timerSubscription: Subscription | undefined;

  // --- State Signals ---
  tasks = signal<Task[]>([]);
  events = signal<Event[]>([]);
  journalEntries = signal<JournalEntry[]>([]);
  selectedDate = signal<string | null>(null);
  isLoading = signal(true);
  showTaskTimeInputs = signal(false);
  
  // --- UI State for Modals ---
  editingItem = signal<Task | Event | JournalEntry | null>(null);
  itemToDelete = signal<Task | null>(null); // For recurring task confirmation

  // --- Timer State ---
  activeTimerTaskId = signal<number | null>(null);
  
  // --- Form Models ---
  newTask: Task;
  newEvent: Event;
  newJournalEntry: JournalEntry;
  
  // ==========================================================================
  // Computed Signals for Derived State
  // ==========================================================================
  /** Generates a detailed list of events for FullCalendar's week view. */
  detailedCalendarEvents = computed(() => [
    ...this.tasks().map(t => ({ 
      title: t.title, start: t.start_time, end: t.end_time,
      date: t.start_time ? undefined : t.due_date, allDay: !t.start_time,
      backgroundColor: t.is_completed ? '#4B5563' : 'var(--primary-color)',
      borderColor: t.is_completed ? '#4B5563' : 'var(--primary-color)',
      extendedProps: { type: 'task', original: t }
    })),
    ...this.events().map(e => ({ 
      title: e.title, start: e.start_time, end: e.end_time, 
      backgroundColor: 'var(--event-color)', borderColor: 'var(--event-color)',
      extendedProps: { type: 'event', original: e }
    })),
    ...this.journalEntries().map(j => ({
      title: this.formatJournalEntry(j), date: j.timestamp.split('T')[0], allDay: true,
      backgroundColor: 'var(--journal-color)', borderColor: 'var(--journal-color)',
      extendedProps: { type: 'journal', original: j }
    }))
  ]);

  /** Groups all items by date for efficient lookups by other computed signals. */
  private allItemsByDate = computed(() => { 
    const entriesByDate = new Map<string, { tasks: Task[], events: Event[], journalEntries: JournalEntry[] }>();
    const addItem = (dateStr: string | undefined, item: Task | Event | JournalEntry, type: 'task' | 'event' | 'journal') => {
      if (!dateStr) return;
      const date = dateStr.split('T')[0];
      if (!entriesByDate.has(date)) entriesByDate.set(date, { tasks: [], events: [], journalEntries: [] });
      const dayData = entriesByDate.get(date)!;
      if (type === 'task') dayData.tasks.push(item as Task);
      else if (type === 'event') dayData.events.push(item as Event);
      else if (type === 'journal') dayData.journalEntries.push(item as JournalEntry);
    };
    // A timed task's start_time takes precedence over its due_date for grouping.
    this.tasks().forEach(t => addItem(t.start_time || t.due_date, t, 'task')); 
    this.events().forEach(e => addItem(e.start_time, e, 'event'));
    this.journalEntries().forEach(j => addItem(j.timestamp, j, 'journal'));
    return entriesByDate;
  });

  /** Generates a less-detailed summary of events for FullCalendar's month view. */
  monthViewSummaryEvents = computed(() => {
    const summaryEvents: any[] = [];
    for (const [date, dayData] of this.allItemsByDate().entries()) {
      if (dayData.tasks.length > 0) {
        const text = dayData.tasks.length === 1 ? dayData.tasks[0].title : `Tasks: ${dayData.tasks.length}`;
        summaryEvents.push({ title: text, date, allDay: true, backgroundColor: 'var(--primary-color)', borderColor: 'var(--primary-color)', classNames: ['fc-event-summary'] });
      }
      if (dayData.events.length > 0) {
        const text = dayData.events.length === 1 ? dayData.events[0].title : `Events: ${dayData.events.length}`;
        summaryEvents.push({ title: text, date, allDay: true, backgroundColor: 'var(--event-color)', borderColor: 'var(--event-color)', classNames: ['fc-event-summary'] });
      }
      if (dayData.journalEntries.length > 0) {
        const text = dayData.journalEntries.length === 1 ? this.formatJournalEntry(dayData.journalEntries[0]) : `Journal: ${dayData.journalEntries.length}`;
        summaryEvents.push({ title: text, date, allDay: true, backgroundColor: 'var(--journal-color)', borderColor: 'var(--journal-color)', classNames: ['fc-event-summary'] });
      }
    }
    return summaryEvents;
  });

  /** Efficiently gets all items for the selected day using the pre-grouped map. */
  selectedItemsForDay = computed(() => {  
    const date = this.selectedDate();
    if (!date) return { tasks: [], events: [], journalEntries: [] };
    return this.allItemsByDate().get(date) || { tasks: [], events: [], journalEntries: [] };
  });
  
  constructor() {
    this.newTask = this.resetNewTask();
    this.newEvent = this.resetNewEvent();
    this.newJournalEntry = this.resetNewJournalEntry();

    /**
     * An effect that automatically triggers a calendar refresh whenever the underlying
     * data signals (tasks, events, journalEntries) change.
     */
    effect(() => {
        this.tasks(); this.events(); this.journalEntries();
        if (this.calendar) {
           this.calendar.refetchEvents();
        }
    });
  }

  // ==========================================================================
  // Lifecycle Hooks
  // ==========================================================================
  ngOnInit() { this.loadAllData(); }
  ngAfterViewInit() { this.initializeCalendar(); }
  ngOnDestroy() { if (this.timerSubscription) this.timerSubscription.unsubscribe(); }

  // ==========================================================================
  // Calendar Methods
  // ==========================================================================
  initializeCalendar() {
    // Ensure the calendar element is available before initialization.
    if (this.calendarEl) {
        this.calendar = new Calendar(this.calendarEl.nativeElement, {
            plugins: [dayGridPlugin, interactionPlugin],
            initialView: 'dayGridMonth',
            headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,dayGridWeek' },
            height: 'auto',
            dateClick: (arg: DateClickArg) => this.selectedDate.set(arg.dateStr),
            // When an event is clicked, open the day view for that event's date.
            eventClick: (arg: EventClickArg) => {
              if (arg.event.start) {
                const dateStr = arg.event.start.toISOString().split('T')[0];
                this.selectedDate.set(dateStr);
              }
            },
            eventSources: [
              // This function provides events to the calendar dynamically based on the current view.
              (info: EventSourceFuncArg, successCallback: (events: EventInput[]) => void) => {
                const viewType = this.calendar?.view.type;
                if (viewType === 'dayGridWeek') {
                  successCallback(this.detailedCalendarEvents());
                } else if (viewType === 'dayGridMonth') {
                  successCallback(this.monthViewSummaryEvents());
                } else {
                  successCallback([]);
                }
              }
            ]
        });
        this.calendar.render();
    }
  }
  
  clearSelectedDay() { this.selectedDate.set(null); }

  // ==========================================================================
  // Data Loading & CRUD Methods
  // ==========================================================================
  /** Loads all initial data from the service in parallel. */
  loadAllData() {
    this.isLoading.set(true);
    // Use forkJoin to run all requests in parallel and wait for all to complete.
    forkJoin({
      tasks: this.plannerService.getTasks(),
      events: this.plannerService.getEvents(),
      journalEntries: this.plannerService.getJournalEntries(),
    }).subscribe(({ tasks, events, journalEntries }) => {
      this.tasks.set(tasks);
      this.events.set(events);
      this.journalEntries.set(journalEntries);
      this.isLoading.set(false);
    });
  }
  
  // --- Task Methods ---
  createTask() {
    if (!this.newTask.title.trim() || !this.newTask.due_date) return;
    const taskToCreate = { ...this.newTask };
    if (!this.showTaskTimeInputs()) {
      taskToCreate.start_time = undefined;
      taskToCreate.end_time = undefined;
    }
    this.plannerService.createTask(taskToCreate).subscribe(() => {
      this.loadTasks(); 
      // We refetch all tasks because creating a recurring task might generate multiple items on the backend.
      this.newTask = this.resetNewTask();
    });
  }
  
  toggleTaskCompletion(task: Task) {
    const updatedTask = { ...task, is_completed: !task.is_completed };
    this.plannerService.updateTask(updatedTask).subscribe(returned => this.updateLocalTask(returned));
  }
  
  /** Handles the delete button click, showing a confirmation modal for recurring tasks. */
  handleTaskDelete(task: Task) {
    if (task.is_recurring) {
      this.itemToDelete.set(task);
    } else {
      this.deleteTask(task.id!);
    }
  }

  deleteTask(id: number, applyTo?: 'this' | 'all_future') {
    // Refetch all tasks after deletion to correctly handle removing a series of recurring tasks.
    this.plannerService.deleteTask(id, applyTo).subscribe(() => {
      this.loadTasks();
      this.itemToDelete.set(null); // Close confirmation modal
    });
  }
  loadTasks() { this.plannerService.getTasks().subscribe(data => this.tasks.set(data)); }

  // --- Event Methods ---
  createEvent() {
    if (!this.newEvent.title.trim() || !this.newEvent.start_time) return;
    const { end_time, ...rest } = this.newEvent;
    const payload = { ...rest, ...(end_time && { end_time }) };
    this.plannerService.createEvent(payload).subscribe(newEvent => {
      this.events.update(current => [...current, newEvent]);
      this.newEvent = this.resetNewEvent();
    });
  }

  deleteEvent(id: number) {
    this.plannerService.deleteEvent(id).subscribe(() => this.events.update(e => e.filter(i => i.id !== id)));
  }

  // --- Journal Entry Methods ---
  createJournalEntry() {
    this.newJournalEntry.timestamp = new Date().toISOString();
    this.plannerService.createJournalEntry(this.newJournalEntry).subscribe(newEntry => {
      this.journalEntries.update(entries => [newEntry, ...entries]);
      this.newJournalEntry = this.resetNewJournalEntry();
    });
  }
  deleteJournalEntry(id: number) { this.plannerService.deleteJournalEntry(id).subscribe(() => this.journalEntries.update(e => e.filter(i => i.id !== id))); }
  
  /**
   * Handles changes to the journal entry type dropdown.
   * It's crucial to replace the entire `newJournalEntry` object to maintain a valid
   * state for the discriminated union and prevent 'type never' errors in the template.
   */
  onJournalTypeChange(newType: JournalEntry['entry_type']) {
    switch (newType) {
      case 'mood':
        this.newJournalEntry = { entry_type: 'mood', content: { mood: '' }, timestamp: '' };
        break;
      case 'meal':
        this.newJournalEntry = { entry_type: 'meal', content: { food: '' }, timestamp: '' };
        break;
      case 'sleep':
        this.newJournalEntry = { entry_type: 'sleep', content: { sleep_time: '', wake_time: '' }, timestamp: '' };
        break;
    }
  }
  // ==========================================================================
  // Timer Methods
  // ==========================================================================
  toggleTimer(task: Task) {
    if (this.activeTimerTaskId() === task.id) this.stopTimer();
    else if (task.id !== undefined) this.startTimer(task);
  }

  startTimer(task: Task) {
    if (task.id === undefined) return;
    this.stopTimer();
    this.activeTimerTaskId.set(task.id);
    // Update the time tracked every second.
    this.timerSubscription = interval(1000).subscribe(() => {
        this.tasks.update(currentTasks => 
            currentTasks.map(t => t.id === task.id ? { ...t, time_tracked_seconds: (t.time_tracked_seconds || 0) + 1 } : t)
        );
    });
  }

  stopTimer() {
    if (!this.activeTimerTaskId()) return;
    this.timerSubscription?.unsubscribe();
    const finishedTask = this.tasks().find(t => t.id === this.activeTimerTaskId());
    if (finishedTask) {
      this.plannerService.updateTask(finishedTask).subscribe(updatedTask => this.updateLocalTask(updatedTask));
    }
    this.activeTimerTaskId.set(null);
  }
  
  // ==========================================================================
  // Edit Modal Logic
  // ==========================================================================
  startEdit(item: Task | Event | JournalEntry) {
    // Create a deep copy to avoid mutating the original signal value during edit
    this.editingItem.set(JSON.parse(JSON.stringify(item)));
  }

  cancelEdit() {
    this.editingItem.set(null);
  }

  saveEdit() {
    const item = this.editingItem();
    if (!item) return;

    // Use custom type guard functions to reliably narrow the type of 'item'.
    // This is more robust than simple 'in' checks for complex union types,
    // which can sometimes fail to convince the TypeScript compiler.
    if (this.isTask(item)) {
      this.plannerService.updateTask(item).subscribe(updated => {
        this.updateLocalTask(updated);
        this.cancelEdit();
      });
    } else if (this.isJournalEntry(item)) {
      this.plannerService.updateJournalEntry(item).subscribe(updated => {
        this.journalEntries.update(entries => entries.map(e => e.id === updated.id ? updated : e));
        this.cancelEdit();
      });
    } else { // It must be an Event
      // At this point, TypeScript knows 'item' must be of type 'Event'.
      this.plannerService.updateEvent(item).subscribe(updated => {
        this.events.update(events => events.map(e => e.id === updated.id ? updated : e));
        this.cancelEdit();
      });
    }
  }

  // ==========================================================================
  // Utility & Helper Methods
  // ==========================================================================
  /** Formats a duration in seconds into a HH:MM:SS string. */
  formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  private isTask(item: any): item is Task {
    // 'is_recurring' is a property that only exists on the Task type.
    return 'is_recurring' in item;
  }

  private isJournalEntry(item: any): item is JournalEntry {
    // 'entry_type' is a property that only exists on the JournalEntry type.
    return 'entry_type' in item;
  }

  /** Creates a more descriptive title for a journal entry. */
  private formatJournalEntry(entry: JournalEntry): string {
    switch (entry.entry_type) {
        case 'mood': return `Mood: ${entry.content.mood}`;
        case 'meal': return `Meal: ${entry.content.food}`;
        case 'sleep':
            const format = (d: string) => d ? new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
            const sleep = format(entry.content.sleep_time);
            const wake = format(entry.content.wake_time);
            if (sleep && wake) return `Sleep: ${sleep} - ${wake}`;
            if (sleep) return `Slept at ${sleep}`;
            if (wake) return `Woke at ${wake}`;
            return 'Sleep Entry';
        default: return `Journal: ${(entry as any).entry_type}`;
    }
  }
  updateLocalTask(updatedTask: Task) { this.tasks.update(tasks => tasks.map(t => t.id === updatedTask.id ? updatedTask : t)); }
  
  private resetNewTask(): Task {
    return { title: '', due_date: new Date().toISOString().split('T')[0], is_recurring: false, recurrence_type: 'daily' };
  }
  
  private resetNewEvent(): Event {
    return { title: '', start_time: '', end_time: '' };
  }

  private resetNewJournalEntry(): JournalEntry {
    return { entry_type: 'mood', content: { mood: '' }, timestamp: '' };
  }
}
