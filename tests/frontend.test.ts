import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// Minimal browser globals for SSR component smoke tests
Object.assign(globalThis, {
  localStorage: {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  },
  window: {
    matchMedia: () => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  },
});

import {
  formatEventDateLabel,
  formatEventTimeRange,
  resolveEventBanner,
} from '../src/services/api';
import { HubProvider } from '../src/context/HubContext';
import { MagneticButton } from '../src/components/ui/MagneticButton';
import { Footer } from '../src/components/landing/Footer';
import { AuthLayout } from '../src/pages/auth/AuthLayout';

test('formatEventTimeRange formats 24h range into readable AM/PM window', () => {
  assert.equal(formatEventTimeRange('09:30:00', '11:00:00'), '9:30 AM – 11:00 AM');
  assert.equal(formatEventTimeRange('18:30:00', '20:45:00'), '6:30 PM – 8:45 PM');
});

test('formatEventDateLabel formats ISO dates cleanly', () => {
  const label = formatEventDateLabel('2027-01-12');
  assert.match(label, /Jan/);
  assert.match(label, /12/);
});

test('resolveEventBanner prioritizes uploaded image and falls back cleanly', () => {
  assert.equal(
    resolveEventBanner('/media/events/clay.jpg', '/images/pottery.jpg'),
    '/media/events/clay.jpg'
  );
  assert.equal(
    resolveEventBanner(null, '/images/pottery.jpg'),
    '/images/pottery.jpg'
  );
  assert.equal(resolveEventBanner(null, ''), '/images/hero-workshop.jpg');
});

test('MagneticButton renders accessible interactive button markup inside HubProvider', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      HubProvider,
      null,
      React.createElement(MagneticButton, { variant: 'primary' }, 'Explore Experiences')
    )
  );
  assert.match(html, /Explore Experiences/);
  assert.match(html, /<button/);
});

test('Footer renders Community EventHub brand links and navigation targets', () => {
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(Footer))
  );
  assert.match(html, /EventHub/);
  assert.match(html, /Event Marketplace/);
  assert.match(html, /\/explore/);
});

test('AuthLayout renders white-purple split-screen authentication heading', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(
        AuthLayout,
        {
          badge: 'Verified Access',
          headline: 'Sign in to',
          accentWord: 'EventHub',
          subtitle: 'Your community marketplace',
        },
        React.createElement('div', null, 'Form Body')
      )
    )
  );
  assert.match(html, /Verified Access/);
  assert.match(html, /EventHub/);
  assert.match(html, /Form Body/);
});
