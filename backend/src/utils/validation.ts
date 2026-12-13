import { AppError } from '../types/index.js';

export function parsePositiveId(rawId: string | string[], label = 'ID'): number {
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

export function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${field} is required and must be a non-empty string`, 400);
  }
  return value.trim();
}

export function parseValidIsoDate(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${field} must be a valid ISO date-time string`, 400);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`${field} must be a valid date-time`, 400);
  }
  return parsed.toISOString();
}

export function parseNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    throw new AppError(`${field} must be a non-negative number`, 400);
  }
  return Number(value.toFixed(2));
}

export function parseWholeNumber(value: unknown, field: string, min = 0): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new AppError(
      min === 1
        ? `${field} must be a whole number of at least 1`
        : `${field} must be a non-negative whole number`,
      400
    );
  }
  return value;
}
