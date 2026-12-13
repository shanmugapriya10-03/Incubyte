import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Filter, RefreshCw, Search, Sparkles } from 'lucide-react';
import { eventsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EventItem, EventSearchParams } from '../types';
import { BookTicketModal } from './BookTicketModal';
import { EventCard } from './EventCard';

interface EventsDashboardProps {
  onBookingSuccess?: () => void;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function EventsDashboard({ onBookingSuccess }: EventsDashboardProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const [filters, setFilters] = useState<EventSearchParams>({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const loadEvents = useCallback(
    async (activeFilters?: EventSearchParams) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const target = activeFilters ?? filters;
        const hasAnyFilter = Object.values(target).some((v) => v !== undefined && v !== '');
        const res = hasAnyFilter
          ? await eventsApi.search(token, target)
          : await eventsApi.list(token);
        setEvents(res.events);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token, filters]
  );

  useEffect(() => {
    void loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void loadEvents(filters);
  };

  const handleClearFilters = () => {
    const empty: EventSearchParams = {
      name: '',
      venue: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      startDate: '',
      endDate: '',
    };
    setFilters(empty);
    void loadEvents(empty);
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    if (!token) return;
    const res = await eventsApi.book(token, eventId, tickets);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? res.event : ev)));
    setSelectedEvent(null);
    setToast(
      `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for "${res.event.name}" — Total $${res.booking.totalPrice.toFixed(2)}`
    );
    onBookingSuccess?.();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Upcoming Live Experiences
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Discover &amp; Book Upcoming Events
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              Search by event name, venue, category, date range, or ticket budget.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-right backdrop-blur">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-100">
              Showing Events
            </p>
            <p className="text-3xl font-extrabold">{events.length}</p>
          </div>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-700 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search by event name"
              placeholder="Search event name..."
              value={filters.name ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="text"
              aria-label="Filter by venue"
              placeholder="Venue..."
              value={filters.venue ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={filters.category ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat || 'all'} value={cat}>
                  {cat ? cat : 'All Categories'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-3">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((s) => !s)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              title="Toggle price and date filters"
            >
              <Filter className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              title="Reset filters"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-slate-500">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.minPrice ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                placeholder="0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-slate-500">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.maxPrice ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                placeholder="500"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-slate-500">
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-slate-500">
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No upcoming events match your search.</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or checking back soon.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBookClick={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}
