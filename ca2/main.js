import { ShapeCard } from './shapecard.js';

/* expects attribute:
   size = 'rows x columns' e.g. '3 x 4' (3 rows, 4 columns) */

class MemoryGame extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.firstCard = null;   // first card flipped in the current turn
        this.waiting = false;    // true while a wrong pair is showing
        this.pairsLeft = 0;
    }

    connectedCallback() {
        this.shadowRoot.appendChild(document.getElementById('memory-game-template').content.cloneNode(true));

        // read the size, e.g. '3 x 4' becomes rows = 3 and columns = 4
        const parts = this.getAttribute('size').split('x');
        const rows = Number(parts[0]);
        const columns = Number(parts[1]);
        if (!rows || !columns) {
            throw new Error(`Invalid size '${this.getAttribute('size')}'. Expected 'rows x columns', e.g. '3 x 4'.`);
        }

        // add the cards to the board (two of each card)
        const board = this.shadowRoot.querySelector('.board');
        board.style.setProperty('--columns', columns);
        board.innerHTML = ShapeCard.getUniqueRandomCardsAsHTML(Math.ceil(rows * columns / 2), true);

        // for an odd number of cards, remove one so the board has the right size
        if (rows * columns % 2 === 1) {
            board.lastElementChild.remove();
        }
        this.pairsLeft = Math.floor(rows * columns / 2);

        board.addEventListener('click', e => this.cardClicked(e.target));
    }

    cardClicked(card) {
        // ignore clicks while waiting, between cards, or on cards already face up
        if (this.waiting || !(card instanceof ShapeCard) || card.isFaceUp()) {
            return;
        }

        card.flip();

        // first card of the turn, remember it and wait for the second
        if (this.firstCard === null) {
            this.firstCard = card;
            return;
        }

        // second card of the turn, check if the two cards match
        const first = this.firstCard;
        this.firstCard = null;

        if (this.isMatch(first, card)) {
            this.pairsLeft--;
            if (this.pairsLeft === 0) {
                this.shadowRoot.querySelector('.message').textContent = 'You matched all the pairs!';
            }
        } else {
            // show both cards for one second, then turn them back over
            this.waiting = true;
            setTimeout(() => {
                first.flip();
                card.flip();
                this.waiting = false;
            }, 1000);
        }
    }

    isMatch(a, b) {
        return a.getAttribute('type') === b.getAttribute('type')
            && a.getAttribute('colour') === b.getAttribute('colour');
    }
}
customElements.define('memory-game', MemoryGame);