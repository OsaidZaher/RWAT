import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: 'AIzaSyDPyvX5iIt6iP0_j45mWhkBg_M0-PZXTss',
    authDomain: 'rich-web-card-game.firebaseapp.com',
    projectId: 'rich-web-card-game',
    storageBucket: 'rich-web-card-game.firebasestorage.app',
    messagingSenderId: '860297890408',
    appId: '1:860297890408:web:71dfbdc51206b6308e49dd',
    measurementId: 'G-S8K037Y3NE'
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
