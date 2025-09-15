document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');
    const chatMessages = document.getElementById('chat-messages');
    const loadingIndicator = document.getElementById('loading-indicator');
    const imageInput = document.getElementById('image-input');
    const uploadButton = document.getElementById('upload-button');

    const API_KEY = "AIzaSyBFtaZHuLrInjxNxiZhW0MuZKnCK6HhaqM"; // API key re-updated due to expiration
    const CONVERSATIONAL_AI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;
    const IMAGE_AI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`; // Using gemini-2.0-flash for multimodal capabilities

    let conversationHistory = [];

    function displayMessage(sender, message, isImage = false) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', sender);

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

        messageElement.appendChild(contentElement);
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight; // Scroll to bottom
    }

    uploadButton.addEventListener('click', () => imageInput.click());

    async function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]); // Get base64 part
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    }

    async function sendMessage() {
        const message = userInput.value.trim();
        const files = imageInput.files;

        if (message === '' && files.length === 0) return;

        loadingIndicator.style.display = 'flex'; // Show loading indicator

        const userParts = [];
        if (message) {
            userParts.push({ text: message });
            displayMessage('user', message);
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
                // Display uploaded image in chat
                displayMessage('user', `data:${file.type};base64,${base64Data}`, true);
            }
        }

        // Clear input fields
        userInput.value = '';
        imageInput.value = ''; // Clear selected files

        const currentMessageContent = [...userParts, ...imageParts];
        conversationHistory.push({ role: "user", parts: currentMessageContent });

        try {
            const response = await fetch(CONVERSATIONAL_AI_ENDPOINT, { // Use CONVERSATIONAL_AI_ENDPOINT for multimodal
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
                displayMessage('ai', "Sorry, I couldn't get a response.");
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
            displayMessage('ai', `Error: ${error.message}. Please try again.`);
        } finally {
            loadingIndicator.style.display = 'none'; // Hide loading indicator
        }
    }

    sendButton.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            sendMessage();
        }
    });
});