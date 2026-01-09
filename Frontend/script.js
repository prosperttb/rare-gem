const API_URL = 'http://localhost:8000/api';

// Generate unique user ID
const userId = 'user_' + Math.random().toString(36).substr(2, 9);

// State
let messages = [
    {
        role: 'assistant',
        content: "Hey there. I help you discover underrated movies you'll actually love. Tell me what you're in the mood for, or describe a movie you liked.",
        timestamp: new Date()
    }
];
let currentConversationId = null;
let conversationHistory = [];
let isLoading = false;

// DOM Elements
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menuBtn');
const closeSidebar = document.getElementById('closeSidebar');
const newChatBtn = document.getElementById('newChatBtn');
const messagesContainer = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const historyList = document.getElementById('historyList');

// Initialize
init();

function init() {
    renderMessages();
    loadHistory();
    
    // Event listeners
    menuBtn.addEventListener('click', () => sidebar.classList.add('open'));
    closeSidebar.addEventListener('click', () => sidebar.classList.remove('open'));
    newChatBtn.addEventListener('click', startNewChat);
    
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    messageInput.addEventListener('input', autoResize);
}

function startNewChat() {
    // Save current conversation if it has messages beyond the initial greeting
    if (messages.length > 1 && currentConversationId === null) {
        saveCurrentConversation();
    }
    
    // Reset to new chat
    currentConversationId = null;
    messages = [
        {
            role: 'assistant',
            content: "Hey there. finding great underrated movies is my specialty tell me what you like.",
            timestamp: new Date()
        }
    ];
    renderMessages();
    renderHistory();
    sidebar.classList.remove('open');
}

function autoResize() {
    messageInput.style.height = 'auto';
    messageInput.style.height = messageInput.scrollHeight + 'px';
}

async function sendMessage() {
    const content = messageInput.value.trim();
    if (!content || isLoading) return;
    
    // Add user message
    const userMessage = {
        role: 'user',
        content: content,
        timestamp: new Date()
    };
    messages.push(userMessage);
    
    messageInput.value = '';
    messageInput.style.height = 'auto';
    renderMessages();
    
    // Show loading
    isLoading = true;
    sendBtn.disabled = true;
    showLoading();
    
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: messages.map(m => ({ role: m.role, content: m.content }))
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Failed to get response');
        }
        
        // Add assistant message
        const assistantMessage = {
            role: 'assistant',
            content: data.response,
            timestamp: new Date()
        };
        messages.push(assistantMessage);
        
        // Auto-save conversation only after first real exchange
        if (messages.length >= 3 && currentConversationId === null) {
            await saveCurrentConversation();
        } else if (currentConversationId !== null) {
            await updateCurrentConversation();
        }
        
    } catch (error) {
        console.error('Error:', error);
        messages.push({
            role: 'assistant',
            content: 'Sorry, I encountered an error. Please check your connection and try again.',
            timestamp: new Date()
        });
    } finally {
        isLoading = false;
        sendBtn.disabled = false;
        renderMessages();
    }
}

function renderMessages() {
    const loadingMsg = document.getElementById('loading-message');
    if (loadingMsg) loadingMsg.remove();
    
    messagesContainer.innerHTML = '';
    
    messages.forEach((message, index) => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.role}`;
        
        const time = message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-content">
                <div class="avatar">
                    ${message.role === 'user' ? 'You' : `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                            <line x1="7" y1="2" x2="7" y2="22"></line>
                            <line x1="17" y1="2" x2="17" y2="22"></line>
                        </svg>
                    `}
                </div>
                <div class="message-body">
                    <div class="message-bubble">${message.content}</div>
                    <div class="message-actions">
                        <div class="message-time">${time}</div>
                        <button class="copy-btn" data-index="${index}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            Copy
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
    });
    
    // Add event listeners to copy buttons
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            copyMessage(index, this);
        });
    });
    
    // Force scroll to bottom
    setTimeout(() => {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 100);
}

function showLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message assistant';
    loadingDiv.id = 'loading-message';
    
    loadingDiv.innerHTML = `
        <div class="message-content">
            <div class="avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                    <line x1="7" y1="2" x2="7" y2="22"></line>
                    <line x1="17" y1="2" x2="17" y2="22"></line>
                </svg>
            </div>
            <div class="message-body">
                <div class="message-bubble">
                    <div class="loading">
                        <div class="loading-dot"></div>
                        <div class="loading-dot"></div>
                        <div class="loading-dot"></div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    messagesContainer.appendChild(loadingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function loadHistory() {
    try {
        const response = await fetch(`${API_URL}/history/${userId}`);
        conversationHistory = await response.json();
        renderHistory();
    } catch (error) {
        console.error('Failed to load history:', error);
    }
}

function renderHistory() {
    if (conversationHistory.length === 0) {
        historyList.innerHTML = '<div class="empty-history">No conversations yet</div>';
        return;
    }
    
    historyList.innerHTML = conversationHistory.map(conv => `
        <div class="history-item ${currentConversationId === conv.id ? 'active' : ''}" data-id="${conv.id}">
            <svg class="history-item-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span class="history-item-text">${conv.title}</span>
            <button class="history-item-delete" data-id="${conv.id}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>
        </div>
    `).join('');
    
    // Add event listeners
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', function(e) {
            if (!e.target.closest('.history-item-delete')) {
                const id = parseInt(this.getAttribute('data-id'));
                loadConversation(id);
            }
        });
    });
    
    document.querySelectorAll('.history-item-delete').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = parseInt(this.getAttribute('data-id'));
            deleteConversation(id);
        });
    });
}

async function loadConversation(conversationId) {
    try {
        const response = await fetch(`${API_URL}/history/${userId}/${conversationId}`);
        const data = await response.json();
        
        currentConversationId = conversationId;
        messages = data.messages.map(m => ({
            ...m,
            timestamp: new Date(m.timestamp)
        }));
        
        renderMessages();
        renderHistory();
        sidebar.classList.remove('open');
    } catch (error) {
        console.error('Failed to load conversation:', error);
    }
}

async function saveCurrentConversation() {
    try {
        // Generate title from first user message
        const firstUserMsg = messages.find(m => m.role === 'user');
        const title = firstUserMsg ? firstUserMsg.content.substring(0, 50) : 'New Conversation';
        
        const response = await fetch(`${API_URL}/history/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: userId,
                title: title,
                messages: messages
            })
        });
        
        const data = await response.json();
        currentConversationId = data.id;
        
        await loadHistory();
    } catch (error) {
        console.error('Failed to save conversation:', error);
    }
}

async function updateCurrentConversation() {
    if (!currentConversationId) return;
    
    try {
        // We'll use save with the same conversation ID to update
        const firstUserMsg = messages.find(m => m.role === 'user');
        const title = firstUserMsg ? firstUserMsg.content.substring(0, 50) : 'New Conversation';
        
        await fetch(`${API_URL}/history/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: userId,
                title: title,
                messages: messages
            })
        });
        
        await loadHistory();
    } catch (error) {
        console.error('Failed to update conversation:', error);
    }
}

async function deleteConversation(conversationId) {
    if (!confirm('Delete this conversation?')) return;
    
    try {
        await fetch(`${API_URL}/history/${userId}/${conversationId}`, {
            method: 'DELETE'
        });
        
        if (currentConversationId === conversationId) {
            startNewChat();
        }
        
        await loadHistory();
    } catch (error) {
        console.error('Failed to delete conversation:', error);
    }
}

function copyMessage(index, btnElement) {
    const message = messages[index];
    navigator.clipboard.writeText(message.content).then(() => {
        const originalHTML = btnElement.innerHTML;
        
        btnElement.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            Copied
        `;
        btnElement.classList.add('copied');
        
        setTimeout(() => {
            btnElement.innerHTML = originalHTML;
            btnElement.classList.remove('copied');
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}