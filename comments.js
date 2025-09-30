document.addEventListener('DOMContentLoaded', () => {
    const firebaseConfig = {
        apiKey: "AIzaSyCpnB1g9Vxhyj_w9kFAmA_34pzNlzKSnno",
        authDomain: "love-counte.firebaseapp.com",
        databaseURL: "https://love-counte-default-rtdb.firebaseio.com",
        projectId: "love-counte",
        storageBucket: "love-counte.appspot.com",
        messagingSenderId: "566075051427",
        appId: "1:566075051427:web:e3d7cc393dd7925bd35e16",
        measurementId: "G-87BMMKBMNP"
    };

    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const database = firebase.database();

    const videoTitleEl = document.getElementById('video-title');
    const commentsListEl = document.getElementById('comments-list');
    const commentForm = document.getElementById('comment-form');
    const commentInput = document.getElementById('comment-input');
    const submitBtn = commentForm.querySelector('button');
    const messageEl = document.getElementById('form-message');

    // Get videoId from URL
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('videoId');

    if (!videoId) {
        videoTitleEl.textContent = 'No Video Selected';
        commentsListEl.innerHTML = '<p class="no-comments-text">Please go back and select a video to see comments.</p>';
        commentForm.style.display = 'none';
        return;
    }

    // Fetch video title
    database.ref(`videos/${videoId}/title`).once('value', (snapshot) => {
        const title = snapshot.val();
        if (title) {
            videoTitleEl.textContent = `Comments for "${title}"`;
        }
    });

    // Listen for real-time comments
    const commentsRef = database.ref(`comments/${videoId}`);
    commentsRef.on('value', (snapshot) => {
        commentsListEl.innerHTML = ''; // Clear list
        const comments = snapshot.val();
        if (comments) {
            Object.values(comments).forEach(comment => {
                const commentEl = document.createElement('div');
                commentEl.classList.add('comment');
                // Sanitize text to prevent XSS
                const userText = document.createTextNode(comment.username);
                const commentText = document.createTextNode(comment.text);
                
                const userSpan = document.createElement('span');
                userSpan.className = 'comment-user';
                userSpan.appendChild(userText);

                const textSpan = document.createElement('span');
                textSpan.className = 'comment-text';
                textSpan.appendChild(commentText);

                commentEl.appendChild(userSpan);
                commentEl.appendChild(textSpan);
                commentsListEl.appendChild(commentEl);
            });
        } else {
            commentsListEl.innerHTML = '<p class="no-comments-text">Be the first to comment!</p>';
        }
    });

    // Handle comment submission
    commentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        const commentText = commentInput.value.trim();

        if (!user) {
            messageEl.textContent = 'You must be logged in to comment.';
            messageEl.className = 'form-message error';
            return;
        }

        if (commentText) {
            submitBtn.disabled = true;
            database.ref(`/users/${user.uid}`).once('value').then((snapshot) => {
                const userData = snapshot.val() || {};
                const username = userData.displayName || user.displayName || 'Anonymous';

                commentsRef.push({
                    username: username,
                    text: commentText,
                    userId: user.uid,
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                }).then(() => {
                    commentInput.value = '';
                    submitBtn.disabled = false;
                }).catch(error => {
                    messageEl.textContent = 'Error posting comment: ' + error.message;
                    messageEl.className = 'form-message error';
                    submitBtn.disabled = false;
                });
            });
        }
    });

    // Disable form if user is not logged in
    auth.onAuthStateChanged(user => {
        if (!user) {
            commentInput.placeholder = 'Please log in to join the discussion...';
            commentInput.disabled = true;
            submitBtn.disabled = true;
        }
    });
});