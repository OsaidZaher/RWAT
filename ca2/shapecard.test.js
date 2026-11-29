import { ShapeCard } from './shapecard.js';

// main.js imports Firebase, so replace it with fakes
jest.mock('./firebase.js', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  average: jest.fn(), collection: jest.fn(), addDoc: jest.fn(),
  getAggregateFromServer: jest.fn(), serverTimestamp: jest.fn(),
}));
import './main.js'; 

beforeEach(() => {
  // ShapeCard clones this template in connectedCallback
  document.body.innerHTML = `
    <template id="shape-card-template">
      <div class="card card-face-down"></div>
      <svg><circle/><rect/><polygon/></svg>
    </template>`;
});

test('getUniqueRandomCardsAsHTML makes two of each card when duplicate is true', () => {
  const html = ShapeCard.getUniqueRandomCardsAsHTML(5, true);
  expect(html.match(/<shape-card /g)).toHaveLength(10);
});

test('getUniqueRandomCardsAsHTML throws when asked for too many unique cards', () => {
  expect(() => ShapeCard.getUniqueRandomCardsAsHTML(19, false)).toThrow(/Maximum is 18/);
});

test('flip() toggles a card between face down and face up', () => {
  const card = document.createElement('shape-card');
  card.setAttribute('type', 'circle');
  card.setAttribute('colour', 'red');
  document.body.appendChild(card);

  expect(card.isFaceUp()).toBe(false);
  card.flip();
  expect(card.isFaceUp()).toBe(true);
  card.flip();
  expect(card.isFaceUp()).toBe(false);
});

test('MemoryGame.isMatch only matches cards with the same type and colour', () => {
  const make = (type, colour) => {
    const c = document.createElement('shape-card');
    c.setAttribute('type', type);
    c.setAttribute('colour', colour);
    return c;
  };
  const game = document.createElement('memory-game');
  expect(game.isMatch(make('circle', 'red'), make('circle', 'red'))).toBe(true);
  expect(game.isMatch(make('circle', 'red'), make('circle', 'blue'))).toBe(false);
  expect(game.isMatch(make('circle', 'red'), make('square', 'red'))).toBe(false);
});