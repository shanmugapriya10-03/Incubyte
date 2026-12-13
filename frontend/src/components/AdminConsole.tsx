import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit3, PlusCircle, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { eventsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EventFormPayload, EventItem } from '../types';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function toLocalInputValue(isoString: string): string {
  const d = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminConsole() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    eventCode: '',
    name: '',
    venue: '',
    category: 'concert',
    dateTime: '',
    ticketPrice: '50',
    seatsAvailable: '100',
  });

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editState, setEditState] = useState({
    eventCode: '',
    name: '',
    venue: '',
    category: 'concert',
    dateTime: '',
    ticketPrice: '',
    seatsAvailable: '',
  });

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('50');

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await eventsApi.list(token, true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setStatusMessage(null);

    try {
      const payload: EventFormPayload = {
        eventCode: formState.eventCode,
        name: formState.name,
        venue: formState.venue,
        category: formState.category,
        dateTime: new Date(formState.dateTime).toISOString(),
        ticketPrice: Number(formState.ticketPrice),
        seatsAvailable: Number(formState.seatsAvailable),
      };
      const res = await eventsApi.create(token, payload);
      setEvents((prev) => [...prev, res.event]);
      setFormState({
        eventCode: '',
        name: '',
        venue: '',
        category: 'concert',
        dateTime: '',
        ticketPrice: '50',
        seatsAvailable: '100',
      });
      setStatusMessage(`Created event "${res.event.name}" (${res.event.eventCode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
    }
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setEditState({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInputValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingEvent) return;
    setError(null);
    setStatusMessage(null);

    try {
      const res = await eventsApi.update(token, editingEvent.id, {
        eventCode: editState.eventCode,
        name: editState.name,
        venue: editState.venue,
        category: editState.category,
        dateTime: new Date(editState.dateTime).toISOString(),
        ticketPrice: Number(editState.ticketPrice),
        seatsAvailable: Number(editState.seatsAvailable),
      });
      setEvents((prev) => prev.map((ev) => (ev.id === editingEvent.id ? res.event : ev)));
      setEditingEvent(null);
      setStatusMessage(`Updated event "${res.event.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update event');
    }
  };

  const handleAddSeats = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !seatTarget) return;
    setError(null);
    setStatusMessage(null);

    try {
      const res = await eventsApi.addSeats(token, seatTarget.id, Number(seatsToAdd));
      setEvents((prev) => prev.map((ev) => (ev.id === seatTarget.id ? res.event : ev)));
      setStatusMessage(
        `Added ${seatsToAdd} seats to "${res.event.name}". Available seats: ${res.event.seatsAvailable}.`
      );
      setSeatTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  const handleDelete = async (event: EventItem) => {
    if (!token) return;
    setError(null);
    setStatusMessage(null);

    try {
      await eventsApi.remove(token, event.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id));
      setStatusMessage(`Deleted event "${event.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-600">
            <ShieldCheck className="h-4 w-4" />
            Admin Operations
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Event Management Console</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, update, delete events, and allocate additional seats.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {statusMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <PlusCircle className="h-5 w-5 text-indigo-600" />
          Add New Event
        </h2>

        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="create-code" className="mb-1 block text-xs font-medium text-slate-600">
              Event Code
            </label>
            <input
              id="create-code"
              type="text"
              required
              placeholder="CON-2026-99"
              value={formState.eventCode}
              onChange={(e) => setFormState((s) => ({ ...s, eventCode: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>

          <div>
            <label htmlFor="create-name" className="mb-1 block text-xs font-medium text-slate-600">
              Event Name
            </label>
            <input
              id="create-name"
              type="text"
              required
              placeholder="Electric Sky Festival"
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-venue" className="mb-1 block text-xs font-medium text-slate-600">
              Venue
            </label>
            <input
              id="create-venue"
              type="text"
              required
              placeholder="Grand Civic Hall"
              value={formState.venue}
              onChange={(e) => setFormState((s) => ({ ...s, venue: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="create-category"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Category
            </label>
            <select
              id="create-category"
              value={formState.category}
              onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm capitalize"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="create-date" className="mb-1 block text-xs font-medium text-slate-600">
              Date &amp; Time
            </label>
            <input
              id="create-date"
              type="datetime-local"
              required
              value={formState.dateTime}
              onChange={(e) => setFormState((s) => ({ ...s, dateTime: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-price" className="mb-1 block text-xs font-medium text-slate-600">
              Ticket Price ($)
            </label>
            <input
              id="create-price"
              type="number"
              min={0}
              step="0.01"
              required
              value={formState.ticketPrice}
              onChange={(e) => setFormState((s) => ({ ...s, ticketPrice: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-seats" className="mb-1 block text-xs font-medium text-slate-600">
              Initial Seats
            </label>
            <input
              id="create-seats"
              type="number"
              min={0}
              step={1}
              required
              value={formState.seatsAvailable}
              onChange={(e) => setFormState((s) => ({ ...s, seatsAvailable: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Create Event
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">All Events ({events.length})</h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading events...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Date &amp; Time</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Seats</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                      {ev.eventCode}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="text-xs text-slate-500">{ev.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 capitalize text-slate-600">
                      {ev.category}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {new Date(ev.dateTime).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                      ${ev.ticketPrice.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ev.seatsAvailable === 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {ev.seatsAvailable}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(ev);
                            setSeatsToAdd('50');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Users className="h-3.5 w-3.5" />
                          +Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Seats</h3>
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-500">{seatTarget.name}</p>
            <form onSubmit={handleAddSeats} className="mt-4 space-y-4">
              <div>
                <label htmlFor="add-seats-input" className="mb-1 block text-sm font-medium text-slate-700">
                  Seats to Add
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="flex-1 rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Edit Event</h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Event Code</label>
                <input
                  type="text"
                  required
                  value={editState.eventCode}
                  onChange={(e) => setEditState((s) => ({ ...s, eventCode: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Name</label>
                <input
                  type="text"
                  required
                  value={editState.name}
                  onChange={(e) => setEditState((s) => ({ ...s, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Venue</label>
                <input
                  type="text"
                  required
                  value={editState.venue}
                  onChange={(e) => setEditState((s) => ({ ...s, venue: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                <select
                  value={editState.category}
                  onChange={(e) => setEditState((s) => ({ ...s, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm capitalize"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={editState.dateTime}
                  onChange={(e) => setEditState((s) => ({ ...s, dateTime: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Ticket Price ($)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={editState.ticketPrice}
                  onChange={(e) => setEditState((s) => ({ ...s, ticketPrice: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Seats Available
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={editState.seatsAvailable}
                  onChange={(e) => setEditState((s) => ({ ...s, seatsAvailable: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="flex-1 rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
