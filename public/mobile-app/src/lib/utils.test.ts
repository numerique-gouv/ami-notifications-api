import { describe, expect, test } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  dateToISO,
  formatDate,
  formatDateLongMonth,
  formatShortDate,
  parseISODate,
  reviver,
} from '$lib/utils';

describe('/lib/utils.ts', () => {
  describe('formatShortDate', () => {
    test('should format date str to DD/MM/YYYY format', async () => {
      // Given
      const date = '1962-08-24';

      // When
      const formattedDate = formatShortDate(date);

      // Then
      expect(formattedDate).toEqual('24/08/1962');
    });
    test('should format date object to DD/MM/YYYY format', async () => {
      // Given
      const date = new Date(1962, 7, 24);

      // When
      const formattedDate = formatShortDate(date);

      // Then
      expect(formattedDate).toEqual('24/08/1962');
    });
  });
  describe('formatDateLongMonth', () => {
    test('should format date str to "DD month YYYY" format', async () => {
      // Given
      const date = '1962-08-24';

      // When
      const formattedDate = formatDateLongMonth(date);

      // Then
      expect(formattedDate).toEqual('24 août 1962');
    });
    test('should format date object to "DD month YYYY" format', async () => {
      // Given
      const date = new Date(1962, 7, 24);

      // When
      const formattedDate = formatDateLongMonth(date);

      // Then
      expect(formattedDate).toEqual('24 août 1962');
    });
  });
  describe('formatDate', () => {
    test('should format date str to day d month yyyy format', async () => {
      // Given
      const date = '2026-08-04';

      // When
      const formattedDate = formatDate(date);

      // Then
      expect(formattedDate).toEqual('mardi 4 août 2026');
    });
    test('should format date object to day d month yyyy format', async () => {
      // Given
      const date = new Date(2026, 7, 4);

      // When
      const formattedDate = formatDate(date);

      // Then
      expect(formattedDate).toEqual('mardi 4 août 2026');
    });
  });

  describe('dateToISO', () => {
    test('should format date object to YYYY-MM-DD format', async () => {
      // Given
      const date1 = new Date(1962, 7, 24);
      const date2 = new Date('1962-08-23T23:07:40.162Z');

      // When
      const result1 = dateToISO(date1);
      const result2 = dateToISO(date2);

      // Then
      expect(result1).toEqual('1962-08-24');
      expect(result2).toEqual('1962-08-24');
    });
    test('should format null to empty string', async () => {
      // When
      const result = dateToISO(null);

      // Then
      expect(result).toEqual('');
    });
  });

  describe('parseISODate', () => {
    test('should be able to parse null', async () => {
      // When
      const result = parseISODate(null);

      // Then
      expect(result).toBeNull();
    });
    test('should be able to parse Date', async () => {
      // Given
      const value = new Date(2026, 8, 3);

      // When
      const result = parseISODate(value);

      // Then
      expect(result).toEqual(new Date(2026, 8, 3));
    });
    test('should be able to parse string with time', async () => {
      // Given
      const value = '2026-09-03';

      // When
      const result = parseISODate(value);

      // Then
      expect(result).toEqual(new Date(2026, 8, 3));
    });
    test('should be able to parse string without time', async () => {
      // Given
      const value = '2026-09-03T12:00:00Z';

      // When
      const result = parseISODate(value);

      // Then
      expect(result).toEqual(new Date(2026, 8, 3, 14, 0));
    });
  });

  describe('reviver', () => {
    test('should be able to convert date time string to date time object', async () => {
      // Given
      const value = '2026-09-03T12:00:00Z';
      const expectedValue = new Date(2026, 8, 3, 14, 0);

      // When
      const result = reviver('created_at', value);

      // Then
      expect(result).toEqual(expectedValue);
    });
    test('should be able to convert date time string to date time object with milliseconds', async () => {
      // Given
      const value = '2026-09-03T12:00:00.000Z';
      const expectedValue = new Date(2026, 8, 3, 14, 0);

      // When
      const result = reviver('created_at', value);

      // Then
      expect(result).toEqual(expectedValue);
    });
    test('should be able to convert date time string to date time object with offset', async () => {
      // Given
      const value = '2026-10-09T13:27:00+02:00';
      const expectedValue = new Date(2026, 9, 9, 13, 27);

      // When
      const result = reviver('created_at', value);

      // Then
      expect(result).toEqual(expectedValue);
    });
  });
});
