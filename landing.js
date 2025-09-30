document.addEventListener('DOMContentLoaded', () => {
    // Your provided Firebase configuration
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

    // The YouTube IFrame API will call this function when it's ready.
    // We'll use a flag to ensure player creation doesn't happen before the API is loaded.
    let isYouTubeApiReady = false;
    window.onYouTubeIframeAPIReady = function() {
        isYouTubeApiReady = true;
    };

    // Auth state listener
    auth.onAuthStateChanged(user => {
        if (user) {
            // User is signed in, stay on this page.
            initializePage(true);
        } else {
            // User is not signed in.
            // Check if we are on a page that requires auth.
            // The main dashboard (index.html) has a search bar, the public landing page does not.
            // This is a more reliable way to distinguish them than the URL path.
            const isProtectedPage = !!document.getElementById('search-bar');
            if (isProtectedPage && !window.location.pathname.includes('landing.html')) {
                console.log('User is not logged in. Redirecting to login.html');
                window.location.href = 'login.html';
            } else {
                // On public page like landing.html, initialize without user-specific features.
                initializePage(false);
            }
        }
    });

    const players = {}; // To store player instances

    function getCompletedLessons() {
        const completed = localStorage.getItem('completedLessons');
        return completed ? JSON.parse(completed) : [];
    }

    function completeLesson(videoId) {
        const completed = getCompletedLessons();
        if (!completed.includes(videoId)) {
            completed.push(videoId);
            localStorage.setItem('completedLessons', JSON.stringify(completed));
        }
        // After completing a lesson, re-render the grid to unlock the next one
        const videoContainer = document.querySelector('.video-grid-container');
        const searchBar = document.getElementById('search-bar');
        fetchAndBuildVideos(videoContainer, searchBar.value);
    }

    function initializePage(isUserLoggedIn) {
        const userMenuBtn = document.getElementById('user-menu-btn');
        const searchBar = document.getElementById('search-bar');
        const user = auth.currentUser;

        // Populate user name in navbar
        if (isUserLoggedIn && user) {
            const navUsername = document.getElementById('nav-username');
            if (navUsername) {
                const userRef = database.ref(`users/${user.uid}`);
                userRef.once('value', (snapshot) => {
                    const userData = snapshot.val() || {};
                    // Use database name, fallback to auth name, then to 'User'
                    navUsername.textContent = userData.displayName || user.displayName || 'User';
                });
            }
        }

        // Helper to format time
        function formatTime(seconds) {
            const min = Math.floor(seconds / 60);
            const sec = Math.floor(seconds % 60);
            return `${min}:${sec < 10 ? '0' : ''}${sec}`;
        }

        function generateVideoCardHTML(videoId, videoData) {
            return `
                <div class="video-card" data-video-id="${videoId}" data-youtube-id="${videoData.youtubeId}">
                    <div class="card-thumbnail">
                        <img src="${videoData.thumbnail}" alt="${videoData.title} Thumbnail">
                        <div class="video-player-container"></div>
                        <div class="video-overlay">
                            <button class="big-play-btn" aria-label="Play Video">
                                <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"></path></svg>
                            </button>
                        </div>
                    </div>
                    <div class="video-controls-container">
                        <div class="progress-bar-container"><div class="progress-bar"></div></div>
                        <div class="controls">
                            <button class="control-btn play-pause-btn" aria-label="Play/Pause"></button>
                            <button class="control-btn rewind-btn" aria-label="Rewind 10s"></button>
                            <button class="control-btn forward-btn" aria-label="Forward 10s"></button>
                            <div class="volume-container">
                                <button class="control-btn mute-btn" aria-label="Mute/Unmute"></button>
                                <input type="range" class="volume-slider" min="0" max="100" value="100">
                            </div>
                            <div class="time-display">0:00 / 0:00</div>
                            <button class="control-btn fullscreen-btn" aria-label="Fullscreen"></button>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="card-info">
                            <h3>${videoData.title}</h3>
                            <p class="card-description">${videoData.description}</p>
                        </div>
                        <div class="card-actions">
                            <div class="like-container">
                                <button class="like-btn" disabled>
                                    <svg class="heart-icon" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>
                                </button>
                                <span class="like-count">0</span>
                            </div>
                            <a href="comments.html?videoId=${videoId}" class="comment-link-btn" title="View Comments">
                                💬 <span class="comment-count">0</span>
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }

        function setupVideoCard(card) {
            const videoId = card.dataset.videoId;
            const youtubeId = card.dataset.youtubeId;

            // Interactive elements (only for logged-in users on index.html)
            const likeBtn = card.querySelector('.like-btn');
            const likeCountSpan = card.querySelector('.like-count');
            const commentCountSpan = card.querySelector('.comment-count');
            const likesRef = database.ref(`likes/${videoId}`);
            const commentsRef = database.ref(`comments/${videoId}`);

            // Custom player controls
            const bigPlayBtn = card.querySelector('.big-play-btn');
            const playPauseBtn = card.querySelector('.play-pause-btn');
            const rewindBtn = card.querySelector('.rewind-btn');
            const forwardBtn = card.querySelector('.forward-btn');
            const muteBtn = card.querySelector('.mute-btn');
            const volumeSlider = card.querySelector('.volume-slider');
            const fullscreenBtn = card.querySelector('.fullscreen-btn');
            const progressBarContainer = card.querySelector('.progress-bar-container');
            const progressBar = card.querySelector('.progress-bar');
            const timeDisplay = card.querySelector('.time-display');

            const videoOverlay = card.querySelector('.video-overlay');
            let player;

            if (isUserLoggedIn && likeBtn) { // Ensure these elements exist
                const userLikeRef = database.ref(`likes/${videoId}/${user.uid}`);

                // 1. Listen for real-time like count and user's like status
                likesRef.on('value', (snapshot) => {
                    likeCountSpan.textContent = snapshot.numChildren();
                    if (snapshot.hasChild(user.uid)) {
                        likeBtn.classList.add('liked');
                    } else {
                        likeBtn.classList.remove('liked');
                    }
                });

                // 2. Handle like button click
                likeBtn.addEventListener('click', () => {
                    if (likeBtn.classList.contains('liked')) {
                        userLikeRef.remove();
                    } else {
                        userLikeRef.set(true);
                    }
                });

                // Listen for real-time comment count
                commentsRef.on('value', (snapshot) => {
                    const comments = snapshot.val();
                    const count = comments ? Object.keys(comments).length : 0;
                    commentCountSpan.textContent = count;
                });

                // Enable interactive buttons
                likeBtn.disabled = false;
            }

            function createPlayer() {
                if (!isYouTubeApiReady) {
                    console.log("YouTube API is not ready yet. Please wait.");
                    // Optionally, show a message to the user.
                    return;
                }
                if (player) return;

                // **THE FIX:** Remove the old player container and create a new one.
                // This ensures the YouTube API has a clean element to attach to.
                let playerContainer = card.querySelector('.video-player-container');
                const newPlayerContainer = document.createElement('div');
                newPlayerContainer.className = 'video-player-container';
                playerContainer.parentNode.replaceChild(newPlayerContainer, playerContainer);
                playerContainer = newPlayerContainer; // Use the new container

                player = new YT.Player(playerContainer, {
                    height: '100%',
                    width: '100%',
                    videoId: youtubeId,
                    playerVars: {
                        'playsinline': 1,
                        'autoplay': 1,
                        'controls': 0,
                        'rel': 0,
                        'showinfo': 0,
                        'modestbranding': 1
                    },
                    events: {
                        'onReady': onPlayerReady,
                        'onStateChange': onPlayerStateChange
                    }
                });
                players[videoId] = player;
            }

            function stopOtherPlayers() {
                for (const pId in players) {
                    if (pId !== videoId && players[pId] && typeof players[pId].pauseVideo === 'function') {
                        players[pId].pauseVideo();
                    }
                }
            }

            function onPlayerReady(event) {
                event.target.playVideo();
                card.classList.add('is-playing');
                updateVolumeUI();
                const duration = player.getDuration();
                timeDisplay.textContent = `0:00 / ${formatTime(duration)}`;

                // Start interval for this player
                const progressInterval = setInterval(() => {
                    updateProgress();
                }, 250);
                card.dataset.progressIntervalId = progressInterval;
            }

            function onPlayerStateChange(event) {
                if (event.data === YT.PlayerState.PLAYING) {
                    videoOverlay.style.display = 'none';
                    playPauseBtn.classList.add('paused'); // Show pause icon
                } else {
                    videoOverlay.style.display = 'flex';
                    playPauseBtn.classList.remove('paused'); // Show play icon
                    // If video ends or is stopped, clear its interval
                    if (event.data === YT.PlayerState.ENDED || event.data === YT.PlayerState.PAUSED) {
                        if (event.data === YT.PlayerState.ENDED) {
                            // Redirect to the quiz page for this video
                            window.location.href = `quiz.html?videoId=${videoId}`;
                        }
                        clearInterval(card.dataset.progressIntervalId);
                    }
                }
            }

            function updateProgress() {
                if (player && typeof player.getCurrentTime === 'function') {
                    const currentTime = player.getCurrentTime();
                    const duration = player.getDuration();
                    if (duration > 0) {
                        const progressPercent = (currentTime / duration) * 100;
                        progressBar.style.width = `${progressPercent}%`;
                        timeDisplay.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
                    }
                }
            }

            function updateVolumeUI() {
                if (!player) return;
                if (player.isMuted()) {
                    muteBtn.classList.add('muted');
                    volumeSlider.value = 0;
                } else {
                    muteBtn.classList.remove('muted');
                    volumeSlider.value = player.getVolume();
                }
            }

            // Event Listeners for controls
            bigPlayBtn.addEventListener('click', () => {
                if (!isUserLoggedIn && window.location.pathname.includes('landing.html')) {
                    window.location.href = 'login.html';
                    return;
                }
                stopOtherPlayers();
                createPlayer();
            });

            playPauseBtn.addEventListener('click', () => {
                if (!player) return;
                const state = player.getPlayerState();
                if (state === YT.PlayerState.PLAYING) {
                    player.pauseVideo();
                } else {
                    player.playVideo();
                }
            });

            rewindBtn.addEventListener('click', () => player && player.seekTo(player.getCurrentTime() - 10, true));
            forwardBtn.addEventListener('click', () => player && player.seekTo(player.getCurrentTime() + 10, true));

            muteBtn.addEventListener('click', () => {
                if (!player) return;
                player.isMuted() ? player.unMute() : player.mute();
                updateVolumeUI();
            });

            volumeSlider.addEventListener('input', (e) => {
                if (!player) return;
                player.setVolume(e.target.value);
                if (e.target.value > 0 && player.isMuted()) {
                    player.unMute();
                }
                updateVolumeUI();
            });

            progressBarContainer.addEventListener('click', (e) => {
                if (!player) return;
                const rect = progressBarContainer.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const newTime = (clickX / rect.width) * player.getDuration();
                player.seekTo(newTime, true);
            });

            fullscreenBtn.addEventListener('click', () => {
                card.classList.toggle('fullscreen');
                fullscreenBtn.classList.toggle('minimized');
            });
        }

        // Fetch videos and build the grid
        const videoContainer = document.querySelector('.video-grid-container');
        fetchAndBuildVideos(videoContainer);

        function fetchAndBuildVideos(container, searchTerm = '') {
            const videosRef = database.ref('videos');
            videosRef.once('value', (snapshot) => {
                container.innerHTML = ''; // Clear loading spinner or old content
                const videos = snapshot.val();

                if (videos) {
                    const completedLessons = getCompletedLessons();
                    let allVideos = [];

                    // Group videos by topic
                    const groupedVideos = {};
                    for (const videoId in videos) {
                        const videoData = videos[videoId];
                        const topic = videoData.topic || 'General';
                        if (!groupedVideos[topic]) {
                            groupedVideos[topic] = [];
                        }
                        groupedVideos[topic].push({ id: videoId, data: videoData });
                    }

                    // Define the desired order of topics for the curriculum
                    const topicOrder = ['HTML', 'CSS'];

                    // Flatten all videos into a single array in the correct order
                    topicOrder.forEach(topic => {
                        if (groupedVideos[topic]) {
                            groupedVideos[topic].sort((a, b) => a.id.localeCompare(b.id));
                            allVideos.push(...groupedVideos[topic]);
                        }
                    });

                    // Render videos for each topic
                    let lastTopic = '';
                    allVideos.forEach((video, index) => {
                        const isUnlocked = (index === 0) || completedLessons.includes(allVideos[index - 1].id);
                        const currentTopic = video.data.topic;

                        // Add topic heading if it's a new topic
                        if (currentTopic !== lastTopic) {
                            const topicHeading = document.createElement('h2');
                            topicHeading.textContent = currentTopic;
                            container.appendChild(topicHeading);
                            lastTopic = currentTopic;
                        }

                        // Create a grid container for each topic if it doesn't exist
                        let videoGrid = container.querySelector(`.video-grid[data-topic="${currentTopic}"]`);
                        if (!videoGrid) {
                            videoGrid = document.createElement('div');
                            videoGrid.className = 'video-grid';
                            videoGrid.dataset.topic = currentTopic;
                            container.appendChild(videoGrid);
                        }

                        const cardHTML = generateVideoCardHTML(video.id, video.data);
                        const cardFragment = document.createRange().createContextualFragment(cardHTML);
                        const cardElement = cardFragment.querySelector('.video-card');

                        if (!isUnlocked) {
                            cardElement.classList.add('locked');
                        }

                        // Search filter
                        const title = (video.data.title || '').toLowerCase();
                        const description = (video.data.description || '').toLowerCase();
                        const isVisible = searchTerm === '' || title.includes(searchTerm) || description.includes(searchTerm);
                        cardElement.style.display = isVisible ? 'flex' : 'none';

                        videoGrid.appendChild(cardElement);
                    });
                }

                // Now that cards are in the DOM, set them up
                const videoCards = document.querySelectorAll('.video-card:not(.locked)');
                videoCards.forEach(setupVideoCard);

                // Hide topic headings if all their videos are hidden by search
                document.querySelectorAll('.video-grid-container h2').forEach(heading => {
                    const grid = heading.nextElementSibling;
                    if (grid && grid.classList.contains('video-grid')) {
                        const visibleCards = grid.querySelectorAll('.video-card[style*="display: flex"]');
                        heading.style.display = visibleCards.length > 0 ? 'block' : 'none';
                    }
                });
            });
        }

        // Search Functionality
        if (searchBar) {
            searchBar.addEventListener('input', (e) => {
                fetchAndBuildVideos(videoContainer, e.target.value.toLowerCase());
            });
        }

        // User Menu Dropdown Toggle
        if (userMenuBtn) {
            userMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const userDropdown = document.getElementById('user-dropdown');
                userDropdown.style.display = userDropdown.style.display === 'block' ? 'none' : 'block';
            });

            document.getElementById('logout-btn').addEventListener('click', () => {
                auth.signOut();
            });

            window.addEventListener('click', () => {
                document.getElementById('user-dropdown').style.display = 'none';
            });
        }
    }
});