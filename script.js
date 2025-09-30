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

    const signupForm = document.getElementById('signup-form');
    const messageEl = document.querySelector('.form-message');

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = signupForm.email.value;
        const password = signupForm.password.value;

        messageEl.textContent = ''; // Clear previous messages
        messageEl.classList.remove('error', 'success');

        auth.createUserWithEmailAndPassword(email, password)
            .then((userCredential) => {
                // Signed in
                messageEl.textContent = 'Account created successfully! Please login.';
                messageEl.classList.add('success');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            })
            .catch((error) => {
                messageEl.textContent = error.message;
                messageEl.classList.add('error');
            });
    });
});