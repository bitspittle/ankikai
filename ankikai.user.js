// ==UserScript==
// @name         AnkiKai - AnkiWeb improvements
// @namespace    ankikai
// @version      0.2.0
// @description  While studying, Enter always shows the answer, and an icon shows which answer was chosen.
// @homepageURL  https://github.com/bitspittle/ankikai
// @downloadURL  https://raw.githubusercontent.com/bitspittle/ankikai/main/ankikai.user.js
// @updateURL    https://raw.githubusercontent.com/bitspittle/ankikai/main/ankikai.user.js
// @match        https://ankiweb.net/*
// @match        https://ankiuser.net/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // SVG path data on a 24x24 grid.
  const CROSS = ['M7 7l10 10', 'M17 7L7 17'];
  const CHECK = ['M6 12.5l4 4L18 8'];
  const DOUBLE_CHECK = ['M3 12.5l4 4L15 8', 'M9 12.5l4 4L21 8'];

  // The button colors mimic the Anki mobile apps, which color-code answers instead of using one
  // color for all four.
  const ANSWERS = [
    { key: '1', label: 'Again', icon: CROSS, iconColor: '#e53935', buttonBg: '#ffcdd2', buttonText: '#b71c1c' },
    { key: '2', label: 'Hard', icon: CHECK, iconColor: '#f9a825', buttonBg: '#ffecb3', buttonText: '#6d4c41' },
    { key: '3', label: 'Good', icon: CHECK, iconColor: '#43a047', buttonBg: '#c8e6c9', buttonText: '#1b5e20' },
    { key: '4', label: 'Easy', icon: DOUBLE_CHECK, iconColor: '#1e88e5', buttonBg: '#bbdefb', buttonText: '#0d47a1' },
  ];
  const PULSE_CLASS = 'ankikai-pulse';
  const ANSWER_ATTRIBUTE = 'data-ankikai-answer';

  // Buttons are found by their text, because AnkiWeb's markup has no stable ids or classes for them.
  // Answer buttons may also show the next interval (e.g. "Good 10m"), so match on "starts with".
  function hasLabel(button, label) {
    return button.textContent.trim().toLowerCase().startsWith(label.toLowerCase());
  }

  function findButton(label) {
    for (const button of document.querySelectorAll('button')) {
      if (button.getClientRects().length === 0) continue; // hidden
      if (hasLabel(button, label)) return button;
    }
    return null;
  }

  function answerFor(button) {
    return ANSWERS.find((a) => hasLabel(button, a.label)) ?? null;
  }

  // Requiring "Again" keeps the answer keys from clicking some unrelated "Good" or "Easy" button
  // on a page that isn't the study screen.
  function isAnswerSide() {
    return findButton('Again') !== null;
  }

  function buttonForKey(key) {
    if (key === 'Enter') return findButton('Show Answer');
    const answer = ANSWERS.find((a) => a.key === key);
    return answer && isAnswerSide() ? findButton(answer.label) : null;
  }

  // Enter is only taken over when nothing in particular has focus, or a study button does. That way,
  // tabbing to another control (like "Edit") and pressing Enter still activates that control.
  function enterIsOurs() {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement) return true;
    return focused instanceof HTMLButtonElement &&
      (hasLabel(focused, 'Show Answer') || answerFor(focused) !== null);
  }

  function isEditable(target) {
    return target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
  }

  // Keys we act on are swallowed on keydown, keypress, and keyup, so that neither AnkiWeb's own
  // shortcuts nor a focused button's native Enter activation answer the card a second time.
  let swallowedKey = null;

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (isEditable(event.target)) return;
    if (event.key === 'Enter' && !enterIsOurs()) return;
    const button = buttonForKey(event.key);
    // Answers can't be undone on AnkiWeb, so Enter never answers a card. On the answer side it's
    // swallowed too, in case an answer button has focus and Enter would natively press it.
    const swallowOnly = !button && event.key === 'Enter' && isAnswerSide();
    if (!button && !swallowOnly) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    swallowedKey = event.key;
    // Holding a key down would otherwise race through several cards.
    if (button && !event.repeat) button.click();
  }, true);

  for (const type of ['keypress', 'keyup']) {
    window.addEventListener(type, (event) => {
      if (event.key !== swallowedKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (type === 'keyup') swallowedKey = null;
    }, true);
  }

  // Listening for clicks (not keys) covers mouse, touch, and the clicks made above.
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    const answer = answerFor(button);
    if (answer && isAnswerSide()) popIcon(answer, button.getBoundingClientRect());
  }, true);

  // The icon is attached to <body> rather than the button, so it keeps animating after AnkiWeb
  // replaces the answer buttons with the next card.
  function popIcon(answer, rect) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    for (const d of answer.icon) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    Object.assign(svg.style, {
      position: 'fixed',
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.top + rect.height / 2}px`,
      width: '56px',
      height: '56px',
      borderRadius: '50%',
      background: answer.iconColor,
      fill: 'none',
      stroke: 'white',
      strokeWidth: '2.5',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
      zIndex: '2147483647',
      pointerEvents: 'none',
    });
    document.body.append(svg);
    svg.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(0.5)' },
      { opacity: 1, transform: 'translate(-50%, -110%) scale(1.15)', offset: 0.25 },
      { opacity: 0, transform: 'translate(-50%, -220%) scale(1)' },
    ], { duration: 700, easing: 'ease-out' }).onfinish = () => svg.remove();
  }

  // `!important` is needed to beat AnkiWeb's own button styles.
  const answerColors = ANSWERS.map((a) => `
    button[${ANSWER_ATTRIBUTE}="${a.label.toLowerCase()}"] {
      background: ${a.buttonBg} !important;
      border-color: ${a.buttonBg} !important;
      color: ${a.buttonText} !important;
    }
  `).join('');

  // The pulse marks the button Enter will press, so it's clear what Enter will do.
  const style = document.createElement('style');
  style.textContent = `
    ${answerColors}
    button[${ANSWER_ATTRIBUTE}]:hover { filter: brightness(0.94); }
    @keyframes ankikai-pulse {
      from { box-shadow: 0 0 0 0 rgba(30, 136, 229, 0.7); }
      to { box-shadow: 0 0 0 12px rgba(30, 136, 229, 0); }
    }
    .${PULSE_CLASS} { animation: ankikai-pulse 1.2s ease-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .${PULSE_CLASS} { animation: none; outline: 3px solid rgb(30, 136, 229); }
    }
  `;
  document.documentElement.append(style);

  let pulsing = null;
  let updateScheduled = false;

  function updateButtons() {
    updateScheduled = false;

    // AnkiWeb may rewrite a button's `class` or `style` when it re-renders, but it leaves attributes
    // it doesn't know about alone, so the colors stick.
    if (isAnswerSide()) {
      for (const button of document.querySelectorAll('button')) {
        const answer = answerFor(button);
        if (answer) button.setAttribute(ANSWER_ATTRIBUTE, answer.label.toLowerCase());
      }
    }

    const target = enterIsOurs() ? buttonForKey('Enter') : null;
    if (target === pulsing) return;
    pulsing?.classList.remove(PULSE_CLASS);
    target?.classList.add(PULSE_CLASS);
    pulsing = target;
  }

  // Batching to one update per frame keeps this cheap during big DOM changes. Animation frame
  // callbacks run before the browser paints, so new buttons never show up in their old colors.
  function scheduleUpdate() {
    if (updateScheduled) return;
    updateScheduled = true;
    requestAnimationFrame(updateButtons);
  }

  // Focus changes don't touch the DOM, so they need their own listeners.
  document.addEventListener('focusin', scheduleUpdate);
  document.addEventListener('focusout', scheduleUpdate);

  // AnkiWeb swaps the buttons between the question and answer sides without telling us, so watch
  // the page.
  new MutationObserver(scheduleUpdate).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden'],
  });
})();
