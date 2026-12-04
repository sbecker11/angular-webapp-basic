import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';

// Angular Testing Library takes each test's app off the page by itself.
afterEach(() => {
  vi.unstubAllGlobals();
});
