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
    const database = firebase.database();

    const displayNameEl = document.getElementById('display-name');
    const userEmailEl = document.getElementById('user-email');
    const logoutBtn = document.getElementById('logout-btn');
    const editForm = document.getElementById('profile-edit-form');
    const nameInput = document.getElementById('name-input');
    const bioInput = document.getElementById('bio-input');
    const messageEl = document.querySelector('.form-message');

    // Auth state listener
    auth.onAuthStateChanged(user => {
        if (user) {
            // User is signed in, display their info
            const userRef = database.ref(`users/${user.uid}`);
            userRef.on('value', (snapshot) => {
                const userData = snapshot.val() || {};
                const authData = user;

                displayNameEl.textContent = userData.displayName || authData.displayName || 'Welcome!';
                userEmailEl.textContent = authData.email;

                nameInput.value = userData.displayName || authData.displayName || '';
                bioInput.value = userData.bio || '';
            });
        } else {
            // User is not signed in, redirect to login page
            window.location.href = 'login.html';
        }
    });

    // Handle profile form submission
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        if (!user) return;

        messageEl.textContent = 'Updating...';
        messageEl.className = 'form-message';

        const profileData = {
            displayName: nameInput.value,
            bio: bioInput.value,
        };

        // Promise to update Firebase Auth profile
        const authUpdatePromise = user.updateProfile({
            displayName: profileData.displayName,
        });

        // Promise to update Firebase Realtime Database
        const dbUpdatePromise = database.ref(`users/${user.uid}`).set(profileData);

        Promise.all([authUpdatePromise, dbUpdatePromise]).then(() => {
            messageEl.textContent = 'Profile updated successfully!';
            messageEl.classList.add('success');
        }).catch((error) => {
            console.error('Error updating profile:', error);
            messageEl.textContent = 'Failed to update profile.';
            messageEl.classList.add('error');
        });
    });

    // Handle logout
    logoutBtn.addEventListener('click', () => {
        auth.signOut().catch(error => {
            console.error('Logout Error:', error);
            alert('Failed to log out. Please try again.');
        });
    });
});