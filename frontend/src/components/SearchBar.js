import { useState, useRef, useEffect } from "react";
import { Send, Plus, RefreshCcw } from "lucide-react";
import debounce from "lodash.debounce";

export default function SearchBar({
  searchQuery,
  setSearchQuery,
  handleSearch,
  handleNewChat,
}) {
  const textareaRef = useRef(null);
  const [status, setStatus] = useState("");

  // ✅ Use a ref to always hold the latest handleSearch
  const handleSearchRef = useRef(handleSearch);
  useEffect(() => {
    handleSearchRef.current = handleSearch;
  }, [handleSearch]);

  // ✅ Debounced search using the ref
  const debouncedSearch = useRef(
    debounce((query) => {
      console.log("⏱ Debounced search triggered:", query);
      handleSearchRef.current(query);
    }, 400)
  ).current;

  const handleChange = (e) => {
    const value = e.target.value;
    console.log("✏️ Input changed:", value);
    setSearchQuery(value);
    debouncedSearch(value); // call debounced search
  };

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  // Auto resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [searchQuery]);

  // Refresh endpoint
  const handleReload = async () => {
    setStatus("Refreshing...");
    try {
      const res = await fetch(`${BACKEND_URL}/refresh-sheets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (data.status === "success") {
        setStatus("All set! Refresh to see updates");
      } else {
        setStatus(`${data.status || "error"}: ${data.message || "Unknown error"}`);
        setTimeout(() => setStatus(""), 3000);
      }
    } catch (err) {
      setStatus(`Error: ${err.message}`);
      setTimeout(() => setStatus(""), 3000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-2 relative">
      <div className="relative flex items-end bg-white/90 backdrop-blur-sm text-black rounded-xl px-3 py-2 border-2 border-blue shadow-m">
        {/* + Button */}
        <button
          onClick={handleNewChat}
          className="absolute left-1 bottom-2.5 text-blue-600 hover:text-white transition-all duration-200 p-2 rounded-full hover:bg-gradient-to-r hover:from-yellow-400 hover:to-blue-500"
        >
          <Plus size={22} />
        </button>

        {/* Expandable Textarea */}
        <textarea
          ref={textareaRef}
          value={searchQuery}
          onChange={handleChange}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSearch(searchQuery); // immediate search on Enter
            }
          }}
          placeholder="Search in database..."
          rows={1}
          className="w-full bg-transparent resize-none overflow-hidden outline-none px-10 py-2 text-lg placeholder-gray-500"
        />

        {/* Show Search Icon if there's text */}
        {searchQuery && (
          <button
            onClick={() => handleSearch(searchQuery)}
            className="absolute right-3 bottom-3 bg-gradient-to-r from-yellow-400 to-blue-500 text-white p-2 rounded-full hover:from-yellow-500 hover:to-blue-600 transition-all duration-200 shadow-md"
          >
            <Send size={18} />
          </button>
        )}

        {/* Show Reload Icon only if NO text */}
        {!searchQuery && (
          <button
            onClick={handleReload}
            className="absolute right-3 bottom-3 text-blue-600 hover:text-white transition-all duration-200 p-2 rounded-full hover:bg-gradient-to-r hover:from-yellow-400 hover:to-blue-500"
          >
            <RefreshCcw size={18} />
          </button>
        )}
      </div>

      {/* Status Message */}
      {status && (
        <p className="mt-2 text-sm text-gray-600 text-center">{status}</p>
      )}
    </div>
  );
}
