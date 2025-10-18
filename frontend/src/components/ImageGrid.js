import React from "react";
import { Image as ImageIcon, Loader, Eye, Download } from "lucide-react";

const ImageGrid = ({
  isLoading,
  llmQueryResult,
  currentImages,
  viewMode,
  startIndex,
  isLoadingImages,
  handleImageLoadStart,
  handleImageLoad,
  handleImageError,
  showFaceCrops,
  getFaceCropUrl,
  convertDriveUrl,
  resolveReferences,
  formatDateTime,
  getDirectDownloadLink,
  hasSearched,  // ✅ NEW PROP - pass from App.js

}) => {
  // ✅ ONLY show loading animation during LLM processing
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-10">
        <img
          src="/search.png"
          alt="Processing..."
          className="logo-blink h-24 w-auto mb-5"
        />
        <span className="text-lg font-semibold text-blue-700">
          Processing search query...
        </span>
      </div>
    );
  }

  // ✅ Show count result (no images to display)
  if (llmQueryResult) {
    return (
      <div className="text-center py-12">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">{llmQueryResult}</h3>
        <ImageIcon className="mx-auto text-gray-400" size={64} />
      </div>
    );
  }

  // ✅ No results after search
  if (hasSearched && currentImages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-10">
        <ImageIcon className="mx-auto text-gray-400 mb-4" size={64} />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          No images found
        </h3>
        <p className="text-gray-500">
          Try adjusting your search query or filters
        </p>
      </div>
    );
  }

  // ✅ Initial state (before any search)
  if (!hasSearched && currentImages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-10">
        <img
          src="/search.png"
          alt="Welcome"
          className="h-24 w-auto mb-5 opacity-50"
        />
        <span className="text-lg font-semibold text-gray-500">
          Start searching for cricket images...
        </span>
      </div>
    );
  }

  // ✅ Display results
  return (
    <div
      className={
        viewMode === "grid"
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          : "space-y-4"
      }
    >
      {currentImages.map((item, index) => {
        const resolved = resolveReferences(item);
        const imageUrl = convertDriveUrl(item.URL);
        const isImageLoading = isLoadingImages[item["File Name"]];
        const faceCropUrl = showFaceCrops
          ? getFaceCropUrl(item.URL, resolved.resolvedPlayerName)
          : null;

        return (
          <div
            key={startIndex + index}
            className={`bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow 
              ${viewMode === "list" ? "flex" : ""} 
              animate-slideUp`}
            style={{ animationDelay: `${index * 100}ms`, animationFillMode: "both" }}
          >
            {/* Image */}
            <div
              className={`relative ${
                viewMode === "list" ? "w-48 flex-shrink-0" : "aspect-square"
              }`}
            >
              {isImageLoading && (
                <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
                  <Loader className="animate-spin text-gray-400" size={24} />
                </div>
              )}
              <img
                loading="lazy"
                src={showFaceCrops && faceCropUrl ? faceCropUrl : imageUrl}
                alt={item["File Name"]}
                className={`w-full h-full object-cover ${
                  isImageLoading ? "opacity-0" : "opacity-100"
                }`}
                onLoadStart={() => handleImageLoadStart(item["File Name"])}
                onLoad={() => handleImageLoad(item["File Name"])}
                onError={() => handleImageError(item["File Name"])}
              />
            </div>

            {/* Content */}
            <div className={`p-4 ${viewMode === "list" ? "flex-1" : ""}`}>
              <h3 className="font-bold text-blue-700 text-lg mb-2 uppercase tracking-wide">
                {resolved.resolvedPlayerName}
              </h3>

              <div className="mb-3">
                <span className="text-xs font-medium text-gray-600 flex items-center gap-1">
                   Taken on {formatDateTime(item.DateTimeOriginal)}
                </span>
              </div>

              <div className="flex gap-2 flex-wrap">
                <a
                  href={item.URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 text-sm font-medium rounded-lg transition-colors"
                >
                  <Eye size={14} />
                  View Original
                </a>

                <a
                  href={getDirectDownloadLink(item.URL)}
                  download
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-sm font-medium rounded-lg transition-colors"
                >
                  <Download size={14} />
                  Download
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ImageGrid;