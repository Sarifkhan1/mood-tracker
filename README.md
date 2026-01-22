# 📚 Learning Journal PWA

A modern, feature-rich Progressive Web Application (PWA) built with Flask and vanilla JavaScript. This personal learning journal and mood tracker helps you document your learning journey, track your mood and habits, and showcase your projects.

![Learning Journal](https://img.shields.io/badge/PWA-Enabled-blue)
![Python](https://img.shields.io/badge/Python-3.8+-green)
![Flask](https://img.shields.io/badge/Flask-3.0.0-red)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## ✨ Features

### 📝 Learning Journal

- **Weekly Journal Entries**: Document your learning progress with rich text entries
- **Filter & Search**: Search entries by keyword and filter by date range
- **Export**: Export your journal entries to JSON format
- **Location Tracking**: Automatic geolocation tagging for entries
- **Study Playlist**: Integrated music section for focused learning

### 😊 Mood Tracker Dashboard

- **Mood Logging**: Track your daily mood with emoji-based selection
- **Daily Notes**: Quick note-taking for daily reflections
- **Habit Tracking**: Create and track good and bad habits
- **Weather Integration**: Real-time weather data from OpenWeatherMap API
- **Analytics Dashboard**: Visual statistics including:
  - Days on platform
  - Current mood status
  - Total journal entries
  - Good/Bad habits count
- **Interactive Charts**: Mood progress and habit completion charts powered by Chart.js

### 💼 Projects Showcase

- **Portfolio Display**: Showcase your completed projects
- **Technology Tags**: Display tech stack used for each project
- **Live Demo & GitHub Links**: Easy access to project demos and source code

### 👤 About Page

- Personal information and biography
- Skills and expertise display
- Social media links (GitHub, LinkedIn)

### 🚀 PWA Features

- **Offline Support**: Works offline with Service Worker caching
- **Installable**: Can be installed on desktop and mobile devices
- **Responsive Design**: Fully responsive across all device sizes
- **Dark/Light Theme**: Toggle between dark and light themes
- **Push Notifications Ready**: Service worker setup for future notifications

---

## 🛠️ Technology Stack

### Backend

| Technology           | Purpose                       |
| -------------------- | ----------------------------- |
| **Python 3.8+**      | Core programming language     |
| **Flask 3.0.0**      | Web framework                 |
| **Flask-CORS 4.0.0** | Cross-Origin Resource Sharing |
| **Jinja2**           | Template engine               |

### Frontend

| Technology             | Purpose                       |
| ---------------------- | ----------------------------- |
| **HTML5**              | Structure and semantics       |
| **CSS3**               | Styling with CSS variables    |
| **Vanilla JavaScript** | Core interactivity            |
| **Chart.js**           | Interactive charts and graphs |
| **Leaflet.js**         | Map integration               |

### Storage

| Technology       | Purpose                              |
| ---------------- | ------------------------------------ |
| **IndexedDB**    | Client-side database for mood/habits |
| **JSON Files**   | Server-side journal storage          |
| **LocalStorage** | Theme preferences and settings       |

### APIs

| API                 | Purpose                |
| ------------------- | ---------------------- |
| **OpenWeatherMap**  | Weather forecast data  |
| **Geolocation API** | User location tracking |

---

## 📁 Project Structure

```
Mood Tracker/
├── flask_app.py              # Main Flask application
├── requirements.txt          # Python dependencies
├── setup.sh                  # Setup script
├── fix_dependencies.sh       # Dependency fix script
├── auto_deploy.sh            # Auto deployment script
├── install_deps_pa.sh        # PythonAnywhere deployment
│
├── backend/
│   ├── api.py                # Alternative API endpoints
│   ├── save_entry.py         # Entry saving utility
│   ├── reflections.json      # Journal entries storage
│   └── requirements.txt      # Backend-specific dependencies
│
├── static/
│   ├── css/
│   │   ├── style.css         # Main stylesheet
│   │   └── mood-tracker.css  # Mood tracker specific styles
│   ├── js/
│   │   ├── main.js           # Core JavaScript
│   │   ├── script.js         # Additional scripts
│   │   ├── mood-tracker.js   # Mood tracker functionality
│   │   ├── storage.js        # Storage utilities
│   │   ├── browser.js        # Browser utilities
│   │   ├── thirdparty.js     # Third-party integrations
│   │   ├── welcome.js        # Welcome/onboarding
│   │   └── service-worker.js # Legacy service worker
│   ├── images/               # Image assets
│   ├── manifest.json         # PWA manifest
│   └── sw.js                 # Service Worker
│
└── templates/
    ├── index.html            # Home page
    ├── journal.html          # Learning journal
    ├── mood_tracker.html     # Mood tracker dashboard
    ├── projects.html         # Projects showcase
    ├── about.html            # About page
    └── offline.html          # Offline fallback page
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Sarifkhan1/mood-tracker.git
   cd "Mood Tracker"
   ```

2. **Create a virtual environment** (recommended)

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

4. **Configure the Weather API** (optional)
   - Get a free API key from [OpenWeatherMap](https://openweathermap.org/api)
   - Update the `WEATHER_API_KEY` in `static/js/mood-tracker.js`

5. **Run the application**

   ```bash
   python flask_app.py
   ```

6. **Access the application**
   - Open your browser and navigate to `http://localhost:5000`

---

## 📡 API Endpoints

### Journal Reflections

| Method   | Endpoint                  | Description                 |
| -------- | ------------------------- | --------------------------- |
| `GET`    | `/reflections`            | Get all journal reflections |
| `POST`   | `/add_reflection`         | Add a new reflection        |
| `PUT`    | `/update_reflection/<id>` | Update a reflection         |
| `DELETE` | `/delete_reflection/<id>` | Delete a reflection         |
| `GET`    | `/reflections/search`     | Search reflections          |
| `GET`    | `/health`                 | Health check endpoint       |

### Page Routes

| Method | Endpoint        | Description            |
| ------ | --------------- | ---------------------- |
| `GET`  | `/`             | Home page              |
| `GET`  | `/journal`      | Learning journal       |
| `GET`  | `/mood-tracker` | Mood tracker dashboard |
| `GET`  | `/projects`     | Projects showcase      |
| `GET`  | `/about`        | About page             |
| `GET`  | `/offline`      | Offline fallback       |

---

## 🎨 Features Deep Dive

### Service Worker Caching Strategy

The PWA uses a hybrid caching strategy:

- **Static Cache**: Pre-caches essential app shell resources
- **Runtime Cache**: Dynamically caches API responses and assets
- **Network-First**: For navigation requests with offline fallback
- **Stale-While-Revalidate**: For API and static assets

### IndexedDB Structure

The mood tracker uses IndexedDB with the following stores:

| Store          | Purpose                                             |
| -------------- | --------------------------------------------------- |
| `moods`        | Stores mood entries with emoji, text, and timestamp |
| `notes`        | Stores daily notes with title and content           |
| `habits`       | Stores habit definitions and completion data        |
| `userSettings` | Stores user preferences like username               |

### Responsive Design

The application is fully responsive with breakpoints for:

- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

---

## 🌐 Deployment

### PythonAnywhere Deployment

1. Upload the project to PythonAnywhere
2. Run the dependency installation script:
   ```bash
   bash install_deps_pa.sh
   ```
3. Configure the WSGI file to point to `flask_app.py`

### Auto-Deploy Script

Use the `auto_deploy.sh` script for automated deployment:

```bash
bash auto_deploy.sh
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Mohammad Sarif Khan**

- GitHub: [@Sarifkhan1](https://github.com/Sarifkhan1)
- LinkedIn: [sarifkhan-mohammad](https://www.linkedin.com/in/sarifkhan-mohammad-378442395/)

---

## 🙏 Acknowledgments

- [Flask](https://flask.palletsprojects.com/) - Web framework
- [Chart.js](https://www.chartjs.org/) - Charts and graphs
- [Leaflet](https://leafletjs.com/) - Interactive maps
- [OpenWeatherMap](https://openweathermap.org/) - Weather API

---

<p align="center">
  Made with ❤️ by Mohammad Sarif Khan
</p>
