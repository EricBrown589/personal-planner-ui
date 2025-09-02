import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Task, Event, JournalEntry } from '../Models/data';

@Injectable({
  providedIn: 'root'
})
export class PlannerService {
  private readonly apiUrl = 'http://127.0.0.1:5000';
  private http = inject(HttpClient);

  /**
   * Handles HTTP errors from the backend.
   * @param error The HttpErrorResponse object.
   * @returns An observable that errors with a user-friendly message.
   */
  private handleError(error: HttpErrorResponse) {
    console.error(`Backend returned code ${error.status}, body was: `, error.error);
    return throwError(() => new Error('Could not fetch data. Is the Flask backend running?'));
  }

  // ==========================================================================
  // Task Methods
  // ==========================================================================

  getTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.apiUrl}/tasks`).pipe(catchError(this.handleError));
  }
  createTask(task: Task): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/tasks`, task).pipe(catchError(this.handleError));
  }
  updateTask(task: Task): Observable<Task> {
    return this.http.put<Task>(`${this.apiUrl}/tasks/${task.id}`, task).pipe(catchError(this.handleError));
  }
  deleteTask(id: number, applyTo?: 'this' | 'all_future'): Observable<unknown> {
    let params = new HttpParams();
    if (applyTo) {
      params = params.set('apply_to', applyTo);
    }
    return this.http.delete(`${this.apiUrl}/tasks/${id}`, { params }).pipe(catchError(this.handleError));
  }

  // ==========================================================================
  // Event Methods
  // ==========================================================================

  getEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.apiUrl}/events`).pipe(catchError(this.handleError));
  }
  createEvent(event: Event): Observable<Event> {
    return this.http.post<Event>(`${this.apiUrl}/events`, event).pipe(catchError(this.handleError));
  }
  updateEvent(event: Event): Observable<Event> {
    return this.http.put<Event>(`${this.apiUrl}/events/${event.id}`, event).pipe(catchError(this.handleError));
  }
  deleteEvent(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/events/${id}`).pipe(catchError(this.handleError));
  }

  // ==========================================================================
  // Journal Entry Methods
  // ==========================================================================

  getJournalEntries(): Observable<JournalEntry[]> {
    return this.http.get<JournalEntry[]>(`${this.apiUrl}/journal`).pipe(catchError(this.handleError));
  }
  createJournalEntry(entry: JournalEntry): Observable<JournalEntry> {
    return this.http.post<JournalEntry>(`${this.apiUrl}/journal`, entry).pipe(catchError(this.handleError));
  }
  updateJournalEntry(entry: JournalEntry): Observable<JournalEntry> {
    return this.http.put<JournalEntry>(`${this.apiUrl}/journal/${entry.id}`, entry).pipe(catchError(this.handleError));
  }
  deleteJournalEntry(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/journal/${id}`).pipe(catchError(this.handleError));
  }
}
