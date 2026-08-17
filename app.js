/**
 * Real Chat Engine for Dog Walker App (Frontend Mentor Remake)
 * Persisted using localStorage
 */

const STORAGE_KEY = 'fem_dog_chat_messages_v2';
const SOUND_KEY = 'fem_dog_chat_sound_enabled';

// Seed conversation matching the original Frontend Mentor design
const DEFAULT_MESSAGES = [
  {
    id: 'seed-1',
    sender: 'walker',
    type: 'text',
    text: "That sounds great. I’d be happy with that.",
    time: '10:24 AM'
  },
  {
    id: 'seed-2',
    sender: 'walker',
    type: 'text',
    text: "Could you send over some pictures of your dog, please?",
    time: '10:25 AM'
  },
  {
    id: 'seed-3',
    sender: 'user',
    type: 'images',
    images: [
      'images/dog-image-1.jpg',
      'images/dog-image-2.jpg',
      'images/dog-image-3.jpg'
    ],
    time: '10:28 AM'
  },
  {
    id: 'seed-4',
    sender: 'user',
    type: 'text',
    text: "Here are a few pictures. She’s a happy girl!",
    time: '10:29 AM'
  },
  {
    id: 'seed-5',
    sender: 'user',
    type: 'text',
    text: "Can you make it?",
    time: '10:30 AM'
  },
  {
    id: 'seed-6',
    sender: 'walker',
    type: 'text',
    text: "She looks so happy! The time we discussed works. How long shall I take her out for?",
    time: '10:32 AM'
  },
  {
    id: 'seed-7',
    sender: 'walker',
    type: 'booking_option',
    optionId: 'walk-30',
    title: '30 minute walk',
    price: '$29',
    selected: false,
    time: '10:32 AM'
  },
  {
    id: 'seed-8',
    sender: 'walker',
    type: 'booking_option',
    optionId: 'walk-60',
    title: '1 hour walk',
    price: '$49',
    selected: false,
    time: '10:32 AM'
  }
];

// Contextual responses from Samuel Green
const WALKER_RESPONSES = [
  "Sounds like a great plan! I'll make sure she gets plenty of exercise and fresh water. 🐾",
  "Perfect! I will arrive right on time. Please have her favorite leash ready!",
  "She has such wonderful energy! I love walking her around the park.",
  "Got it! I will send you photo updates during our walk so you know how she is doing. 📸",
  "Don't worry, she is in safe hands! I've been walking dogs in this neighborhood for over 4 years.",
  "Awesome! Let me know if there are any specific route preferences or allergies to watch out for."
];

// State
let messages = [];
let soundEnabled = true;
let isTyping = false;
let audioCtx = null;

// Initialize Sound Synthesizer
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playSound(type) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'send') {
      // Crisp subtle pop
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'receive') {
      // Pleasant two-tone chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.09); // A5
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch (e) {
    console.debug('Audio error:', e);
  }
}

// Storage Helpers
function loadStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        messages = parsed;
        return;
      }
    }
  } catch (err) {
    console.warn('Failed to parse localStorage messages:', err);
  }
  // Default seed
  messages = JSON.parse(JSON.stringify(DEFAULT_MESSAGES));
  saveStorage();
}

function saveStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch (err) {
    console.warn('Failed to save to localStorage:', err);
  }
}

function loadSoundPref() {
  const pref = localStorage.getItem(SOUND_KEY);
  if (pref !== null) {
    soundEnabled = pref === 'true';
  }
  updateSoundUI();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  localStorage.setItem(SOUND_KEY, String(soundEnabled));
  updateSoundUI();
  showToast(soundEnabled ? '🔔 Sound notifications enabled' : '🔕 Sound notifications muted');
}

function updateSoundUI() {
  const soundBtn = document.getElementById('soundToggleBtn');
  if (soundBtn) {
    soundBtn.innerHTML = soundEnabled 
      ? '<i class="fas fa-volume-up"></i> Sound: ON' 
      : '<i class="fas fa-volume-mute"></i> Sound: OFF';
  }
}

// Format current time
function getCurrentTime() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  minutes = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutes} ${ampm}`;
}

// Render Messages to DOM
function renderMessages() {
  const container = document.getElementById('chatMessages');
  if (!container) return;

  container.innerHTML = '';

  messages.forEach((msg) => {
    const msgEl = createMessageElement(msg);
    if (msgEl) {
      container.appendChild(msgEl);
    }
  });

  // Typing indicator
  if (isTyping) {
    const typingEl = document.createElement('div');
    typingEl.className = 'message-bubble message-left typing-bubble animate-fade-in';
    typingEl.innerHTML = `
      <div class="typing-indicator">
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;
    container.appendChild(typingEl);
  }

  scrollToBottom();
}

function createMessageElement(msg) {
  const isWalker = msg.sender === 'walker';
  const wrapper = document.createElement('div');

  if (msg.type === 'text') {
    wrapper.className = `message-bubble ${isWalker ? 'message-left' : 'message-right'} animate-fade-in`;
    wrapper.setAttribute('data-id', msg.id);

    const p = document.createElement('p');
    p.textContent = msg.text;
    wrapper.appendChild(p);

    if (msg.time) {
      const timeSpan = document.createElement('span');
      timeSpan.className = 'message-time';
      timeSpan.textContent = msg.time;
      wrapper.appendChild(timeSpan);
    }
    return wrapper;
  }

  if (msg.type === 'images') {
    wrapper.className = 'message-images-row message-right animate-fade-in';
    wrapper.setAttribute('data-id', msg.id);

    const imgContainer = document.createElement('div');
    imgContainer.className = 'dog-pictures';

    msg.images.forEach((src, idx) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = `Dog photo ${idx + 1}`;
      img.className = 'dog-img';
      img.addEventListener('click', () => openPhotoModal(src));
      imgContainer.appendChild(img);
    });

    wrapper.appendChild(imgContainer);

    if (msg.time) {
      const timeSpan = document.createElement('span');
      timeSpan.className = 'message-time text-right';
      timeSpan.textContent = msg.time;
      wrapper.appendChild(timeSpan);
    }
    return wrapper;
  }

  if (msg.type === 'booking_option') {
    wrapper.className = `message-bubble message-left message-booking-option ${msg.selected ? 'is-selected' : ''} animate-fade-in`;
    wrapper.setAttribute('data-id', msg.id);
    wrapper.setAttribute('data-option-id', msg.optionId);

    wrapper.innerHTML = `
      <div class="booking-left">
        <span class="booking-radio ${msg.selected ? 'checked' : ''}">
          <i class="fas fa-check"></i>
        </span>
        <span class="booking-title">${escapeHtml(msg.title)}</span>
      </div>
      <span class="booking-price">${escapeHtml(msg.price)}</span>
    `;

    wrapper.addEventListener('click', () => handleBookingClick(msg));
    return wrapper;
  }

  return null;
}

function scrollToBottom() {
  const container = document.getElementById('chatMessages');
  if (container) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    });
  }
}

// User Actions
function handleSendMessage(text) {
  const trimmed = text ? text.trim() : '';
  if (!trimmed) return;

  const newMsg = {
    id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
    sender: 'user',
    type: 'text',
    text: trimmed,
    time: getCurrentTime()
  };

  messages.push(newMsg);
  saveStorage();
  renderMessages();
  playSound('send');

  // Trigger Walker Bot Response
  triggerWalkerReply(trimmed);
}

function handleSendImages(imageUrls) {
  if (!imageUrls || imageUrls.length === 0) return;

  const newMsg = {
    id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
    sender: 'user',
    type: 'images',
    images: imageUrls,
    time: getCurrentTime()
  };

  messages.push(newMsg);
  saveStorage();
  renderMessages();
  playSound('send');

  // Walker reacts to images
  triggerWalkerReply('[IMAGES_SENT]');
}

function handleBookingClick(msg) {
  // Toggle selection
  msg.selected = !msg.selected;
  saveStorage();
  renderMessages();

  if (msg.selected) {
    playSound('send');
    showToast(`Selected: ${msg.title} (${msg.price})`);

    // Samuel confirms the booking
    showTypingIndicator();
    setTimeout(() => {
      hideTypingIndicator();
      const confirmMsg = {
        id: 'msg-' + Date.now(),
        sender: 'walker',
        type: 'text',
        text: `Awesome! I’ve confirmed your booking for the ${msg.title} (${msg.price}). See you and your pup soon! 🐕✨`,
        time: getCurrentTime()
      };
      messages.push(confirmMsg);
      saveStorage();
      renderMessages();
      playSound('receive');
    }, 1200);
  }
}

// Bot Reply Logic
function triggerWalkerReply(userPrompt) {
  showTypingIndicator();

  const delay = Math.floor(Math.random() * 800) + 1200; // 1.2s - 2s realistic delay

  setTimeout(() => {
    hideTypingIndicator();

    let replyText = '';
    const lower = userPrompt.toLowerCase();

    if (userPrompt === '[IMAGES_SENT]') {
      replyText = "Aww, what an adorable dog! Look at that happy smile! 🐶❤️";
    } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
      replyText = "Hello! Samuel Green here. Ready to give your dog the best walk of the day! How can I help? 🐾";
    } else if (lower.includes('pic') || lower.includes('photo') || lower.includes('dog') || lower.includes('cute')) {
      replyText = "She looks so energetic and friendly! What's her favorite game in the park?";
    } else if (lower.includes('price') || lower.includes('cost') || lower.includes('rate') || lower.includes('how much')) {
      replyText = "My rates are $29 for a 30-minute walk and $49 for a full 1-hour walk. Both include GPS tracking and water breaks!";
    } else if (lower.includes('time') || lower.includes('when') || lower.includes('available') || lower.includes('today') || lower.includes('tomorrow')) {
      replyText = "I’m available today between 10:00 AM and 5:00 PM. Just let me know what time suits you!";
    } else if (lower.includes('thank') || lower.includes('thanks') || lower.includes('great') || lower.includes('perfect')) {
      replyText = "You’re very welcome! It’s truly a pleasure walking such a sweet dog. ⭐⭐⭐⭐⭐";
    } else if (lower.includes('book') || lower.includes('walk') || lower.includes('hour') || lower.includes('30 min')) {
      replyText = "Great! You can tap either the 30 min or 1 hour option above to confirm your walk schedule.";
    } else {
      // Pick random friendly dog walker reply
      const randomIndex = Math.floor(Math.random() * WALKER_RESPONSES.length);
      replyText = WALKER_RESPONSES[randomIndex];
    }

    const replyMsg = {
      id: 'msg-' + Date.now(),
      sender: 'walker',
      type: 'text',
      text: replyText,
      time: getCurrentTime()
    };

    messages.push(replyMsg);
    saveStorage();
    renderMessages();
    playSound('receive');
  }, delay);
}

function showTypingIndicator() {
  isTyping = true;
  renderMessages();
}

function hideTypingIndicator() {
  isTyping = false;
  renderMessages();
}

// Reset conversation to initial demo challenge state
function resetToDefault() {
  if (confirm('Reset conversation to the original Frontend Mentor demo?')) {
    messages = JSON.parse(JSON.stringify(DEFAULT_MESSAGES));
    saveStorage();
    renderMessages();
    showToast('Conversation reset to default.');
    closeMenu();
  }
}

// Clear all chat
function clearChat() {
  if (confirm('Clear all chat messages?')) {
    messages = [
      {
        id: 'welcome-1',
        sender: 'walker',
        type: 'text',
        text: "Hi there! I'm Samuel Green, your neighborhood dog walker. How can I assist you today? 🐶",
        time: getCurrentTime()
      }
    ];
    saveStorage();
    renderMessages();
    showToast('Chat history cleared.');
    closeMenu();
  }
}

// Toast notification helper
function showToast(msg) {
  let toast = document.getElementById('chatToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'chatToast';
    toast.className = 'chat-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

// Modal for full-size photo preview
function openPhotoModal(src) {
  let modal = document.getElementById('photoModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'photoModal';
    modal.className = 'photo-modal';
    modal.innerHTML = `
      <div class="photo-modal-overlay"></div>
      <div class="photo-modal-content">
        <button class="photo-modal-close" aria-label="Close">&times;</button>
        <img id="photoModalImg" src="" alt="Enlarged dog photo">
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('.photo-modal-overlay').addEventListener('click', closePhotoModal);
    modal.querySelector('.photo-modal-close').addEventListener('click', closePhotoModal);
  }

  const imgEl = document.getElementById('photoModalImg');
  if (imgEl) imgEl.src = src;
  modal.classList.add('active');
}

function closePhotoModal() {
  const modal = document.getElementById('photoModal');
  if (modal) modal.classList.remove('active');
}

// Quick Photo Picker Modal
function openPhotoPickerModal() {
  let picker = document.getElementById('photoPickerModal');
  if (!picker) {
    picker = document.createElement('div');
    picker.id = 'photoPickerModal';
    picker.className = 'photo-modal';
    picker.innerHTML = `
      <div class="photo-modal-overlay"></div>
      <div class="photo-modal-content picker-content">
        <button class="photo-modal-close" aria-label="Close">&times;</button>
        <h3>Send Dog Photos 📸</h3>
        <p class="picker-subtitle">Select photos or upload one from your device:</p>
        <div class="picker-grid">
          <div class="picker-item" data-src="images/dog-image-1.jpg">
            <img src="images/dog-image-1.jpg" alt="Dog 1">
            <span>Photo 1</span>
          </div>
          <div class="picker-item" data-src="images/dog-image-2.jpg">
            <img src="images/dog-image-2.jpg" alt="Dog 2">
            <span>Photo 2</span>
          </div>
          <div class="picker-item" data-src="images/dog-image-3.jpg">
            <img src="images/dog-image-3.jpg" alt="Dog 3">
            <span>Photo 3</span>
          </div>
        </div>
        <div class="picker-actions">
          <button id="sendAllPhotosBtn" class="picker-btn primary-btn">Send All 3 Photos</button>
          <label class="picker-btn secondary-btn upload-label">
            <i class="fas fa-upload"></i> Upload Custom Photo
            <input type="file" id="customPhotoUpload" accept="image/*" style="display:none;">
          </label>
        </div>
      </div>
    `;
    document.body.appendChild(picker);

    picker.querySelector('.photo-modal-overlay').addEventListener('click', closePhotoPicker);
    picker.querySelector('.photo-modal-close').addEventListener('click', closePhotoPicker);

    // Individual item click
    picker.querySelectorAll('.picker-item').forEach(item => {
      item.addEventListener('click', () => {
        const src = item.getAttribute('data-src');
        handleSendImages([src]);
        closePhotoPicker();
      });
    });

    // Send all 3
    picker.querySelector('#sendAllPhotosBtn').addEventListener('click', () => {
      handleSendImages([
        'images/dog-image-1.jpg',
        'images/dog-image-2.jpg',
        'images/dog-image-3.jpg'
      ]);
      closePhotoPicker();
    });

    // Custom upload
    picker.querySelector('#customPhotoUpload').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          handleSendImages([event.target.result]);
          closePhotoPicker();
        };
        reader.readAsDataURL(file);
      }
    });
  }

  picker.classList.add('active');
  closeMenu();
}

function closePhotoPicker() {
  const picker = document.getElementById('photoPickerModal');
  if (picker) picker.classList.remove('active');
}

// Menu Dropdown Handlers
function toggleMenu(e) {
  if (e) e.stopPropagation();
  const dropdown = document.getElementById('kebabDropdown');
  if (dropdown) {
    dropdown.classList.toggle('active');
  }
}

function closeMenu() {
  const dropdown = document.getElementById('kebabDropdown');
  if (dropdown) {
    dropdown.classList.remove('active');
  }
}

// Rate Modal
function openRateModal() {
  let rateModal = document.getElementById('rateModal');
  if (!rateModal) {
    rateModal = document.createElement('div');
    rateModal.id = 'rateModal';
    rateModal.className = 'photo-modal';
    rateModal.innerHTML = `
      <div class="photo-modal-overlay"></div>
      <div class="photo-modal-content rate-content">
        <button class="photo-modal-close" aria-label="Close">&times;</button>
        <img src="images/avatar.jpg" alt="Samuel" class="rate-avatar">
        <h3>Rate Samuel Green</h3>
        <p>How was your dog walking experience?</p>
        <div class="star-rating">
          <i class="fas fa-star" data-rating="1"></i>
          <i class="fas fa-star" data-rating="2"></i>
          <i class="fas fa-star" data-rating="3"></i>
          <i class="fas fa-star" data-rating="4"></i>
          <i class="fas fa-star" data-rating="5"></i>
        </div>
        <button id="submitRatingBtn" class="picker-btn primary-btn" style="margin-top:14px;">Submit 5-Star Review ⭐</button>
      </div>
    `;
    document.body.appendChild(rateModal);

    rateModal.querySelector('.photo-modal-overlay').addEventListener('click', closeRateModal);
    rateModal.querySelector('.photo-modal-close').addEventListener('click', closeRateModal);

    const stars = rateModal.querySelectorAll('.star-rating i');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        const rating = parseInt(star.getAttribute('data-rating'));
        stars.forEach((s, idx) => {
          s.style.color = idx < rating ? '#ffb703' : '#ccc';
        });
      });
    });

    rateModal.querySelector('#submitRatingBtn').addEventListener('click', () => {
      closeRateModal();
      showToast('Thank you for rating Samuel! ⭐⭐⭐⭐⭐');
      // Add rating thank you in chat
      setTimeout(() => {
        const ratingMsg = {
          id: 'msg-' + Date.now(),
          sender: 'walker',
          type: 'text',
          text: "Thank you so much for the 5-star review! It means the world to me. Looking forward to our next walk! 🐾❤️",
          time: getCurrentTime()
        };
        messages.push(ratingMsg);
        saveStorage();
        renderMessages();
        playSound('receive');
      }, 600);
    });
  }

  rateModal.classList.add('active');
  closeMenu();
}

function closeRateModal() {
  const modal = document.getElementById('rateModal');
  if (modal) modal.classList.remove('active');
}

// Utility: Escape HTML
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// DOM Setup on Load
document.addEventListener('DOMContentLoaded', () => {
  loadStorage();
  loadSoundPref();
  renderMessages();

  // Form Submit
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');

  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      if (val.trim()) {
        handleSendMessage(val);
        input.value = '';
        input.focus();
      }
    });

    // Enter key submit
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit'));
      }
    });
  }

  // Quick Chips
  document.querySelectorAll('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-action');
      const text = btn.getAttribute('data-text');

      if (action === 'photo') {
        openPhotoPickerModal();
      } else if (action === 'book30') {
        const option = messages.find(m => m.optionId === 'walk-30');
        if (option) {
          handleBookingClick(option);
        } else {
          handleSendMessage("I'd like to book the 30 minute walk ($29) please!");
        }
      } else if (action === 'book60') {
        const option = messages.find(m => m.optionId === 'walk-60');
        if (option) {
          handleBookingClick(option);
        } else {
          handleSendMessage("I'd like to book the 1 hour walk ($49) please!");
        }
      } else if (text) {
        handleSendMessage(text);
      }
    });
  });

  // Attach button (paperclip / photo)
  const attachBtn = document.getElementById('attachBtn');
  if (attachBtn) {
    attachBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openPhotoPickerModal();
    });
  }

  // Kebab Menu Toggle
  const kebabBtn = document.getElementById('kebabMenuBtn');
  if (kebabBtn) {
    kebabBtn.addEventListener('click', toggleMenu);
  }

  // Back Button - simulates return or refresh
  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Samuel Green is online & ready to walk! 🐾');
    });
  }

  // Menu Options
  const resetBtn = document.getElementById('resetChatBtn');
  if (resetBtn) resetBtn.addEventListener('click', resetToDefault);

  const clearBtn = document.getElementById('clearChatBtn');
  if (clearBtn) clearBtn.addEventListener('click', clearChat);

  const soundBtn = document.getElementById('soundToggleBtn');
  if (soundBtn) soundBtn.addEventListener('click', toggleSound);

  const photosMenuBtn = document.getElementById('photosMenuBtn');
  if (photosMenuBtn) photosMenuBtn.addEventListener('click', openPhotoPickerModal);

  const rateMenuBtn = document.getElementById('rateMenuBtn');
  if (rateMenuBtn) rateMenuBtn.addEventListener('click', openRateModal);

  // Close menus on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#kebabMenuBtn') && !e.target.closest('#kebabDropdown')) {
      closeMenu();
    }
  });
});
