import React from "react";
import { getKeyUsageLogs, clearKeyUsageLogs } from "../utils/gemini_client";

const ApiKeyLogs = ({ showKeyLogs }) => {
  if (!showKeyLogs) {
    return null;
  }

  return (
    <div className="bg-green-50 border-b">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-gray-800">API Key Usage Logs</h3>
          <button
            onClick={clearKeyUsageLogs}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 text-xs rounded-md"
          >
            Clear Logs
          </button>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {getKeyUsageLogs().slice(-10).map((log, index) => (
            <div key={index} className="bg-white p-3 rounded-md text-sm">
              <div className="font-medium text-gray-800">
                Query: "{log.query.length > 50 ? log.query.substring(0, 50) + '...' : log.query}"
              </div>
              <div className="text-gray-600 text-xs">
                Key: {log.keyUsed} • {new Date(log.timestamp).toLocaleString()}
              </div>
            </div>
          ))}
          {getKeyUsageLogs().length === 0 && (
            <div className="text-gray-500 text-center py-4">No API key usage logs yet</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApiKeyLogs;
