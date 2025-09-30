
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

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const database = firebase.database();

    const quizData = [
        {
            question: "What does the HTML acronym 'HTML' stand for?",
            options: ["HyperText Markup Language", "High-Level Textual Language", "Hyperlink and Text Markup Language", "Home Tool Markup Language"],
            answer: 0
        },
        {
            question: "Which CSS property is used to change the text color of an element?",
            options: ["font-color", "text-color", "color", "font-style"],
            answer: 2
        },
        {
            question: "Which keyword is used to declare a variable in JavaScript that cannot be reassigned?",
            options: ["var", "let", "const", "static"],
            answer: 2
        },
        {
            question: "What is the correct HTML for referring to an external style sheet?",
            options: [
                '&lt;stylesheet&gt;style.css&lt;/stylesheet&gt;',
                '&lt;link rel="stylesheet" type="text/css" href="style.css"&gt;',
                '&lt;style src="style.css"&gt;'
            ],
            answer: 1
        }
    ];

    const quizContainer = document.getElementById('quiz-container');
    const progressBar = document.getElementById('progress-bar');
    let correctAnswers = 0;

    function buildQuiz() {
        quizData.forEach((data, index) => {
            const quizCard = document.createElement('div');
            quizCard.className = 'quiz-card';

            const question = document.createElement('h2');
            question.innerHTML = `Q${index + 1}: ${data.question}`;
            quizCard.appendChild(question);

            const optionsForm = document.createElement('form');
            optionsForm.className = 'quiz-options';
            optionsForm.id = `quiz-form-${index}`;

            data.options.forEach((optionText, optionIndex) => {
                const label = document.createElement('label');
                label.className = 'option';
                label.innerHTML = `
                    <input type="radio" name="option" value="${optionIndex}">
                    <span class="checkmark"></span>
                    ${optionText}
                `;
                optionsForm.appendChild(label);
            });
            quizCard.appendChild(optionsForm);

            const feedback = document.createElement('p');
            feedback.className = 'feedback';
            quizCard.appendChild(feedback);

            const checkButton = document.createElement('button');
            checkButton.textContent = 'Check';
            checkButton.addEventListener('click', () => checkAnswer(index));
            quizCard.appendChild(checkButton);

            quizContainer.appendChild(quizCard);
        });
    }

    function checkAnswer(questionIndex) {
        const form = document.getElementById(`quiz-form-${questionIndex}`);
        const selectedOption = form.querySelector('input[name="option"]:checked');
        const quizCard = form.closest('.quiz-card');
        const feedbackEl = quizCard.querySelector('.feedback');
        const button = quizCard.querySelector('button');

        if (!selectedOption) {
            feedbackEl.textContent = 'Please select an answer!';
            return;
        }

        if (parseInt(selectedOption.value) === quizData[questionIndex].answer) {
            feedbackEl.textContent = '✅ Correct!';
            feedbackEl.className = 'feedback correct';
            correctAnswers++;
        } else {
            feedbackEl.textContent = '❌ Wrong!';
            feedbackEl.className = 'feedback wrong';
        }

        button.disabled = true;
        const progress = (correctAnswers / quizData.length) * 100;
        progressBar.style.width = `${progress}%`;
    }

    buildQuiz();
});