import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../EventCard';
import { BookTicketModal } from '../BookTicketModal';
import { Navbar } from '../Navbar';
import { AuthPage } from '../AuthPage';
import { AuthProvider } from '../../context/AuthContext';
import { MyBookingsPage } from '../MyBookingsPage';
import { bookingsApi } from '../../api/client';
import type { EventItem, User } from '../../types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    eventCode: 'CON-101',
    name: 'Synthwave Live',
    venue: 'Starlight Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 50,
    seatsAvailable: 25,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Frontend Component Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('EventCard', () => {
    it('enables Book button for upcoming events with available seats', async () => {
      const user = userEvent.setup();
      const onBook = vi.fn();
      const ev = makeEvent();

      render(<EventCard event={ev} onBookClick={onBook} />);

      const bookBtn = screen.getByRole('button', { name: /book/i });
      expect(bookBtn).toBeEnabled();
      await user.click(bookBtn);
      expect(onBook).toHaveBeenCalledWith(ev);
    });

    it('disables Book button when event is sold out', () => {
      const ev = makeEvent({ seatsAvailable: 0 });
      render(<EventCard event={ev} onBookClick={vi.fn()} />);

      const btn = screen.getByRole('button', { name: /sold out/i });
      expect(btn).toBeDisabled();
    });

    it('disables Book button when event has already started', () => {
      const ev = makeEvent({
        dateTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      });
      render(<EventCard event={ev} onBookClick={vi.fn()} />);

      const btn = screen.getByRole('button', { name: /started/i });
      expect(btn).toBeDisabled();
    });
  });

  describe('BookTicketModal', () => {
    it('updates total price and submits chosen ticket count', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn().mockResolvedValue(undefined);
      const ev = makeEvent({ ticketPrice: 45, seatsAvailable: 10 });

      render(<BookTicketModal event={ev} onClose={vi.fn()} onConfirm={onConfirm} />);

      expect(screen.getAllByText('$45.00')).toHaveLength(2);
      const incBtn = screen.getByRole('button', { name: /increase ticket count/i });
      await user.click(incBtn);
      await user.click(incBtn);

      expect(screen.getByText('$135.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /confirm booking/i }));
      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith(ev.id, 3);
      });
    });
  });

  describe('Navbar', () => {
    const baseUser: User = {
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      createdAt: new Date().toISOString(),
    };

    it('hides Admin Console for standard users and shows it for admins', () => {
      const { rerender } = render(
        <Navbar user={baseUser} activeTab="events" onSelectTab={vi.fn()} onLogout={vi.fn()} />
      );
      expect(screen.queryByRole('button', { name: /admin console/i })).not.toBeInTheDocument();

      rerender(
        <Navbar
          user={{ ...baseUser, role: 'admin' }}
          activeTab="events"
          onSelectTab={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      expect(screen.getByRole('button', { name: /admin console/i })).toBeInTheDocument();
    });
  });

  describe('AuthPage', () => {
    it('switches between Sign In and Create Account and supports demo admin fill', async () => {
      const user = userEvent.setup();
      render(
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      );

      await user.click(screen.getByRole('button', { name: /create account/i }));
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /use demo admin credentials/i }));
      expect(screen.getByLabelText(/email address/i)).toHaveValue('admin@eventhub.com');
    });
  });

  describe('MyBookingsPage', () => {
    it('shows Cancel button only for confirmed upcoming bookings', async () => {
      localStorage.setItem('eventhub_token', 'fake-token');
      vi.spyOn(bookingsApi, 'me').mockResolvedValue({
        bookings: [
          {
            id: 1,
            userId: 2,
            eventId: 10,
            tickets: 2,
            totalPrice: 120,
            bookedAt: new Date().toISOString(),
            status: 'confirmed',
            eventCode: 'UP-1',
            eventName: 'Upcoming Gala',
            venue: 'Hall A',
            category: 'concert',
            eventDateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            ticketPrice: 60,
          },
          {
            id: 2,
            userId: 2,
            eventId: 11,
            tickets: 1,
            totalPrice: 40,
            bookedAt: new Date().toISOString(),
            status: 'cancelled',
            eventCode: 'CAN-1',
            eventName: 'Cancelled Show',
            venue: 'Hall B',
            category: 'theatre',
            eventDateTime: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
            ticketPrice: 40,
          },
        ],
      });

      // Mock AuthProvider /auth/me fetch
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            user: {
              id: 2,
              name: 'Alice',
              email: 'alice@example.com',
              role: 'user',
              createdAt: new Date().toISOString(),
            },
          }),
        })
      );

      render(
        <AuthProvider>
          <MyBookingsPage />
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Upcoming Gala')).toBeInTheDocument();
        expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
      });

      const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
      expect(cancelButtons).toHaveLength(1);
    });
  });
});
