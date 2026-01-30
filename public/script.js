document.addEventListener('DOMContentLoaded', () => {
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');

  let conversationHistory = [];

  /**
   * Formats the model's response text, converting simple markdown to HTML.
   * @param {string} text - The raw text from the model.
   * @returns {string} The formatted HTML string.
   */
  const formatModelResponse = (text) => {
    // Convert **bold** text to <strong>
    let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Convert * list items to bullet points and handle newlines
    const lines = formattedText.split('\n');
    const processedLines = lines.map(line => {
      if (line.trim().startsWith('* ')) {
        // Replace asterisk with a bullet point entity
        return '&bull; ' + line.trim().substring(2);
      }
      return line;
    });

    // Join lines with <br> tags
    return processedLines.join('<br>');
  };

  /**
   * Appends a message to the chat box UI.
   * @param {string} text - The message text.
   * @param {string} role - 'user' or 'model'.
   * @returns {HTMLElement} The created message element.
   */
  const addMessageToUI = (text, role) => {
    const messageElement = document.createElement('div');
    messageElement.className = `message ${role}`;

    if (role === 'model') {
      // For model messages, use innerHTML to render formatted content
      messageElement.innerHTML = formatModelResponse(text);
    } else {
      // For user messages, use textContent for security
      messageElement.textContent = text;
    }

    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
    return messageElement;
  };

  /**
   * Handles the form submission to send a message to the chatbot.
   * @param {Event} e - The form submission event.
   */
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    const userText = userInput.value.trim();

    if (!userText) {
      return;
    }

    addMessageToUI(userText, 'user');
    conversationHistory.push({ role: 'user', text: userText });
    userInput.value = '';

    const thinkingMessageElement = addMessageToUI('Thinking...', 'model');
    // Use innerHTML for the thinking message as well, for consistency
    thinkingMessageElement.innerHTML = 'Thinking...';


    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ conversation: conversationHistory }),
      });

      if (!response.ok) {
        thinkingMessageElement.innerHTML = 'Failed to get response from server.';
        return;
      }

      const data = await response.json();

      if (data && data.result) {
        const modelText = data.result;
        // Update message content with formatted response
        thinkingMessageElement.innerHTML = formatModelResponse(modelText);
        conversationHistory.push({ role: 'model', text: modelText });
      } else {
        thinkingMessageElement.innerHTML = 'Sorry, no response received.';
      }
    } catch (error) {
      console.error('Error fetching chat response:', error);
      thinkingMessageElement.innerHTML = 'Failed to get response from server.';
    }
  };

  chatForm.addEventListener('submit', handleChatSubmit);
});