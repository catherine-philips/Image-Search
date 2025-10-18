import React, { useState, useEffect } from "react";
import "./App.css";
import "./styles/suggestions.css";
import axios from "axios";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { runGeminiQuery, getKeyUsageLogs, clearKeyUsageLogs } from "./utils/gemini_client";
import { processLLMQuery } from "./modules/LLMPromptModule";
import { getSuggestions } from "./utils/suggestions";

// Import modular components
import Header from "./components/Header";
import ChatHistory from "./components/ChatHistory";
import ApiKeyLogs from "./components/ApiKeyLogs";
import Pagination from "./components/Pagination";
import PlayerProfiles from "./components/PlayerProfiles";
import ImageGrid from "./components/ImageGrid";
import FilterSidebar from "./components/FilterSidebar";
import Login from "./components/Login";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [imageData, setImageData] = useState({ main_data: [], reference_data: {}, total_images: 0 });
  const [filteredImages, setFilteredImages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [conversationContext, setConversationContext] = useState([]);
  const [showChatHistory, setShowChatHistory] = useState(false);
  const [isLoadingImages, setIsLoadingImages] = useState({});
  const [viewMode, setViewMode] = useState("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [lastSearchResult, setLastSearchResult] = useState(null);
  const [llmQueryResult, setLlmQueryResult] = useState(null);
  const [initialSuggestions, setInitialSuggestions] = useState([]);
  const [displayedInitialSuggestions, setDisplayedInitialSuggestions] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [showKeyLogs, setShowKeyLogs] = useState(false);
  const [showFaceCrops, setShowFaceCrops] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});
  const [imagesPerPage, setImagesPerPage] = useState(20);
  const [dynamicSuggestions, setDynamicSuggestions] = useState([]);

  // Load image data on component mount
  useEffect(() => {
    loadImageData();
  }, []);

  // Load initial suggestions from localStorage or generate if not present
  useEffect(() => {
    if (!imageData || !imageData.main_data || !imageData.reference_data) return;

    const suggestions = generateInitialSuggestions();
    setInitialSuggestions(suggestions);
    setDisplayedInitialSuggestions(getRandomSuggestions(suggestions, 5));
  }, [imageData]);

  // Set filtered images when imageData changes - show all images on initial load
  useEffect(() => {
    setFilteredImages(imageData.main_data);
    setCurrentPage(1);
  }, [imageData]);

  const loadImageData = async () => {
    try {
      const response = await axios.get(`${API}/images/data`);
      setImageData(response.data);

      if (!localStorage.getItem("initialSuggestions")) {
        const suggestions = generateInitialSuggestions();
        localStorage.setItem("initialSuggestions", JSON.stringify(suggestions));
        setInitialSuggestions(suggestions);
      }
    } catch (error) {
      console.error("Error loading image data:", error);
    }
  };

  useEffect(() => {
  if (!searchQuery || !hasSearched) {
    setDynamicSuggestions([]);
    return;
  }

  const suggestions = getSuggestions(searchQuery, filteredImages, resolveReferences);
  setDynamicSuggestions(suggestions);
}, [searchQuery, filteredImages]);


  // const generateInitialSuggestions = () => {
  //   return [
  //     "all player  batting practice images",
  //     " jan month 2025  images",
  //     "relaxed players images on dressing room",
  //     "players and teams on stadium ",
  //     "players with fans enagagement"
  //   ];
  // };
  const generateInitialSuggestions = () => {
    return [
      "All players batting during practice sessions",
      "Images from January 2025",
      "Relaxed players in the dressing room",
      "Players and teams at the stadium",
      "Players with fans during engagement events"
    ];
  };
  
  const convertDriveUrl = (originalUrl) => {
    return `${API}/thumbnail?url=${encodeURIComponent(originalUrl)}`;
  };

  const resolveReferences = (item) => {
    const resolved = { ...item };
  
    // ✅ Resolve Player Name(s) using mapping
    const playerIds = item["Player Name"]?.split(',').map(id => id.trim()) || [];
    const resolvedNames = playerIds.map(id => {
      const player = imageData.reference_data.players?.find(p => p.player_id === id);
      return player ? player["Player Name"] : "Unknown";
    });
    resolved.resolvedPlayerName = resolvedNames.join(', ');
  
    // ✅ Resolve Event using mapping
    const event = imageData.reference_data.event?.find(e => e.event_id === item.event_type);
    resolved.resolvedEvent = event?.event_name || "";
  
    // ❌ All others: Use raw text directly (no mapping)
    resolved.resolvedAction = item.action || "";
    resolved.resolvedMood = item.mood || "";
    resolved.resolvedSublocation = item.sublocation || "";
    resolved.resolvedEmotion = item.emotion || "";
    resolved.resolvedApparel = item.apparel || "";
    resolved.resolvedJerseyColor = item.jersey_color || "";
    resolved.resolvedCrowdPresent = item.crowd_present || "";
    resolved.resolvedApparelsSeen = item.apparels_seen || "";
    resolved.resolvedLocation = item.location || "";
    resolved.resolvedNoOfFaces = item.NoOfFaces?.toString() || "";
  
    return resolved;
  };
  function matchesCriteria(value, criteriaValue) {
    if (criteriaValue === null || criteriaValue === undefined || criteriaValue === "") return true; // no criteria → always match
    if (!value) return false; // no value → fail match

    const lowerValue = value.toLowerCase();
    if (typeof criteriaValue === "string") {
      if (criteriaValue.startsWith("NOT:")) {
        const exclude = criteriaValue.substring(4).toLowerCase();
        return !lowerValue.includes(exclude);
      } else {
        return lowerValue.includes(criteriaValue.toLowerCase());
      }
    } else if (Array.isArray(criteriaValue)) {
      // All items must match
      return criteriaValue.every(c => lowerValue.includes(c.toLowerCase()));
    }
    return false;
  }
  function matchesDateCriteria(itemDateStr, criteriaValue) {
  if (!criteriaValue) return true;
  if (!itemDateStr) return false;

  let isNot = false;
  let crit = criteriaValue;
  if (criteriaValue.startsWith("NOT:")) {
    isNot = true;
    crit = criteriaValue.substring(4);
  }

  const [itemYear, itemMonth, itemDay] = itemDateStr.split('/'); // "YYYY/MM/DD"
  const itemDate = `${itemYear}-${itemMonth}-${itemDay}`;
  let matches = false;

  try {
    if (crit.includes(' to ')) {
      const [startDate, endDate] = crit.split(' to ');
      matches = itemDate >= startDate && itemDate <= endDate;
    } else if (crit.match(/^\d{4}-\d{2}-\d{2}$/)) {
      matches = itemDate === crit;
    } else if (crit.match(/^\d{2}-\d{2}$/)) {
      const [queryMonth, queryDay] = crit.split('-');
      matches = itemMonth === queryMonth && itemDay === queryDay;
    } else if (crit.match(/^\d{4}$/)) {
      matches = itemYear === crit;
    } else if (isNaN(parseInt(crit))) {
      const monthNames = ['january','february','march','april','may','june',
                          'july','august','september','october','november','december'];
      const monthIndex = monthNames.findIndex(m => m.startsWith(crit.toLowerCase()));
      matches = monthIndex !== -1 && itemMonth === String(monthIndex + 1).padStart(2,'0');
    }
  } catch(e) {
    console.warn("Error matching date:", itemDateStr, criteriaValue, e);
    matches = false;
  }

  return isNot ? !matches : matches;
}

  const filterImages = (criteria) => {
    if (criteria?.queryType === null) return [];
    return imageData.main_data.filter(item => {
      const resolved = resolveReferences(item);

      // Player Name
    if (!matchesCriteria(resolved.resolvedPlayerName, criteria.playerName)) return false;
    
    // Action
    if (!matchesCriteria(resolved.resolvedAction, criteria.action)) return false;

    // Event Type
    if (!matchesCriteria(resolved.resolvedEvent, criteria.event_type)) return false;

     // Shot Type
    if (!matchesCriteria(item["Shot Type"], criteria.shotType)) return false;

    // Time of Day
    if (!matchesCriteria(item.TimeOfDay, criteria.timeOfDay)) return false;


    // Focus
    if (!matchesCriteria(item.Focus, criteria.focus)) return false;

    // Mood
    if (!matchesCriteria(resolved.resolvedMood, criteria.mood)) return false;

    // Jersey Color
    if (!matchesCriteria(item.jersey_color, criteria.jersey_color)) return false;

    // Crowd Present
    if (!matchesCriteria(item.crowd_present, criteria.crowd_present)) return false;

    // Apparels Seen (comma-separated)
    const apparels = item.apparels_seen?.toLowerCase().split(",").map(t => t.trim()).join(",") || "";
    if (!matchesCriteria(apparels, criteria.apparels_seen)) return false;

    // Location
    if (!matchesCriteria(item.location, criteria.location)) return false;

    // Number of Faces (exact match)
    if (criteria.noOfFaces && String(item.NoOfFaces).toLowerCase() !== String(criteria.noOfFaces).toLowerCase()) return false;

    // Emotion
    if (!matchesCriteria(item.emotion, criteria.emotion)) return false;

    // Apparel (clothing type)
    if (!matchesCriteria(item.apparel, criteria.apparel)) return false;


      // 15. DATE
    if (criteria.date) {
      const itemDateStr = item.DateTimeOriginal.split(' ')[0];
      if (!matchesDateCriteria(itemDateStr, criteria.date)) return false;
    }
      // ========================================
      // 16. TEXT SEARCH - Searches across multiple fields
      // ========================================
      if (criteria.textSearch) {
        const searchText = criteria.textSearch.toLowerCase();
        const searchableText = [
          item.caption,
          item["File Name"],
          resolved.resolvedPlayerName,
          resolved.resolvedAction,
          resolved.resolvedEvent,
          resolved.resolvedSublocation,
          item["Shot Type"],
          item.TimeOfDay,
          item.Focus,
          item.DateTimeOriginal,
          item.apparel,
          item.jersey_color,
          item.emotion,
          item.location,
          item.mood,
          item.apparels_seen
        ].filter(Boolean).join(" ").toLowerCase();

        if (!searchableText.includes(searchText)) {
          return false;
        }
      }

      return true;
    });
  };

  const handleSearch = async (queryParam) => {
    
    const effectiveQuery = (typeof queryParam === 'string' ? queryParam : searchQuery).trim();
    console.log("🔍 handleSearch called with:", effectiveQuery);
    if (!effectiveQuery) {
      setFilteredImages([]);
      setCurrentPage(1);
      setLlmQueryResult(null);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    
    try {
      const isFollowUp = conversationContext.length > 0;
      
      if (typeof queryParam === 'string') {
        setSearchQuery(queryParam);
      }
      
      const llmResponse = await processLLMQuery(
        effectiveQuery, 
        isFollowUp, 
        conversationContext, 
        lastSearchResult, 
        imageData.reference_data
      );
      console.log("📝 LLM response:", llmResponse);

      let results = [];
      let llmAnswer = null;

      if (llmResponse.queryType === "count") {
        results = filterImages(llmResponse.criteria);
        llmAnswer = llmResponse.answer ? llmResponse.answer.replace('X', results.length) : `There are ${results.length} images matching your criteria.`;
        setFilteredImages(results);
      } else {
        results = filterImages(llmResponse.criteria);
        setFilteredImages(results);
      }

      setCurrentPage(1);
      setLlmQueryResult(llmAnswer);

      const newContext = {
        query: effectiveQuery,
        criteria: llmResponse.criteria,
        resultCount: results.length,
        timestamp: new Date().toLocaleTimeString()
      };

      setConversationContext(prev => [...prev, newContext]);
      setLastSearchResult(llmResponse.criteria);
      setChatHistory(prev => [...prev, newContext]);

    } catch (error) {
      console.error("Search error:", error);
      const simpleResults = imageData.main_data.filter(item => {
        const resolved = resolveReferences(item);
        const searchableText = [
          item.caption,
          item["File Name"],
          resolved.resolvedPlayerName,
          resolved.resolvedAction,
          resolved.resolvedEvent,
          resolved.resolvedSublocation,
          item["Shot Type"],
          item.TimeOfDay,
          item.Focus,
          item.DateTimeOriginal
        ].filter(Boolean).join(" ").toLowerCase();
        return searchableText.includes(effectiveQuery.toLowerCase());
      });
      setFilteredImages(simpleResults);
      setCurrentPage(1);
      setLlmQueryResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setConversationContext([]);
    setLastSearchResult(null);
    setSearchQuery("");
    setFilteredImages(imageData.main_data);
    setCurrentPage(1);
    setChatHistory([]);
    setLlmQueryResult(null);
    setHasSearched(false);
    setActiveFilters({});
  };

  const handleFilterChange = (newFilters) => {
    setActiveFilters(newFilters);
    setCurrentPage(1);
  };

  const applyFilters = (images) => {
    if (Object.keys(activeFilters).length === 0) {
      return images;
    }

    return images.filter(item => {
      const resolved = resolveReferences(item);
      
      for (const [filterType, filterValues] of Object.entries(activeFilters)) {
        if (filterValues.length === 0) continue;
        
        let itemValue;
        switch (filterType) {
          case 'timeOfDay':
            itemValue = item.TimeOfDay;
            break;
          case 'focus':
            itemValue = item.Focus;
            break;
          case 'shotType':
            itemValue = item["Shot Type"];
            break;
          case 'apparel':
            itemValue = item.apparel;
            break;
          case 'action':
            itemValue = resolved.resolvedAction;
            break;
          case 'emotion':
            itemValue = item.emotion;
            break;
          case 'location':
            itemValue = item.location;
            break;
          case 'mood':
            itemValue = resolved.resolvedMood;
            break;
          default:
            continue;
        }
        
        if (!filterValues.includes(itemValue)) {
          return false;
        }
      }
      
      return true;
    });
  };

  const formatDateTime = (dateString) => {
    const dateObj = new Date(dateString);
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    return `${day}-${month}-${year} ${hours}:${minutes}`;
  };

  const handleImageLoad = (fileName) => {
    setIsLoadingImages(prev => ({ ...prev, [fileName]: false }));
  };

  const handleImageError = (fileName) => {
    setIsLoadingImages(prev => ({ ...prev, [fileName]: false }));
  };

  const getDirectDownloadLink = (googleDriveUrl) => {
    const match = googleDriveUrl.match(/\/d\/(.*?)\//);
    if (match && match[1]) {
      const fileId = match[1];
      return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
    return googleDriveUrl;
  };

  const getFaceCropUrl = (originalUrl, playerName) => {
    const baseUrl = originalUrl.replace(/\/d\/(.*?)\//, '/d/$1/');
    const fileName = originalUrl.split('/').pop().split('.')[0];
    const playerId = playerName.toLowerCase().replace(/\s+/g, "");
    return `${API}/face-crop?url=${encodeURIComponent(originalUrl)}&player=${encodeURIComponent(playerId)}`;
  };

  const handleImageLoadStart = (fileName) => {
    setIsLoadingImages(prev => ({ ...prev, [fileName]: true }));
  };

  const filteredAndAppliedImages = applyFilters(filteredImages);
  const totalPages = Math.ceil(filteredAndAppliedImages.length / imagesPerPage);
  const startIndex = (currentPage - 1) * imagesPerPage;
  const endIndex = startIndex + imagesPerPage;
  const currentImages = filteredAndAppliedImages.slice(startIndex, endIndex);
  
  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  const getRandomSuggestions = (arr, count) => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  };

  const handleSetImagesPerPage = (value) => {
    setImagesPerPage(value);
    setCurrentPage(1);
  };
  
  useEffect(() => {
    if (initialSuggestions.length > 0) {
      setDisplayedInitialSuggestions(getRandomSuggestions(initialSuggestions, 6));
    }
  }, [initialSuggestions]);

  // ✅ Only show initial suggestions (no follow-up suggestions)
  const suggestions = displayedInitialSuggestions;

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const storedAuth = localStorage.getItem("isAuthenticated");
    return storedAuth === "true";
  });
  
  const [userName, setUserName] = useState(() => {
    return localStorage.getItem("userName") || "";
  });
  
  const goHome = () => {
    setSearchQuery("");
    setFilteredImages(imageData.main_data);
    setHasSearched(false);
    setConversationContext([]);
    setLastSearchResult(null);
  };
  
  const handleLogin = ({ status, name }) => {
    setIsAuthenticated(status);
    setUserName(name);
  
    if (status) {
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("userName", name);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserName("");
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("userName");
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        userName={userName}
        onLogout={handleLogout}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        handleSearch={handleSearch}
        handleNewChat={handleNewChat}
        suggestions={!hasSearched ? displayedInitialSuggestions : dynamicSuggestions}
        showChatHistory={showChatHistory}
        setShowChatHistory={setShowChatHistory}
        showKeyLogs={showKeyLogs}
        setShowKeyLogs={setShowKeyLogs}
        showFaceCrops={showFaceCrops}
        setShowFaceCrops={setShowFaceCrops}
        viewMode={viewMode}
        setViewMode={setViewMode}
        llmQueryResult={llmQueryResult}
        filteredImages={filteredImages}
        imageData={imageData}
        totalPages={totalPages}
        currentPage={currentPage}
        goHome={goHome}   
      />

      <ChatHistory
        showChatHistory={showChatHistory}
        chatHistory={chatHistory}
      />

      <ApiKeyLogs
        showKeyLogs={showKeyLogs}
      />

      <Pagination
        totalPages={totalPages}
        currentPage={currentPage}
        goToPreviousPage={goToPreviousPage}
        goToNextPage={goToNextPage}
        startIndex={startIndex}
        endIndex={endIndex}
        filteredImages={filteredImages}
        llmQueryResult={llmQueryResult}
        position="top"
        imagesPerPage={imagesPerPage}
        setImagesPerPage={handleSetImagesPerPage}
      />

      {!hasSearched && (
        <PlayerProfiles 
          imageData={imageData} 
          setSearchQuery={setSearchQuery} 
          handleSearch={handleSearch} 
        />
      )}

      <div className="relative">
        {hasSearched && searchQuery.trim() && filteredImages.length > 0 && (
          <div className="absolute left-4 top-8 z-10">
            <FilterSidebar
              allImages={imageData.main_data}
              currentImages={currentImages}
              searchQuery={searchQuery}
              onFilterChange={handleFilterChange}
              activeFilters={activeFilters}
              resolveReferences={resolveReferences}
            />
          </div>
        )}

        <div className="max-w-7xl mx-auto py-8 px-6 w-full">
          <ImageGrid
            isLoading={isLoading}
            llmQueryResult={llmQueryResult}
            currentImages={currentImages}
            viewMode={viewMode}
            startIndex={startIndex}
            isLoadingImages={isLoadingImages}
            handleImageLoadStart={handleImageLoadStart}
            handleImageLoad={handleImageLoad}
            handleImageError={handleImageError}
            showFaceCrops={showFaceCrops}
            getFaceCropUrl={getFaceCropUrl}
            convertDriveUrl={convertDriveUrl}
            resolveReferences={resolveReferences}
            formatDateTime={formatDateTime}
            getDirectDownloadLink={getDirectDownloadLink}
            hasSearched={hasSearched}
          />
        </div>
      </div>

      <Pagination
        totalPages={totalPages}
        currentPage={currentPage}
        goToPreviousPage={goToPreviousPage}
        goToNextPage={goToNextPage}
        startIndex={startIndex}
        endIndex={endIndex}
        filteredImages={filteredImages}
        llmQueryResult={llmQueryResult}
        position="bottom"
        imagesPerPage={imagesPerPage}
        setImagesPerPage={handleSetImagesPerPage}
      />
    </div>
  );
}

export default App;