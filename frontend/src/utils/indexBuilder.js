// utils/indexBuilder.js

export function buildIndexes(mainData, resolveReferences) {
  if (!mainData || !Array.isArray(mainData)) return {};

  const indexes = {
    playerName: new Map(),
    timeOfDay: new Map(),
    focus: new Map(),
    shotType: new Map(),
    mood: new Map(),
  };

  const addToIndex = (map, key, item) => {
    if (!key) return;
    const k = key.trim().toLowerCase();
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  };

  mainData.forEach(item => {
    const resolved = resolveReferences(item);

    // Player names can be comma-separated
    if (resolved.resolvedPlayerName) {
      resolved.resolvedPlayerName
        .split(',')
        .forEach(name => addToIndex(indexes.playerName, name, item));
    }

    addToIndex(indexes.timeOfDay, item.TimeOfDay, item);
    addToIndex(indexes.focus, item.Focus, item);
    addToIndex(indexes.shotType, item["Shot Type"], item);
    addToIndex(indexes.mood, resolved.resolvedMood, item);
  });

  return indexes;
}
