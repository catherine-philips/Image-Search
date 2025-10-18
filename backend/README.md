# 🏏 CSK Super Search - Cricket Image Search Application

A sophisticated React-based image search application for cricket datasets, featuring AI-powered natural language query processing and intelligent image filtering.

## 🚀 Features

### Core Functionality
- **AI-Powered Search**: Natural language processing using Google Gemini AI
- **Smart Image Filtering**: Advanced filtering based on multiple criteria
- **Conversation Context**: Maintains search history and context for follow-up queries
- **Dual View Modes**: Grid and list view for different browsing preferences
- **Pagination**: Efficient image browsing with pagination controls
- **Real-time Suggestions**: Dynamic search suggestions based on dataset content

### Search Capabilities
- **Player-based Search**: Search by player names with intelligent name resolution
- **Date Filtering**: Support for various date formats (YYYY-MM-DD, MM-DD, month names, years)
- **Action/Event Filtering**: Filter by cricket actions (batting, bowling, fielding, etc.)
- **Emotion Detection**: Search by emotional expressions (joy, anger, sadness, etc.)
- **Location-based Search**: Filter by stadium, practice nets, dressing room, etc.
- **Apparel Filtering**: Search by clothing items and jersey colors
- **Crowd Detection**: Filter images with or without audience presence

### UI/UX Features
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Loading States**: Visual feedback during image loading and search processing
- **Error Handling**: Graceful error handling with fallback search mechanisms
- **Chat History**: Track and review previous search queries
- **Direct Downloads**: One-click image downloads with proper attribution

## 🛠️ Technology Stack

### Frontend
- **React 19.0.0**: Modern React with latest features
- **Tailwind CSS 3.4.17**: Utility-first CSS framework
- **Lucide React 0.469.0**: Beautiful, customizable icons
- **Axios 1.8.4**: HTTP client for API communication

### AI Integration
- **Google Generative AI 0.21.0**: Advanced natural language processing
- **Gemini 1.5 Flash**: State-of-the-art language model for query understanding

### Build Tools
- **React Scripts 5.0.1**: Create React App build system
- **PostCSS 8.4.49**: CSS processing and optimization
- **Autoprefixer 10.4.20**: Automatic vendor prefixing

## 📦 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager
- Backend API server running (see backend documentation)

### Frontend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai_image_search_ui/frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the frontend directory:
   ```env
   REACT_APP_BACKEND_URL=http://localhost:5000
   REACT_APP_GEMINI_API_KEY=your_gemini_api_key_here
   REACT_APP_SUGGESTION_API_KEY=your_suggestion_api_key_here
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

## 🔧 Configuration

### Tailwind CSS Configuration
The application uses a custom Tailwind configuration with CSK branding:

```javascript
// tailwind.config.js
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cskorange: '#f68b1f', // CSK brand color
      },
    },
  },
  plugins: [],
}
```

### PostCSS Configuration
```javascript
// postcss.config.js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

## 🎯 Usage Guide

### Basic Search
1. **Enter your query** in the search bar using natural language
2. **Examples**:
   - "Faf du Plessis batting in January"
   - "Matheesha Pathirana bowling photos"
   - "Stephen Fleming and Jonny Bairstow in practice nets"

### Advanced Search Features

#### Date Queries
- **Full date**: "2025-01-15"
- **Month and day**: "01-15" (any year)
- **Month name**: "January", "Feb"
- **Year only**: "2025"
- **Relative dates**: "today", "yesterday", "last month"

#### Player Queries
- **Single player**: "Faf du Plessis"
- **Multiple players**: "Dhoni and Jadeja"
- **Pronouns**: "him", "her", "they" (uses conversation context)

#### Action/Event Queries
- **Cricket actions**: "batting", "bowling", "fielding", "wicket-keeping", "celebrating"
- **Events**: Specific tournament or match events

#### Emotional Queries
- **Emotions**: "smiling", "happy", "angry", "sad", "scared", "surprised"
- **Mood**: "intense", "focused", "relaxed", "determined", "confident", "nervous"

#### Location Queries
- **Venues**: "stadium", "practice nets", "dressing room", "field"

#### Apparel Queries
- **Clothing**: "yellow shirt", "green jersey", "black pants"
- **Colors**: "blue jersey", "white cap"

### View Modes
- **Grid View**: Default card-based layout
- **List View**: Detailed list with more information

### Conversation Features
- **Chat History**: View previous searches and results
- **Follow-up Queries**: Use "him", "they", "more like this" for context-aware searches
- **New Chat**: Reset conversation context

## 🔍 Search Examples

### Player-based Searches
```
"Faf du Plessis with Fleming together images"
"Matheesha Pathirana bowling photos"
"Stephen Fleming and Jonny Bairstow in practice net photos"
```

### Date-based Searches
```
"Faf du Plessis jan month images"
"images from January 9"
"yesterday's batting photos"
```

### Action-based Searches
```
"batting images"
"bowling photos"
"celebrating after wicket"
```

### Emotional Searches
```
"happy players"
"smiling faces"
"intense moments"
```

### Combined Queries
```
"Faf du Plessis batting in January with green jersey"
"Matheesha Pathirana bowling in practice nets with yellow shirt"
```

## 🎨 UI Components

### Header Section
- **CSK Logo**: Branded header with official logo
- **Search Bar**: Main search interface with suggestions
- **Controls**: View mode toggle, chat history, new chat

### Search Interface
- **Smart Suggestions**: Dynamic search suggestions
- **Loading States**: Visual feedback during processing
- **Result Count**: Real-time result statistics

### Image Display
- **Thumbnail Generation**: Automatic thumbnail creation
- **Lazy Loading**: Optimized image loading
- **Download Links**: Direct download functionality
- **Metadata Display**: Image details and timestamps

### Pagination
- **Top/Bottom Controls**: Easy navigation
- **Page Information**: Current page and total pages
- **Result Range**: Showing X-Y of Z images

## 🔧 Development

### Project Structure
```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── App.js              # Main application component
│   ├── App.css             # Main styles
│   ├── index.js            # Application entry point
│   ├── index.css           # Global styles
│   ├── modules/            # Additional modules
│   └── styles/
│       └── suggestions.css # Suggestion component styles
├── package.json            # Dependencies and scripts
├── tailwind.config.js      # Tailwind configuration
└── postcss.config.js       # PostCSS configuration
```

### Key Components
- **App.js**: Main application logic and state management
- **Search Interface**: Natural language processing and filtering
- **Image Grid/List**: Responsive image display components
- **Pagination**: Navigation controls
- **Chat History**: Conversation tracking

### State Management
- **React Hooks**: useState and useEffect for state management
- **Local Storage**: Persistent suggestions and preferences
- **Context Management**: Conversation context and search history

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Environment Variables
Ensure all required environment variables are set:
- `REACT_APP_BACKEND_URL`: Backend API endpoint
- `REACT_APP_GEMINI_API_KEY`: Google Gemini API key
- `REACT_APP_SUGGESTION_API_KEY`: Suggestion API key

### Static Hosting
The build output can be deployed to any static hosting service:
- Netlify
- Vercel
- AWS S3
- GitHub Pages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is proprietary software for CSK (Chennai Super Kings) image search functionality.

## 🆘 Support

For technical support or questions:
- Check the backend documentation
- Review the API endpoints
- Ensure all environment variables are properly configured

---

**Built with ❤️ for CSK Super Search** 