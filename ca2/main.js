import { ShapeCard } from './shapecard.js';
import { average, collection, addDoc, getAggregateFromServer, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';

/* expects attribute:
   size = 'rows x columns' e.g. '3 x 4' (3 rows, 4 columns) */

class MemoryGame extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.firstCard = null;   // first card flipped in the current turn
        this.waiting = false;    // true while a wrong pair is showing
        this.pairsLeft = 0;
        this.clickCount = 0;
        this.finished = false;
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
        this.shadowRoot.querySelector('.average-button')
            .addEventListener('click', () => this.showAverage());
    }

    async cardClicked(card) {
        // ignore clicks while waiting, between cards, or on cards already face up
        if (this.finished || this.waiting || !(card instanceof ShapeCard) || card.isFaceUp()) {
            return;
        }

        this.clickCount++;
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
                this.finished = true;
                this.shadowRoot.querySelector('.message').textContent = 'You matched all the pairs!';
                try {
                    await addDoc(collection(db, 'gameResults'), {
                        clicks: this.clickCount,
                        completedAt: serverTimestamp()
                    });
                    this.shadowRoot.querySelector('.stats-message').textContent = 'Game result saved.';
                } catch (error) {
                    console.error('Unable to save the completed game result:', error);
                    this.shadowRoot.querySelector('.stats-message').textContent =
                        'Game completed, but its result could not be saved. Check your connection and Firestore rules.';
                }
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

    async showAverage() {
        const status = this.shadowRoot.querySelector('.stats-message');
        status.textContent = 'Loading average...';

        try {
            const result = await getAggregateFromServer(collection(db, 'gameResults'), {
                averageClicks: average('clicks')
            });
            const averageClicks = result.data().averageClicks;
            status.textContent = averageClicks === null
                ? 'No completed games have been recorded yet.'
                : `Average clicks: ${averageClicks.toFixed(2)}`;
        } catch (error) {
            console.error('Unable to load the average game clicks:', error);
            status.textContent = 'Unable to load the average. Check your connection and Firestore rules.';
        }
    }

    isMatch(a, b) {
        return a.getAttribute('type') === b.getAttribute('type')
            && a.getAttribute('colour') === b.getAttribute('colour');
    }
}
customElements.define('memory-game', MemoryGame);