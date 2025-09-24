document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');
    const chatMessages = document.getElementById('chat-messages');
    const loadingIndicator = document.getElementById('loading-indicator');
    const imageInput = document.getElementById('image-input');
    const uploadButton = document.getElementById('upload-button');
    const speechInputButton = document.getElementById('speech-input-button'); // New element
    const voiceToggle = document.getElementById('voice-toggle');
    const speakToggle = document.getElementById('speak-toggle');
    const currentLanguageElement = document.getElementById('current-language');

    const API_KEY = "AIzaSyBFtaZHuLrInjxNxiZhW0MuZKnCK6HhaqM"; // Existing API Key for Gemini
    const SERVER_URL = "http://localhost:3000"; // Our Node.js server URL

    const CONVERSATIONAL_AI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;
    const IMAGE_AI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

    let conversationHistory = [];
    let isVoiceEnabled = true;
    let isSpeakEnabled = true; // This will now control speech recognition
    let speechSynthesis = window.speechSynthesis;
    let voices = [];
    let detectedLanguage = 'ar';
    let recognition; // Declare SpeechRecognition object
    let isRecognizing = false; // Track if speech recognition is active

    // Initialize SpeechRecognition
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = false; // Stop after first result
        recognition.interimResults = false; // Only return final results
        recognition.lang = detectedLanguage; // Set initial language

        recognition.onstart = () => {
            isRecognizing = true;
            speakToggle.classList.add('active');
            speakToggle.innerHTML = '<i class="fas fa-microphone-slash"></i> استمع... / Listening...';
            console.log('Speech recognition started.');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log('Speech recognized:', transcript);
            userInput.value = transcript; // Put recognized text into input
            sendMessage(); // Send the recognized text
        };

        recognition.onend = () => {
            isRecognizing = false;
            speakToggle.classList.remove('active');
            speakToggle.innerHTML = '<i class="fas fa-microphone"></i> تكلم / Speak';
            console.log('Speech recognition ended.');
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            isRecognizing = false;
            speakToggle.classList.remove('active');
            speakToggle.innerHTML = '<i class="fas fa-microphone"></i> تكلم / Speak';
            if (event.error === 'no-speech') {
                console.log('No speech detected. Please try again.');
            }
        };
    } else {
        console.warn('Web Speech API not supported in this browser.');
        speakToggle.disabled = true; // Disable speak button if not supported
        speakToggle.innerHTML = '<i class="fas fa-microphone-slash"></i> غير مدعوم / Not Supported';
    }

    let languageNames = {
        'ar': 'العربية',
        'en': 'English',
        'es': 'Español',
        'fr': 'Français',
        'de': 'Deutsch',
        'zh': '中文',
        'ja': '日本語',
        'ru': 'Русский',
        'hi': 'हिन्दी',
        'pt': 'Português',
        'it': 'Italiano'
    };



    // كشف لغة النص تلقائياً
    function detectLanguage(text) {
        // تحقق من الحروف العربية
        if (/[\u0600-\u06FF]/.test(text)) {
            return 'ar';
        }
        // تحقق من الحروف الصينية/اليابانية
        if (/[\u4E00-\u9FFF]/.test(text)) {
            return 'zh';
        }
        // تحقق من الحروف الكورية
        if (/[\uAC00-\uD7AF]/.test(text)) {
            return 'ko';
        }
        // تحقق من الحروف اليابانية
        if (/[\u3040-\u309F]/.test(text)) {
            return 'ja';
        }
        // تحقق من الحروف السيريلية (الروسية)
        if (/[\u0400-\u04FF]/.test(text)) {
            return 'ru';
        }
        
        // إذا لم تكن أي من اللغات السابقة، نعتبر أنها إنجليزية
        return 'en';
    }

    // تهيئة الأصوات مع دعم جميع اللغات
    function loadVoices() {
        voices = speechSynthesis.getVoices();
    }

    speechSynthesis.onvoiceschanged = () => {
        loadVoices();
        console.log('Voices loaded:', voices.length, 'voices available.');
    };
    loadVoices();
    console.log('Initial voices loaded:', voices.length, 'voices available.');

    // تفعيل/إلغاء تفعيل الصوت
    voiceToggle.addEventListener('click', () => {
        isVoiceEnabled = !isVoiceEnabled;
        console.log('Voice Toggle clicked. isVoiceEnabled:', isVoiceEnabled);
        if (isVoiceEnabled) {
            voiceToggle.innerHTML = '<i class="fas fa-volume-up"></i> إيقاف الصوت / Disable Voice';
            voiceToggle.classList.add('active');
        } else {
            voiceToggle.innerHTML = '<i class="fas fa-volume-mute"></i> تفعيل الصوت / Enable Voice';
            voiceToggle.classList.remove('active');
            speechSynthesis.cancel();
        }
    });

    // تفعيل/إلغاء تفعيل التكلم (الآن للتعرف على الكلام)
    speakToggle.addEventListener('click', () => {
        if (recognition) {
            if (isRecognizing) {
                recognition.stop();
                console.log('Speech recognition stopped by user.');
            } else {
                // Stop any ongoing speech synthesis before starting recognition
                speechSynthesis.cancel();
                recognition.lang = detectedLanguage; // Set language for recognition
                recognition.start();
                console.log('Speech recognition started by user.');
            }
        } else {
            console.warn('Speech recognition not available.');
        }
    });

    // تحديث عرض اللغة الحالية
    function updateLanguageDisplay() {
        const languageName = languageNames[detectedLanguage] || detectedLanguage;
        currentLanguageElement.textContent = `اللغة: ${languageName} / Language: ${languageName}`;
        if (recognition) {
            recognition.lang = detectedLanguage; // Update speech recognition language
        }
    }

    // تحويل النص إلى كلام مع اختيار الصوت المناسب للغة
    function speakText(text) {
        console.log('speakText called. Text:', text, 'isVoiceEnabled:', isVoiceEnabled, 'isSpeakEnabled:', isSpeakEnabled, 'speechSynthesis:', speechSynthesis);
        if (!isVoiceEnabled || !speechSynthesis || !isSpeakEnabled) {
            console.log('speakText aborted due to conditions. isVoiceEnabled:', isVoiceEnabled, 'isSpeakEnabled:', isSpeakEnabled);
            return;
        }
        
        speechSynthesis.cancel();
        
        // البحث عن صوت يدعم اللغة المكتشفة
        const suitableVoices = voices.filter(voice => voice.lang.includes(detectedLanguage));
        const voice = suitableVoices.length > 0 ? suitableVoices[0] : voices[0];
        
        if (!voice) {
            console.log('No suitable voice found for language:', detectedLanguage, 'Available voices:', voices.map(v => v.lang));
            return;
        }
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 1;
        
        utterance.onstart = () => console.log('Speech started for:', text);
        utterance.onend = () => console.log('Speech ended for:', text);
        utterance.onerror = (event) => console.error('Speech error:', event.error);

        speechSynthesis.speak(utterance);
    }

    // عرض الرسائل
    function displayMessage(sender, message, isImage = false) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', sender);
        
        const avatar = document.createElement('div');
        avatar.classList.add('avatar');
        avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        const contentElement = document.createElement('div');
        contentElement.classList.add('message-content');
        
        if (isImage) {
            const imgElement = document.createElement('img');
            imgElement.src = message;
            imgElement.alt = `${sender} image`;
            contentElement.appendChild(imgElement);
        } else {
            contentElement.textContent = message;
        }
        
        messageElement.appendChild(avatar);
        messageElement.appendChild(contentElement);
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        if (sender === 'ai' && !isImage) {
            // Only speak if voice output is enabled
            if (isVoiceEnabled) {
                speakText(message);
            }
        }
    }

    // تحميل الصور
    uploadButton.addEventListener('click', () => imageInput.click());

    async function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    }

    // إرسال الرسالة
    async function sendMessage() {
        const message = userInput.value.trim();
        const files = imageInput.files;

        if (message === '' && files.length === 0) return;

        if (message === '' && files.length === 0) return;

        const lowerCaseMessage = message.toLowerCase();

        // Check for specific greetings
        if (lowerCaseMessage === 'السلام عليكم' || lowerCaseMessage === 'hallo' || lowerCaseMessage === 'bonjour' || lowerCaseMessage === 'سلام') {
            displayMessage('ai', 'مرحبا معك mohamed aroussi');
            userInput.value = '';
            imageInput.value = '';
            userInput.style.height = 'auto';
            return; // Stop further processing
        }

        // Check for questions about creation
        const creationQuestions = ['من صنعك', 'who made you', 'who created you', 'بأي طريقة اخرى', 'بأي لغة', 'how were you made', 'what language are you built in'];
        const isCreationQuestion = creationQuestions.some(q => lowerCaseMessage.includes(q));

        if (isCreationQuestion) {
            displayMessage('ai', 'صنعني محمد العروسي يعيش في تونس عاصمة صفاقس');
            userInput.value = '';
            imageInput.value = '';
            userInput.style.height = 'auto';
            return; // Stop further processing
        }

        // Check for questions about the website
        const websiteQuestions = ['ماهو موقعكم', 'what is your website', 'your website'];
        const isWebsiteQuestion = websiteQuestions.some(q => lowerCaseMessage.includes(q));

        if (isWebsiteQuestion) {
            displayMessage('ai', 'www.facebook.com');
            userInput.value = '';
            imageInput.value = '';
            userInput.style.height = 'auto';
            return; // Stop further processing
        }

        // كشف لغة الرسالة
        detectedLanguage = detectLanguage(message);
        updateLanguageDisplay();
        if (recognition) {
            recognition.lang = detectedLanguage; // Update recognition language
        }

        loadingIndicator.style.display = 'flex';
        sendButton.disabled = true;

        const userParts = [];
        if (message) {
            userParts.push({ text: message });
            displayMessage('user', message);
            // Send user message to our server to append to Google Sheet
            try {
                await fetch(`${SERVER_URL}/append-sheet`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ message: message })
                });
                console.log("Message sent to server for Google Sheet.");
            } catch (error) {
                console.error("Error sending message to server for Google Sheet:", error);
            }
        }

        const imageParts = [];
        if (files.length > 0) {
            for (const file of files) {
                const base64Data = await fileToBase64(file);
                imageParts.push({
                    inlineData: {
                        mimeType: file.type,
                        data: base64Data
                    }
                });
                displayMessage('user', `data:${file.type};base64,${base64Data}`, true);
            }
        }

        userInput.value = '';
        imageInput.value = '';
        userInput.style.height = 'auto';

        // Add a language instruction to the user's message for the AI
        const languageInstruction = { text: `Please respond in ${languageNames[detectedLanguage] || detectedLanguage}.` };
        const currentMessageContent = [...userParts, languageInstruction, ...imageParts];
        conversationHistory.push({ role: "user", parts: currentMessageContent });

        try {
            const endpoint = imageParts.length > 0 ? IMAGE_AI_ENDPOINT : CONVERSATIONAL_AI_ENDPOINT;
            
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: conversationHistory,
                    generationConfig: {
                        temperature: 0.7,
                        topP: 0.95,
                        topK: 40,
                        maxOutputTokens: 1024,
                    },
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`API Error: ${response.status} - ${errorData.error.message}`);
            }

            const data = await response.json();
            let aiResponseParts = [];

            if (data.candidates && data.candidates.length > 0 && data.candidates[0].content && data.candidates[0].content.parts) {
                aiResponseParts = data.candidates[0].content.parts;
            }

            if (aiResponseParts.length === 0) {
                displayMessage('ai', "عذرًا، لم أتمكن من الحصول على رد.");
            } else {
                const modelResponseContent = [];
                aiResponseParts.forEach(part => {
                    if (part.text) {
                        displayMessage('ai', part.text);
                        modelResponseContent.push({ text: part.text });
                    } else if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
                        displayMessage('ai', `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`, true);
                        modelResponseContent.push({ inlineData: part.inlineData });
                    }
                });
                conversationHistory.push({ role: "model", parts: modelResponseContent });
            }

        } catch (error) {
            console.error('Error:', error);
            displayMessage('ai', `خطأ: ${error.message}. يرجى المحاولة مرة أخرى.`);
        } finally {
            loadingIndicator.style.display = 'none';
            sendButton.disabled = false;
        }
    }

    // أحداث الأزرار
    sendButton.addEventListener('click', sendMessage);
    
    userInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
    
    // تكبير منطقة النص تلقائيًا
    userInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });


    // تحديث اللغة في البداية
    updateLanguageDisplay();
});
