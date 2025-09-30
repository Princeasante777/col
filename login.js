document.addEventListener('DOMContentLoaded', () => {
    const firebaseConfig = {
        apiKey: "AIzaSyCpnB1g9Vxhyj_w9kFAmA_34pzNlzKSnno",
        authDomain: "love-counte.firebaseapp.com",
        databaseURL: "https://love-counte-default-rtdb.firebaseio.com",
        projectId: "love-counte",
        storageBucket: "love-counte.firebasestorage.app",
        messagingSenderId: "566075051427",
        appId: "1:566075051427:web:e3d7cc393dd7925bd35e16",
        measurementId: "G-87BMMKBMNP"
    };

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();

    const loginForm = document.getElementById('login-form');
    const googleSignInBtn = document.getElementById('google-signin-btn');
    const messageEl = document.querySelector('.form-message');

    // Handle standard email/password login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        messageEl.textContent = '';
        messageEl.className = 'form-message';

        auth.signInWithEmailAndPassword(email, password)
            .then((userCredential) => {
                // Signed in
                window.location.href = 'index.html';
            })
            .catch((error) => {
                messageEl.textContent = error.message;
                messageEl.classList.add('error');
            });
    });

    // Handle Google Sign-In
    googleSignInBtn.addEventListener('click', () => {
        const provider = new firebase.auth.GoogleAuthProvider();

        auth.signInWithPopup(provider)
            .then((result) => {
                // This gives you a Google Access Token. You can use it to access the Google API.
                const credential = result.credential;
                const token = credential.accessToken;
                // The signed-in user info.
                const user = result.user;

                // Redirect to dashboard
                window.location.href = 'index.html';
            }).catch((error) => {
                // Handle Errors here.
                const errorCode = error.code;
                const errorMessage = error.message;
                // The email of the user's account used.
                const email = error.email;
                messageEl.textContent = errorMessage;
                messageEl.classList.add('error');
            });
    });
});