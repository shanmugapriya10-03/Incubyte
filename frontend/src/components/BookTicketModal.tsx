import { useState, type FormEvent } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookTicketModal({ event, onClose, onConfirm }: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = (tickets * event.ticketPrice).toFixed(2);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete booking');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold text-indigo-600">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-xl font-bold text-slate-900">
              Book Tickets
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
              Number of Tickets (max {event.seatsAvailable})
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket count"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) setTickets(val);
                }}
                className="w-24 rounded-xl border border-slate-300 py-2 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                aria-label="Increase ticket count"
                onClick={() => setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Price per ticket</span>
              <span>${event.ticketPrice.toFixed(2)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Total Amount</span>
              <span>${totalPrice}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || tickets < 1 || tickets > event.seatsAvailable}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
