import React, { useState, useMemo } from "react";
import { Filter, X, ChevronDown, ChevronRight } from "lucide-react";

const FilterSidebar = ({ 
  currentImages,     // ✅ use only the current search results
  searchQuery, 
  onFilterChange, 
  activeFilters,
  resolveReferences 
}) => {
  const [expandedSections, setExpandedSections] = useState({
    timeOfDay: true,
    focus: true,
    shotType: true,
    apparel: true,
    action: true,
    emotion: true,
    mood: true
  });

  // ✅ Extract unique filter options from *currentImages*
  const filterOptions = useMemo(() => {
    if (!currentImages || currentImages.length === 0) return {};
  
    const options = {
      timeOfDay: new Set(),
      focus: new Set(),
      shotType: new Set(),
      mood: new Set()
    };
  
    currentImages.forEach(item => {
      const resolved = resolveReferences(item);
  
      if (item.TimeOfDay) options.timeOfDay.add(item.TimeOfDay);
      if (item.Focus) options.focus.add(item.Focus);
      if (item["Shot Type"]) options.shotType.add(item["Shot Type"]);
      if (resolved.resolvedMood) options.mood.add(resolved.resolvedMood);
    });
  
    Object.keys(options).forEach(key => {
      options[key] = Array.from(options[key]).filter(Boolean).sort();
    });
  
    return options;
  }, [currentImages, resolveReferences]);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleFilterChange = (filterType, value, checked) => {
    const newFilters = { ...activeFilters };
    
    if (!newFilters[filterType]) {
      newFilters[filterType] = [];
    }

    if (checked) {
      if (!newFilters[filterType].includes(value)) {
        newFilters[filterType].push(value);
      }
    } else {
      newFilters[filterType] = newFilters[filterType].filter(v => v !== value);
    }

    if (newFilters[filterType].length === 0) {
      delete newFilters[filterType];
    }

    onFilterChange(newFilters);
  };

  const clearAllFilters = () => {
    onFilterChange({});
  };

  const getFilterCount = (filterType) => {
    return activeFilters[filterType] ? activeFilters[filterType].length : 0;
  };

  // ✅ counts also based on currentImages
  const getOptionCount = (filterType, option) => {
    return currentImages.filter(item => {
      const resolved = resolveReferences(item);
      switch (filterType) {
        case "timeOfDay": return item.TimeOfDay === option;
        case "focus": return item.Focus === option;
        case "shotType": return item["Shot Type"] === option;
        case "mood": return resolved.resolvedMood === option;
        default: return false;
      }
    }).length;
  };

  const filterSections = [
    { key: "timeOfDay", title: "Time of Day", options: filterOptions.timeOfDay },
    { key: "focus", title: "Focus Type", options: filterOptions.focus },
    { key: "shotType", title: "Shot Type", options: filterOptions.shotType },
    { key: "mood", title: "Mood", options: filterOptions.mood }
  ];

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  return (
    <div className="w-40 bg-white border border-gray-200 rounded-lg shadow-lg p-1">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-blue-600" />
          <h3 className="text-sm font-semibold text-gray-800">Filters</h3>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            <X size={10} />
            Clear
          </button>
        )}
      </div>

      {/* Filter Sections */}
      <div className="space-y-1">
        {filterSections.map(section => {
          if (!section.options || section.options.length === 0) return null;

          const isExpanded = expandedSections[section.key];

          return (
            <div key={section.key} className="border border-gray-300 rounded text-xs">
              <button
                onClick={() => toggleSection(section.key)}
                className="w-full flex items-center justify-between p-1.5 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="font-medium text-gray-800 text-xs">{section.title}</span>
                {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
              </button>

              {isExpanded && (
                <div className="p-1.5 pt-0 space-y-0.5">
                  {section.options.map(option => {
                    const isChecked = activeFilters[section.key]?.includes(option) || false;

                    return (
                      <label
                        key={option}
                        className="flex items-center cursor-pointer hover:bg-gray-50 p-0.5 rounded"
                      >
                        <div className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              handleFilterChange(section.key, option, e.target.checked)
                            }
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-3 h-3"
                          />
                          <span className="text-xs text-gray-700">{option}</span>
                          <span className="text-[10px] text-gray-500">
                            {/* ({getOptionCount(section.key, option)}) */}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* No filters available */}
      {Object.values(filterOptions).every(options => options.length === 0) && searchQuery && (
        <div className="text-center py-2 text-gray-500">
          <Filter size={16} className="mx-auto mb-1 text-gray-300" />
          <p className="text-xs">No filter options available</p>
        </div>
      )}
    </div>
  );
};

export default FilterSidebar;
