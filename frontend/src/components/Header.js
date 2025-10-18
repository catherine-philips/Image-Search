import React, { useState, useEffect, useRef } from "react";
import { MessageCircle, Grid, List, RefreshCcw, User } from "lucide-react";
import SearchBar from "./SearchBar";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const Header = ({
  userName,
  onLogout,
  searchQuery,
  setSearchQuery,
  handleSearch,
  handleNewChat,
  suggestions,
  showChatHistory,
  setShowChatHistory,
  viewMode,
  setViewMode,
  llmQueryResult,
  filteredImages,
  imageData,
  totalPages,
  currentPage,
  goHome
}) => {
  const [showRebuildPanel, setShowRebuildPanel] = useState(false);
  const [driveLink, setDriveLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const rebuildRef = useRef(null);

  // profile dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      // Profile dropdown
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
  
      // Rebuild panel
      if (rebuildRef.current && !rebuildRef.current.contains(e.target)) {
        setShowRebuildPanel(false);
      }
    };
  
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  

  const addMessage = (text, type = "info") => {
    setMessages((prev) => [...prev, { text, type }]);
  };

  const handleRebuild = async () => {
    if (!driveLink) {
      addMessage("⚠️ Please enter a Google Drive folder link first.", "warning");
      return;
    }
  
    addMessage("⏳ Rebuild started...", "info");
    setLoading(true);
  
    try {
      const res = await fetch(`${API}/rebuild`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drive_link: driveLink }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
  
      // ✅ Poll for status
      const checkStatus = async () => {
        const r = await fetch(`${API}/rebuild/status`);
        const status = await r.json();
        if (status.running) {
          // Still rebuilding → check again
          setTimeout(checkStatus, 5000);
        } else if (status.last_result === "success") {
          addMessage("✅ Database rebuild successful!", "success");
          setLoading(false);
        } else {
          addMessage(`❌ Rebuild failed: ${status.last_result}`, "error");
          setLoading(false);
        }
      };
      setTimeout(checkStatus, 5000);
    } catch (err) {
      addMessage(`❌ Rebuild failed: ${err.message}`, "error");
      setLoading(false);
    }
  };
  

  return (
    <div className="bg-white shadow-s border-b relative">
      <div className="relative px-4 py-1 bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 flex justify-between items-center">

      {/* Left Dot Pattern */}
      <div
        className="absolute left-0 top-0 h-full w-1/4 lg:w-1/5 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.15) 1px, transparent 1px)',
          backgroundSize: '8px 8px',
          maskImage: 'linear-gradient(to right, black 60%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, black 60%, transparent 100%)',
        }}
      ></div>

      {/* Right Dot Pattern */}
      <div
        className="absolute right-0 top-0 h-full w-1/4 lg:w-1/5 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.15) 1px, transparent 1px)',
          backgroundSize: '8px 8px',
          maskImage: 'linear-gradient(to left, black 60%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to left, black 60%, transparent 100%)',
        }}
      ></div>

        {/* Left: Rebuild Button */}
        <div className="relative">
          <button
            onClick={() => setShowRebuildPanel(!showRebuildPanel)}
            className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 shadow bg-blue-900 text-white hover:bg-blue-800 transition-all duration-200"
          >
            <RefreshCcw size={16} /> Rebuild
          </button>
          {showRebuildPanel && (
          <div
            ref={rebuildRef}
            className="absolute mt-2 w-[20rem] bg-white border rounded-xl shadow-lg p-4 z-50 max-h-[75vh] overflow-y-auto"
          >
            <div className="flex flex-col gap-1">
              <input
                type="text"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="Enter Google Drive folder link..."
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                onClick={handleRebuild}
                disabled={loading}
                className={`w-full px-4 py-2 rounded-lg font-semibold shadow text-white ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-900 hover:bg-blue-800"
                }`}
              >
                {loading ? "Rebuilding..." : "Run Rebuild"}
              </button>

              {messages.length > 0 && (
                <div className="text-sm border rounded-lg p-2 shadow-inner">
                  {messages.map((msg, i) => (
                    <p
                      key={i}
                      className={
                        msg.type === "success"
                          ? "text-green-700 bg-green-50 p-1 rounded"
                          : msg.type === "error"
                          ? "text-red-700 bg-red-50 p-1 rounded"
                          : msg.type === "warning"
                          ? "text-yellow-700 bg-yellow-50 p-1 rounded"
                          : "text-blue-900 bg-blue-50 p-1 rounded"
                      }
                    >
                      {msg.text}
                    </p>
                  ))}
                </div>
              )}

              {history.length > 0 && (
                <div className="bg-gray-50 border rounded-lg p-2 shadow-inner text-sm text-gray-700">
                  <h3 className="font-semibold text-blue-900 mb-1">History</h3>
                  <ul className="space-y-1">
                    {history.map((h, i) => (
                      <li key={i}>
                        <span className="font-medium">{h.link}</span> → {h.status} ({h.time})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
  </div>

        {/* Center: Logo */}
        <div className="relative max-w-7xl mx-auto px-4 text-center">
          <h1 
            className="text-6xl font-extrabold text-blue-900 flex justify-center items-center gap-2 drop-shadow-md tracking-tight cursor-pointer"
            onClick={goHome}
          >
            <img
              src="/search.png"
              alt="Super Search Logo"
              className="object-contain"
              style={{ height: "120px", width: "190px", filter: "drop-shadow(2px 2px 4px rgba(255,255,255,0.25))" }}
            />
          </h1>
          <h2 className="text-lg font-semibold text-blue-900 drop-shadow-md italic">
            discover images through a text search
          </h2>
        </div>

        {/* Right: User Profile */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-full bg-blue-900 text-white p-2 hover:bg-blue-800 focus:outline-none"
          >
            <User size={22} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-40 bg-white border rounded-xl shadow-lg z-50">
              <div className="px-4 py-2 text-blue-900 font-semibold border-b">
                {userName || "User"}
              </div>
              <button
                onClick={onLogout}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-red-600"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search & Suggestions */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <SearchBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          handleSearch={handleSearch}
          handleNewChat={handleNewChat}
        />
        <div className="flex justify-center gap-1 flex-wrap mt-1">
          {suggestions.slice(0, 4).map((sug, index) => (
            <button
              key={index}
              onClick={() => handleSearch(sug)}
              className="px-3 py-1 bg-gradient-to-r from-yellow-300 to-yellow-400 text-blue-900 rounded-full text-xs font-semibold hover:from-yellow-400 hover:to-yellow-500 transition-all duration-200 shadow-sm"
            >
              {sug}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex justify-between items-center mt-6">
          <button
            onClick={() => setShowChatHistory(!showChatHistory)}
            className="px-4 py-2 bg-gradient-to-r from-yellow-300 to-yellow-400 hover:from-yellow-400 hover:to-yellow-500 rounded-lg text-sm font-semibold text-blue-900 flex items-center gap-2 transition-all duration-200 shadow"
          >
            <MessageCircle size={16} />
            {showChatHistory ? "Hide" : "Show"} Chat History
          </button>

          <div className="flex justify-center items-center gap-3">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg transition-all duration-200 shadow-sm ${
                viewMode === "grid"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Grid size={20} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg transition-all duration-200 shadow-sm ${
                viewMode === "list"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <List size={20} />
            </button>
          </div>

          <div className="text-sm font-medium text-blue-900">
            {llmQueryResult ? (
              <span>{llmQueryResult}</span>
            ) : (
              <>
                {filteredImages.length} of {imageData.total_images} images
                {totalPages > 1 && (
                  <span className="ml-2">
                    • Page {currentPage} of {totalPages}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;