import type { DatabaseConnection } from '../config/database.js';

export type TransactionRunner = <T>(fn: () => T) => T;

/**
 * Creates a SQLite IMMEDIATE transaction wrapper so read-check-write sequences are atomic.
 */
export function createTransactionRunner(db: DatabaseConnection): TransactionRunner {
  return <T>(fn: () => T): T => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };
}
