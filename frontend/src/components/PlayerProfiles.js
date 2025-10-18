import React, { useEffect, useState } from "react";

// Base API (relative path → works with same-origin or proxy)
const API = process.env.REACT_APP_BACKEND_URL || "";

const apiUrl = (path) => `${API}${path}`;
// const convertDriveUrl = (originalUrl) =>
//   `${API}/thumbnail?url=${encodeURIComponent(originalUrl)}`;

const PlayerProfiles = ({ handleSearch }) => {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(apiUrl("/api/players"))
      .then((res) => res.json())
      .then((data) => {
        setPlayers(data.players || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load players:", err);
        setPlayers([]);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="mt-1 pt-2">
        <div className="max-w-7xl mx-auto px-4 py-2">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-semibold tracking-wide">
              Loading player profiles...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="mt-1 pt-4">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center py-8">
            <p className="text-gray-600 font-semibold tracking-wide">
              No player profiles available
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-1 pt-4">
      <div className="max-w-7xl mx-auto px-4 py-1">
        <div className="flex gap-4 overflow-x-auto overflow-y-hidden p-2 no-scrollbar">
          {players.map((player, index) => (
            <div
              key={index}
              className="flex-shrink-0 flex flex-col items-center cursor-pointer group w-20"
              onClick={() => handleSearch(player.name)}
            >
              <div className="relative">
                <img
                  src={apiUrl(player.image)} // ✅ uses helper
                  alt={player.name}
                  className="w-16 h-16 rounded-full object-cover group-hover:scale-105 transition-transform duration-200"
                  // onError={(e) => {
                  //   e.target.src = "/cricket-ball.png";
                  // }}
                />
                <div className="absolute inset-0 rounded-full bg-blue-500 opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>
              </div>
              <span className="text-xs mt-2 text-gray-800 font-semibold tracking-wide group-hover:text-blue-600 text-center transition-colors duration-200">
                {player.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlayerProfiles;
