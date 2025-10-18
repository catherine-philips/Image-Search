import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const Pagination = ({
  totalPages,
  currentPage,
  goToPreviousPage,
  goToNextPage,
  startIndex,
  endIndex,
  filteredImages,
  llmQueryResult,
  position = "top", // "top" or "bottom"
  imagesPerPage,
  setImagesPerPage
}) => {
  if (totalPages <= 1 || llmQueryResult) {
    return null;
  }

  return (
    <div
      className={`bg-white ${
        position === "top" ? "border-b" : "border-t"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex flex-wrap justify-center items-center gap-4 font-sans">
          
          {/* Previous Button */}
          <button
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-white-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          {/* Page Info */}
          <span className="text-sm font-medium text-gray-700">
            {position === "bottom" ? (
              <>
                <span className="text-blue-700 font-semibold">Page {currentPage}</span> of{" "}
                <span className="text-blue-700 font-semibold">{totalPages}</span> • Showing{" "}
                <span className="text-yellow-600 font-semibold">
                  {startIndex + 1}-{Math.min(endIndex, filteredImages.length)}
                </span>{" "}
                of {filteredImages.length} images
              </>
            ) : (
              <>
                <span className="text-black-700 font-semibold">Page {currentPage}</span> of{" "}
                <span className="text-black-700 font-semibold">{totalPages}</span>
              </>
            )}
          </span>


          {/* Next Button */}
          <button
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-white-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            Next
            <ChevronRight size={16} />
          </button>

          {/* Images Per Page Dropdown */}
          <div className="ml-4 flex items-center">
            <label className="text-sm text-gray-600 mr-2 font-medium">
              Images per page:
            </label>
            <select
              value={imagesPerPage}
              onChange={(e) => setImagesPerPage(Number(e.target.value))}
              className="px-3 py-1 rounded-lg text-sm font-medium border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pagination;
