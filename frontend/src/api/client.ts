import type {
  BookingItem,
  EventFormPayload,
  EventItem,
  EventSearchParams,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me(token: string) {
    return request<{ user: User }>('/auth/me', {}, token);
  },
};

export const eventsApi = {
  list(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${query}`, {}, token);
  },
  search(token: string, params: EventSearchParams) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },
  create(token: string, payload: EventFormPayload) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },
  update(token: string, id: number, payload: Partial<EventFormPayload>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },
  remove(token: string, id: number) {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },
  book(token: string, eventId: number, tickets: number) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },
  addSeats(token: string, eventId: number, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },
};

export const bookingsApi = {
  me(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },
  cancel(token: string, bookingId: number) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};
