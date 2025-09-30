document.addEventListener('DOMContentLoaded', () => {
    // In a real app, this would likely be part of your Firebase data
    const allQuizzes = {
        video01: {
            title: "Introduction to HTML",
            questions: [
                { question: "What does HTML stand for?", options: ["HyperText Markup Language", "High-Level Textual Language", "Hyperlink and Text Markup Language"], answer: 0 },
                { question: "What is the root element of an HTML page?", options: ["<body>", "<html>", "<head>"], answer: 1 },
                { question: "Which element is used to specify a title for the document?", options: ["<head>", "<meta>", "<title>"], answer: 2 },
                { question: "What is the correct HTML for creating a hyperlink?", options: ['<a url="...">', '<a href="...">', '<a>...</a>'], answer: 1 },
                { question: "Which element is a container for all the visible contents?", options: ["<body>", "<br>", "<div>"], answer: 0 }
            ]
        },
        video02: {
            title: "HTML Elements and Tags",
            questions: [
                { question: "Which of these is NOT a valid HTML tag?", options: ["<p>", "<div>", "<block>"], answer: 2 },
                { question: "What is an attribute in HTML?", options: ["The main content of an element", "A special word to define the element's structure", "Extra information about an element"], answer: 2 },
                { question: "Which character is used to indicate an end tag?", options: ["/", "<", "*"], answer: 0 },
                { question: "Are HTML tags case sensitive?", options: ["Yes", "No", "Only for certain tags"], answer: 1 },
                { question: "What is a 'void' or 'empty' element?", options: ["An element with no content", "An element that is hidden", "An element with an error"], answer: 0 }
            ]
        },
        // Add more quizzes for other videos here...
    };

    const quizTitleEl = document.getElementById('quiz-title');
    const quizContainer = document.getElementById('quiz-container');
    const submitBtn = document.getElementById('submit-quiz-btn');
    const resultsContainer = document.getElementById('results-container');

    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('videoId');
    const currentQuiz = allQuizzes[videoId];

    if (!currentQuiz) {
        quizTitleEl.textContent = 'Quiz Not Found';
        quizContainer.innerHTML = '<p>The quiz for this lesson could not be found. Please go back and select a lesson.</p>';
        submitBtn.style.display = 'none';
        return;
    }

    quizTitleEl.textContent = `Quiz: ${currentQuiz.title}`;
    buildQuiz();

    function buildQuiz() {
        quizContainer.innerHTML = '';
        currentQuiz.questions.forEach((q, index) => {
            const card = document.createElement('div');
            card.className = 'quiz-card';

            const questionTitle = document.createElement('h2');
            questionTitle.textContent = `Q${index + 1}: ${q.question}`;
            card.appendChild(questionTitle);

            const optionsDiv = document.createElement('div');
            optionsDiv.className = 'quiz-options';

            q.options.forEach((optionText, optionIndex) => {
                const label = document.createElement('label');
                label.className = 'option';
                label.innerHTML = `
                    <input type="radio" name="question-${index}" value="${optionIndex}">
                    <span class="checkmark"></span>
                    ${optionText}
                `;
                optionsDiv.appendChild(label);
            });

            card.appendChild(optionsDiv);
            quizContainer.appendChild(card);
        });
    }

    submitBtn.addEventListener('click', () => {
        const answers = [];
        const questionCount = currentQuiz.questions.length;

        for (let i = 0; i < questionCount; i++) {
            const selected = document.querySelector(`input[name="question-${i}"]:checked`);
            if (!selected) {
                alert(`Please answer all ${questionCount} questions before submitting.`);
                return;
            }
            answers.push(parseInt(selected.value));
        }

        checkAnswers(answers);
    });

    function checkAnswers(userAnswers) {
        let score = 0;
        currentQuiz.questions.forEach((q, index) => {
            if (userAnswers[index] === q.answer) {
                score++;
            }
        });

        showResults(score, currentQuiz.questions.length);
    }

    function showResults(score, total) {
        quizContainer.style.display = 'none';
        submitBtn.style.display = 'none';
        resultsContainer.style.display = 'block';

        const passThreshold = 3;
        const didPass = score >= passThreshold;

        let resultsHTML = `
            <h2 class="${didPass ? 'results-pass' : 'results-fail'}">${didPass ? 'Congratulations, You Passed!' : 'Keep Studying!'}</h2>
            <p class="results-score">Your Score: ${score} / ${total}</p>
            <p class="results-message">${didPass ? 'The next lesson is now unlocked. Great job!' : 'You need at least 3 correct answers to pass. Feel free to try again!'}</p>
            <div class="results-actions">
                ${!didPass ? '<button onclick="location.reload()">Retry Quiz</button>' : ''}
                <a href="index.html"><button>Return to Course</button></a>
            </div>
        `;

        resultsContainer.innerHTML = resultsHTML;

        if (didPass) {
            completeLesson(videoId);
        }
    }

    function getCompletedLessons() {
        const completed = localStorage.getItem('completedLessons');
        return completed ? JSON.parse(completed) : [];
    }

    function completeLesson(lessonId) {
        const completed = getCompletedLessons();
        if (!completed.includes(lessonId)) {
            completed.push(lessonId);
            localStorage.setItem('completedLessons', JSON.stringify(completed));
        }
    }
});