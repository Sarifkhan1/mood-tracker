// ===================================
// MOOD TRACKER - Main JavaScript
// ===================================

// IndexedDB Configuration
const DB_NAME = 'MoodTrackerDB';
const DB_VERSION = 1;
const STORES = {
    MOODS: 'moods',
    NOTES: 'notes',
    HABITS: 'habits',
    USER_SETTINGS: 'userSettings'
};

let db = null;
let moodChart = null;
let habitChart = null;
let currentChartPeriod = 'daily';

const WEATHER_API_KEY = '6086f68f524cbc297c176b5382ee7ab1';
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/forecast';

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async () => {
    await initIndexedDB();
    await initDashboard();
    setupEventListeners();
});

/**
 * Initialize IndexedDB
 */
async function initIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('IndexedDB error:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            console.log('IndexedDB opened successfully');
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Create moods store
            if (!db.objectStoreNames.contains(STORES.MOODS)) {
                const moodsStore = db.createObjectStore(STORES.MOODS, { keyPath: 'id', autoIncrement: true });
                moodsStore.createIndex('date', 'date', { unique: false });
                moodsStore.createIndex('timestamp', 'timestamp', { unique: false });
            }

            // Create notes store
            if (!db.objectStoreNames.contains(STORES.NOTES)) {
                const notesStore = db.createObjectStore(STORES.NOTES, { keyPath: 'id', autoIncrement: true });
                notesStore.createIndex('date', 'date', { unique: false });
                notesStore.createIndex('timestamp', 'timestamp', { unique: false });
            }

            // Create habits store
            if (!db.objectStoreNames.contains(STORES.HABITS)) {
                const habitsStore = db.createObjectStore(STORES.HABITS, { keyPath: 'id', autoIncrement: true });
                habitsStore.createIndex('type', 'type', { unique: false });
            }

            // Create user settings store
            if (!db.objectStoreNames.contains(STORES.USER_SETTINGS)) {
                db.createObjectStore(STORES.USER_SETTINGS, { keyPath: 'key' });
            }
        };
    });
}

/**
 * Initialize dashboard
 */
async function initDashboard() {
    updateGreeting();
    await loadUsername();
    updateGreeting(); // Update again after loading username
    updateGreetingTime(); // Initialize time display
    await loadWeather();
    await loadAnalytics();
    await loadMoodHistory();
    await loadNotes();
    await loadHabits();
    await initializeCharts();
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Username
    document.getElementById('edit-username-btn')?.addEventListener('click', showUsernameInput);
    document.getElementById('save-username-btn')?.addEventListener('click', saveUsername);
    document.getElementById('cancel-username-btn')?.addEventListener('click', hideUsernameInput);

    // Mood modal
    document.getElementById('add-mood-btn')?.addEventListener('click', () => openModal('mood-modal'));
    document.querySelectorAll('.mood-emoji').forEach(btn => {
        btn.addEventListener('click', (e) => selectMood(e.target));
    });
    document.getElementById('save-mood-btn')?.addEventListener('click', saveMood);

    // Note modal
    document.getElementById('add-note-btn')?.addEventListener('click', () => openModal('note-modal'));
    document.getElementById('save-note-btn')?.addEventListener('click', saveNote);

    // Habit modal
    document.getElementById('add-habit-btn')?.addEventListener('click', () => openModal('habit-modal'));
    document.getElementById('save-habit-btn')?.addEventListener('click', saveHabit);

    // Quick action buttons in greeting card
    document.getElementById('quick-add-mood-btn')?.addEventListener('click', () => openModal('mood-modal'));
    document.getElementById('quick-add-note-btn')?.addEventListener('click', () => openModal('note-modal'));
    document.getElementById('quick-add-habit-btn')?.addEventListener('click', () => openModal('habit-modal'));

    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => closeModal(e.target.closest('.modal')));
    });

    // Chart tabs
    document.querySelectorAll('.chart-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentChartPeriod = e.target.dataset.period;
            updateCharts();
        });
    });

    // Close modal on backdrop click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal(modal);
        });
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => closeModal(modal));
        }
    });
}

/**
 * Update greeting based on time of day
 */
function updateGreeting() {
    const now = new Date();
    const hour = now.getHours();
    let greeting = 'Good Morning';
    let icon = '🌅';
    let emoji = '☀️';
    let message = 'Start your day with positivity!';
    
    if (hour >= 12 && hour < 17) {
        greeting = 'Good Afternoon';
        icon = '☀️';
        emoji = '😊';
        message = 'Hope you\'re having a great day!';
    } else if (hour >= 17 && hour < 21) {
        greeting = 'Good Evening';
        icon = '🌆';
        emoji = '🌙';
        message = 'Evening vibes are here!';
    } else if (hour >= 21 || hour < 5) {
        greeting = 'Good Night';
        icon = '🌙';
        emoji = '⭐';
        message = 'Time to rest and recharge!';
    }

    // Update greeting label
    const greetingLabel = document.getElementById('greeting-label');
    if (greetingLabel) {
        greetingLabel.textContent = greeting;
    }

    // Update greeting icon
    const greetingIcon = document.getElementById('greeting-icon');
    if (greetingIcon) {
        greetingIcon.textContent = icon;
    }

    // Update greeting emoji
    const greetingEmoji = document.getElementById('greeting-emoji');
    if (greetingEmoji) {
        greetingEmoji.textContent = emoji;
    }

    // Update greeting message (contextual message shown below name)
    // The greeting-msg will show "Welcome back," before the name in HTML
    // This message is just for reference, actual display uses HTML structure

    // Update time display
    updateGreetingTime();

    // Update username if it exists
    const usernameEl = document.getElementById('username-display');
    if (!usernameEl || !usernameEl.textContent || usernameEl.textContent === 'Guest') {
        const username = document.getElementById('username-display')?.textContent || 'Md. Sarif Khan';
        if (usernameEl) {
            usernameEl.textContent = username;
        }
    }
}

/**
 * Update greeting time
 */
function updateGreetingTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    const dateStr = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    const timeEl = document.getElementById('greeting-time');
    if (timeEl) {
        timeEl.innerHTML = `<span class="time-display">${timeStr}</span> • <span class="date-display">${dateStr}</span>`;
    }
}

// Update time every minute
setInterval(updateGreetingTime, 60000);

/**
 * Load and display username
 */
async function loadUsername() {
    const username = await getSetting('username');
    const displayEl = document.getElementById('username-display');
    if (displayEl) {
        displayEl.textContent = username || 'Md. Sarif Khan';
    } else {
        // If element doesn't exist yet, update greeting
        updateGreeting();
    }
}

/**
 * Show username input
 */
function showUsernameInput() {
    document.getElementById('greeting-card').style.display = 'none';
    document.getElementById('username-input-container').style.display = 'flex';
    const input = document.getElementById('username-input');
    if (input) {
        input.value = document.getElementById('username-display')?.textContent || 'Md. Sarif Khan';
        input.focus();
    }
}

/**
 * Hide username input
 */
function hideUsernameInput() {
    document.getElementById('greeting-card').style.display = 'block';
    document.getElementById('username-input-container').style.display = 'none';
}

/**
 * Save username
 */
async function saveUsername() {
    const input = document.getElementById('username-input');
    const username = input?.value.trim() || 'Md. Sarif Khan';
    await saveSetting('username', username);
    const displayEl = document.getElementById('username-display');
    if (displayEl) {
        displayEl.textContent = username;
    }
    updateGreeting(); // Refresh greeting with new username
    hideUsernameInput();
}

/**
 * Load weather data
 */
async function loadWeather() {
    // Check if API key is configured
    if (!WEATHER_API_KEY || WEATHER_API_KEY === 'YOUR_API_KEY_HERE') {
        displayWeatherError('Please configure your OpenWeatherMap API key in mood-tracker.js');
        return;
    }

    try {
        let lat, lon;
        
        // Try to get location using LocationService (from browser.js) if available
        if (typeof LocationService !== 'undefined') {
            const location = await LocationService.getCurrentLocation();
            if (location && location.lat && location.lon) {
                lat = location.lat;
                lon = location.lon;
            }
        }
        
        // Fallback to navigator.geolocation if LocationService didn't work
        if (!lat || !lon) {
            try {
                const position = await getCurrentPosition();
                lat = position.coords.latitude;
                lon = position.coords.longitude;
            } catch (geoError) {
                console.warn('Geolocation failed, using default location:', geoError);
                // Fallback to a default location (New York City) if geolocation fails
                lat = 40.7128;
                lon = -74.0060;
            }
        }

        // Fetch weather data
        const url = `${WEATHER_API_URL}?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Weather API error: ${response.status}`);
        }
        
        const data = await response.json();

        if (data.cod === '200' || data.list) {
            // Get forecast for next 3 days (Today, Tomorrow, Day after tomorrow)
            // OpenWeatherMap forecast API returns data for every 3 hours
            // We need to get one entry per day at noon (12:00) for best representation
            const forecastFor3Days = getForecastForNext3Days(data.list);
            displayWeather(forecastFor3Days);
        } else {
            displayWeatherError('Unable to fetch weather data. Please check your API key.');
        }
    } catch (error) {
        console.error('Weather loading error:', error);
        
        // Try to use IP-based location as last resort
        try {
            await loadWeatherByCity('New York'); // Default city
        } catch (fallbackError) {
            console.error('Fallback weather loading also failed:', fallbackError);
            displayWeatherError('Unable to load weather. You can enable location permissions or weather will use default location.');
        }
    }
}

/**
 * Load weather by city name (fallback method)
 */
async function loadWeatherByCity(cityName = 'New York') {
    if (!WEATHER_API_KEY || WEATHER_API_KEY === 'YOUR_API_KEY_HERE') {
        return;
    }

    try {
        // Use current weather API to get coordinates by city name, then use forecast
        const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(cityName)}&limit=1&appid=${WEATHER_API_KEY}`;
        const geoResponse = await fetch(geoUrl);
        
        if (!geoResponse.ok) {
            throw new Error('Geo API error');
        }
        
        const geoData = await geoResponse.json();
        
        if (geoData && geoData.length > 0) {
            const { lat, lon } = geoData[0];
            const url = `${WEATHER_API_URL}?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.cod === '200' || data.list) {
                const forecastFor3Days = getForecastForNext3Days(data.list);
                displayWeather(forecastFor3Days, cityName);
            }
        }
    } catch (error) {
        console.error('City-based weather loading error:', error);
        throw error;
    }
}

/**
 * Get forecast for next 3 days (one entry per day)
 */
function getForecastForNext3Days(forecastList) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const result = [];
    const seenDays = new Set();
    
    // Try to get forecast closest to noon (12:00) for each day
    for (let i = 0; i < 3; i++) {
        const targetDate = new Date(today);
        targetDate.setDate(targetDate.getDate() + i);
        targetDate.setHours(12, 0, 0, 0);
        
        const dayKey = targetDate.toDateString();
        if (seenDays.has(dayKey)) continue;
        
        // Find the closest forecast to noon for this day
        let closestForecast = null;
        let closestDiff = Infinity;
        
        forecastList.forEach(item => {
            const itemDate = new Date(item.dt * 1000);
            const itemDayKey = itemDate.toDateString();
            
            if (itemDayKey === dayKey) {
                const diff = Math.abs(itemDate - targetDate);
                if (diff < closestDiff) {
                    closestDiff = diff;
                    closestForecast = item;
                }
            }
        });
        
        // If no forecast found for noon, get the first one for that day
        if (!closestForecast) {
            closestForecast = forecastList.find(item => {
                const itemDate = new Date(item.dt * 1000);
                return itemDate.toDateString() === dayKey;
            });
        }
        
        if (closestForecast) {
            result.push(closestForecast);
            seenDays.add(dayKey);
        }
    }
    
    // If we don't have 3 entries, fill with available forecasts
    if (result.length < 3) {
        forecastList.forEach(item => {
            if (result.length >= 3) return;
            const itemDate = new Date(item.dt * 1000);
            const dayKey = itemDate.toDateString();
            if (!seenDays.has(dayKey)) {
                result.push(item);
                seenDays.add(dayKey);
            }
        });
    }
    
    return result.slice(0, 3);
}

/**
 * Display weather cards
 */
function displayWeather(forecastData, locationName = null) {
    const container = document.getElementById('weather-cards');
    if (!container) return;

    container.innerHTML = '';

    if (!forecastData || forecastData.length === 0) {
        displayWeatherError('No weather data available');
        return;
    }

    // Show location info if provided
    if (locationName && forecastData.length > 0) {
        const locationBadge = document.createElement('div');
        locationBadge.className = 'weather-location-badge';
        locationBadge.textContent = `📍 ${locationName}`;
        locationBadge.style.cssText = 'text-align: center; margin-bottom: 1rem; color: var(--text-secondary); font-size: 0.9rem;';
        container.appendChild(locationBadge);
    }

    forecastData.forEach((item, index) => {
        const date = new Date(item.dt * 1000);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const itemDate = new Date(date);
        itemDate.setHours(0, 0, 0, 0);
        
        // Calculate days difference
        const daysDiff = Math.round((itemDate - today) / (1000 * 60 * 60 * 24));
        
        let dayName;
        if (daysDiff === 0) {
            dayName = 'Today';
        } else if (daysDiff === 1) {
            dayName = 'Tomorrow';
        } else if (daysDiff === 2) {
            dayName = 'Day After Tomorrow';
        } else {
            dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        }
        
        const card = document.createElement('div');
        card.className = 'weather-card';
        card.innerHTML = `
            <div class="weather-day">${dayName}</div>
            <div class="weather-icon">${getWeatherIcon(item.weather[0].main)}</div>
            <div class="weather-temp">${Math.round(item.main.temp)}°C</div>
            <div class="weather-desc">${item.weather[0].description}</div>
        `;
        container.appendChild(card);
    });
}

/**
 * Display weather error
 */
function displayWeatherError(message = 'Weather unavailable. Please check API key.') {
    const container = document.getElementById('weather-cards');
    if (container) {
        container.innerHTML = `
            <div class="weather-card error">
                <div class="weather-error">${message}</div>
                <button class="btn btn-primary btn-small" onclick="loadWeather()" style="margin-top: 1rem; width: 100%;">
                    🔄 Retry
                </button>
            </div>
        `;
    }
}

/**
 * Get weather icon emoji
 */
function getWeatherIcon(main) {
    const icons = {
        'Clear': '☀️',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Fog': '🌫️'
    };
    return icons[main] || '🌤️';
}

/**
 * Get current position (geolocation) with better error handling
 */
function getCurrentPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation not supported by this browser'));
            return;
        }
        
        const options = {
            enableHighAccuracy: false, // Use less accurate but faster location
            timeout: 8000, // 8 second timeout
            maximumAge: 300000 // Accept cached location up to 5 minutes old
        };
        
        navigator.geolocation.getCurrentPosition(
            resolve,
            (error) => {
                // Provide more specific error messages
                let errorMsg = 'Location access denied';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMsg = 'Location permission denied. Please enable location access in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMsg = 'Location information unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMsg = 'Location request timed out.';
                        break;
                    default:
                        errorMsg = 'An unknown error occurred while getting location.';
                        break;
                }
                reject(new Error(errorMsg));
            },
            options
        );
    });
}

/**
 * Load analytics
 */
async function loadAnalytics() {
    // Days on platform
    const firstMood = await getFirstEntry(STORES.MOODS);
    const daysOnPlatform = firstMood 
        ? Math.ceil((Date.now() - firstMood.timestamp) / (1000 * 60 * 60 * 24))
        : 1;
    document.getElementById('days-on-platform').textContent = daysOnPlatform;

    // Current mood
    const latestMood = await getLatestEntry(STORES.MOODS);
    document.getElementById('current-mood').textContent = latestMood 
        ? `${latestMood.emoji} ${latestMood.mood}`
        : '-';

    // Total journal entries (from mood entries)
    const allMoods = await getAllEntries(STORES.MOODS);
    document.getElementById('total-journal').textContent = allMoods.length;

    // Total habits by type
    const allHabits = await getAllEntries(STORES.HABITS);
    const goodHabits = allHabits.filter(h => h.type === 'good').length;
    const badHabits = allHabits.filter(h => h.type === 'bad').length;
    
    document.getElementById('total-good-habits').textContent = goodHabits;
    document.getElementById('total-bad-habits').textContent = badHabits;
}

/**
 * Load mood history
 */
async function loadMoodHistory() {
    const moods = await getAllEntries(STORES.MOODS);
    const container = document.getElementById('mood-history');
    
    if (!container) return;

    if (moods.length === 0) {
        container.innerHTML = '<p class="empty-state">No mood entries yet. Click "Add Mood" to get started!</p>';
        return;
    }

    container.innerHTML = moods
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 10)
        .map(mood => createMoodEntryHTML(mood))
        .join('');

    // Add delete listeners
    container.querySelectorAll('.delete-mood-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = parseInt(e.target.closest('.mood-entry').dataset.id);
            await deleteEntry(STORES.MOODS, id);
            await loadMoodHistory();
            await loadAnalytics();
            await updateCharts();
        });
    });
}

/**
 * Create mood entry HTML
 */
function createMoodEntryHTML(mood) {
    const date = new Date(mood.timestamp);
    return `
        <div class="mood-entry" data-id="${mood.id}">
            <div class="mood-entry-header">
                <div class="mood-entry-mood">
                    <span class="mood-emoji-large">${mood.emoji}</span>
                    <span class="mood-mood-name">${mood.mood}</span>
                </div>
                <button class="delete-mood-btn" aria-label="Delete mood">🗑️</button>
            </div>
            ${mood.text ? `<p class="mood-entry-text">${escapeHtml(mood.text)}</p>` : ''}
            <div class="mood-entry-date">${formatDateTime(date)}</div>
        </div>
    `;
}

/**
 * Load notes
 */
async function loadNotes() {
    const notes = await getAllEntries(STORES.NOTES);
    const container = document.getElementById('notes-list');
    
    if (!container) return;

    if (notes.length === 0) {
        container.innerHTML = '<p class="empty-state">No notes yet. Click "Add Note" to add one!</p>';
        return;
    }

    container.innerHTML = notes
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 10)
        .map(note => createNoteHTML(note))
        .join('');

    // Add delete listeners
    container.querySelectorAll('.delete-note-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = parseInt(e.target.closest('.note-item').dataset.id);
            await deleteEntry(STORES.NOTES, id);
            await loadNotes();
        });
    });
}

/**
 * Create note HTML
 */
function createNoteHTML(note) {
    const date = new Date(note.timestamp);
    return `
        <div class="note-item" data-id="${note.id}">
            <div class="note-header">
                <h4 class="note-title">${escapeHtml(note.title)}</h4>
                <button class="delete-note-btn" aria-label="Delete note">🗑️</button>
            </div>
            <p class="note-content">${escapeHtml(note.content)}</p>
            <div class="note-date">${formatDateTime(date)}</div>
        </div>
    `;
}

/**
 * Load habits
 */
async function loadHabits() {
    const habits = await getAllEntries(STORES.HABITS);
    const container = document.getElementById('habits-list');
    
    if (!container) return;

    if (habits.length === 0) {
        container.innerHTML = '<p class="empty-state">No habits yet. Click "Add Habit" to create one!</p>';
        return;
    }

    container.innerHTML = habits.map(habit => createHabitHTML(habit)).join('');

    // Add checkbox and delete listeners
    container.querySelectorAll('.habit-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', async (e) => {
            const id = parseInt(e.target.closest('.habit-item').dataset.id);
            const habit = await getEntry(STORES.HABITS, id);
            const today = new Date().toDateString();
            
            if (!habit.completedDates) habit.completedDates = [];
            
            if (e.target.checked) {
                if (!habit.completedDates.includes(today)) {
                    habit.completedDates.push(today);
                }
            } else {
                habit.completedDates = habit.completedDates.filter(d => d !== today);
            }
            
            await updateEntry(STORES.HABITS, habit);
            await updateCharts();
        });
    });

    container.querySelectorAll('.delete-habit-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = parseInt(e.target.closest('.habit-item').dataset.id);
            await deleteEntry(STORES.HABITS, id);
            await loadHabits();
            await loadAnalytics(); // Update analytics when habit is deleted
            await updateCharts();
        });
    });
}

/**
 * Create habit HTML
 */
function createHabitHTML(habit) {
    const today = new Date().toDateString();
    const isCompleted = habit.completedDates && habit.completedDates.includes(today);
    const typeClass = habit.type === 'bad' ? 'habit-bad' : 'habit-good';
    
    return `
        <div class="habit-item ${typeClass}" data-id="${habit.id}">
            <div class="habit-content">
                <input type="checkbox" class="habit-checkbox" ${isCompleted ? 'checked' : ''} 
                       aria-label="Complete habit">
                <span class="habit-name">${escapeHtml(habit.name)}</span>
                <span class="habit-type-badge">${habit.type === 'bad' ? '❌ Bad' : '✅ Good'}</span>
            </div>
            <button class="delete-habit-btn" aria-label="Delete habit">🗑️</button>
        </div>
    `;
}

/**
 * Select mood emoji
 */
function selectMood(button) {
    document.querySelectorAll('.mood-emoji').forEach(btn => btn.classList.remove('selected'));
    button.classList.add('selected');
    
    const mood = button.dataset.mood;
    const emoji = button.dataset.emoji;
    const moodText = button.dataset.mood.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
    
    document.getElementById('selected-mood-display').style.display = 'flex';
    document.getElementById('selected-emoji').textContent = emoji;
    document.getElementById('selected-mood-text').textContent = moodText;
    document.getElementById('save-mood-btn').disabled = false;
}

/**
 * Save mood entry
 */
async function saveMood() {
    const selectedEmoji = document.querySelector('.mood-emoji.selected');
    if (!selectedEmoji) return;

    const mood = selectedEmoji.dataset.mood;
    const emoji = selectedEmoji.dataset.emoji;
    const text = document.getElementById('mood-journal-text').value.trim();

    const moodEntry = {
        mood,
        emoji,
        text,
        timestamp: Date.now(),
        date: new Date().toDateString()
    };

    await addEntry(STORES.MOODS, moodEntry);
    closeModal(document.getElementById('mood-modal'));
    
    // Reset form
    document.querySelectorAll('.mood-emoji').forEach(btn => btn.classList.remove('selected'));
    document.getElementById('mood-journal-text').value = '';
    document.getElementById('selected-mood-display').style.display = 'none';
    document.getElementById('save-mood-btn').disabled = true;

    await loadMoodHistory();
    await loadAnalytics();
    await updateCharts();
}

/**
 * Save note
 */
async function saveNote() {
    const title = document.getElementById('note-title-input').value.trim();
    const content = document.getElementById('note-content-input').value.trim();

    if (!title || !content) {
        alert('Please fill in both title and content');
        return;
    }

    const note = {
        title,
        content,
        timestamp: Date.now(),
        date: new Date().toDateString()
    };

    await addEntry(STORES.NOTES, note);
    closeModal(document.getElementById('note-modal'));
    
    // Reset form
    document.getElementById('note-title-input').value = '';
    document.getElementById('note-content-input').value = '';

    await loadNotes();
}

/**
 * Save habit
 */
async function saveHabit() {
    const name = document.getElementById('habit-name-input').value.trim();
    const type = document.querySelector('input[name="habit-type"]:checked').value;

    if (!name) {
        alert('Please enter a habit name');
        return;
    }

    const habit = {
        name,
        type,
        completedDates: [],
        timestamp: Date.now()
    };

    await addEntry(STORES.HABITS, habit);
    closeModal(document.getElementById('habit-modal'));
    
    // Reset form
    document.getElementById('habit-name-input').value = '';
    document.querySelector('input[name="habit-type"][value="good"]').checked = true;

    await loadHabits();
    await loadAnalytics(); // Update analytics when new habit is added
    await updateCharts();
}

/**
 * Initialize charts
 */
async function initializeCharts() {
    const moodCtx = document.getElementById('mood-chart')?.getContext('2d');
    const habitCtx = document.getElementById('habit-chart')?.getContext('2d');

    if (moodCtx) {
        moodChart = new Chart(moodCtx, {
            type: 'line',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: true },
                    tooltip: { enabled: true }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    }

    if (habitCtx) {
        habitChart = new Chart(habitCtx, {
            type: 'bar',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: true },
                    tooltip: { enabled: true }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    }

    await updateCharts();
}

/**
 * Update charts based on current period
 */
async function updateCharts() {
    await updateMoodChart();
    await updateHabitChart();
}

/**
 * Update mood chart
 */
async function updateMoodChart() {
    if (!moodChart) return;

    const moods = await getAllEntries(STORES.MOODS);
    const moodValues = { 'very-happy': 5, 'happy': 4, 'neutral': 3, 'sad': 2, 'very-sad': 1 };
    
    let data = [];
    let labels = [];

    if (currentChartPeriod === 'daily') {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - 6 + i);
            return date.toDateString();
        });
        labels = last7Days.map(d => new Date(d).toLocaleDateString('en-US', { weekday: 'short' }));
        data = last7Days.map(date => {
            const mood = moods.find(m => m.date === date);
            return mood ? moodValues[mood.mood] : null;
        });
    } else if (currentChartPeriod === 'weekly') {
        // Last 4 weeks
        for (let i = 3; i >= 0; i--) {
            const weekStart = new Date();
            weekStart.setDate(weekStart.getDate() - (i * 7 + weekStart.getDay()));
            weekStart.setHours(0, 0, 0, 0);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            
            labels.push(`Week ${4 - i}`);
            const weekMoods = moods.filter(m => {
                const moodDate = new Date(m.date);
                return moodDate >= weekStart && moodDate <= weekEnd;
            });
            const avg = weekMoods.length > 0
                ? weekMoods.reduce((sum, m) => sum + moodValues[m.mood], 0) / weekMoods.length
                : null;
            data.push(avg);
        }
    } else { // monthly
        const last6Months = Array.from({ length: 6 }, (_, i) => {
            const date = new Date();
            date.setMonth(date.getMonth() - 5 + i);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        labels = last6Months;
        data = last6Months.map(month => {
            const monthMoods = moods.filter(m => {
                const moodDate = new Date(m.date);
                return moodDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) === month;
            });
            const avg = monthMoods.length > 0
                ? monthMoods.reduce((sum, m) => sum + moodValues[m.mood], 0) / monthMoods.length
                : null;
            return avg;
        });
    }

    moodChart.data.labels = labels;
    moodChart.data.datasets = [{
        label: 'Mood Score',
        data: data,
        borderColor: 'rgb(0, 198, 255)',
        backgroundColor: 'rgba(0, 198, 255, 0.1)',
        tension: 0.4,
        fill: true
    }];
    moodChart.update();
}

/**
 * Update habit chart
 */
async function updateHabitChart() {
    if (!habitChart) return;

    const habits = await getAllEntries(STORES.HABITS);
    
    if (habits.length === 0) {
        habitChart.data.labels = [];
        habitChart.data.datasets = [];
        habitChart.update();
        return;
    }

    const labels = habits.map(h => h.name);
    const completionData = habits.map(habit => {
        const completedCount = habit.completedDates ? habit.completedDates.length : 0;
        return completedCount;
    });

    habitChart.data.labels = labels;
    habitChart.data.datasets = [{
        label: 'Times Completed',
        data: completionData,
        backgroundColor: 'rgba(0, 198, 255, 0.6)',
        borderColor: 'rgb(0, 198, 255)',
        borderWidth: 1
    }];
    habitChart.update();
}

// ===================================
// IndexedDB Helper Functions
// ===================================

async function addEntry(storeName, entry) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.add(entry);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function getAllEntries(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function getEntry(storeName, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function updateEntry(storeName, entry) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.put(entry);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function deleteEntry(storeName, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function getFirstEntry(storeName) {
    const entries = await getAllEntries(storeName);
    return entries.sort((a, b) => a.timestamp - b.timestamp)[0];
}

async function getLatestEntry(storeName) {
    const entries = await getAllEntries(storeName);
    return entries.sort((a, b) => b.timestamp - a.timestamp)[0];
}

async function saveSetting(key, value) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.USER_SETTINGS], 'readwrite');
        const store = transaction.objectStore(STORES.USER_SETTINGS);
        const request = store.put({ key, value });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function getSetting(key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.USER_SETTINGS], 'readonly');
        const store = transaction.objectStore(STORES.USER_SETTINGS);
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result?.value);
        request.onerror = () => reject(request.error);
    });
}

// ===================================
// Utility Functions
// ===================================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal(modal) {
    if (modal) {
        modal.classList.remove('active');
    }
}

function formatDateTime(date) {
    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Expose loadWeather globally for retry button
window.loadWeather = loadWeather;
