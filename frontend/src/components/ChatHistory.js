import React from "react";

const ChatHistory = ({ showChatHistory, chatHistory }) => {
  if (!showChatHistory || chatHistory.length === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 border-b shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Header */}
        <h3 className="font-bold text-blue-900 text-lg mb-3 tracking-wide uppercase">
          Conversation History
        </h3>

        {/* Entries */}
        <div className="space-y-2">
          {chatHistory.slice(-5).map((entry, index) => (
            <div
              key={index}
              className="bg-white/90 border border-yellow-200 p-3 rounded-lg text-sm shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="font-semibold text-blue-800">"{entry.query}"</div>
              <div className="text-gray-700 text-xs mt-1">
                <span className="font-medium text-yellow-600">{entry.resultCount}</span> results • {entry.timestamp}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChatHistory;
