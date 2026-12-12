import { AsyncLocalStorage } from 'node:async_hooks';
import type { AppLocale } from '../enum/locale.enum.js';

const localeAsyncStorage = new AsyncLocalStorage<AppLocale>();

export function runWithLocale<TResult>(
  locale: AppLocale,
  callback: () => TResult,
): TResult {
  return localeAsyncStorage.run(locale, callback);
}

export function getLocaleFromContext(): AppLocale | undefined {
  return localeAsyncStorage.getStore();
}
