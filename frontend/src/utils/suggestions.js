export function getSuggestions(userInput, mainData, resolveReferences) {
  if (!userInput || !mainData || mainData.length === 0) return [];

  const input = userInput.toLowerCase().trim();
  const suggestions = new Set();

  // === Tokenize user input into player names ===
  const inputTokens = input.split(/and|,|&/).map(t => t.trim()).filter(Boolean);

  // === Identify all players in the DB ===
  const allPlayers = Array.from(
    new Set(mainData.flatMap(item =>
      resolveReferences(item).resolvedPlayerName
        .split(",")
        .map(p => p.trim())
        .filter(Boolean)
    ))
  );

  // === Match input tokens to DB players ===
  const matchedPlayers = allPlayers.filter(player =>
    inputTokens.some(token => player.toLowerCase().includes(token))
  );

  if (matchedPlayers.length === 0) return [];

  const columnMap = {
    action: "resolvedAction",
    mood: "resolvedMood",
    event: "resolvedEvent",
    apparel: "resolvedApparel",
    jersey_color: "resolvedJerseyColor",
    location: "resolvedLocation",
    emotion: "resolvedEmotion"
  };

  // === Single-player suggestions ===
  matchedPlayers.forEach(player => {
    // Only consider records that contain this player
    const playerRecords = mainData.filter(item =>
      resolveReferences(item).resolvedPlayerName
        .split(",")
        .map(p => p.trim().toLowerCase())
        .includes(player.toLowerCase())
    );

    Object.entries(columnMap).forEach(([label, field]) => {
      // Pick the first meaningful value for this player
      const firstValue = playerRecords
        .map(item => resolveReferences(item)[field])
        .find(v => typeof v === "string" && v.trim() && v.toLowerCase() !== "none");

      if (firstValue) suggestions.add(`${player} ${firstValue}`);
    });
  });

  // === Multi-player combo suggestions ===
  if (matchedPlayers.length > 1) {
    // Find records that contain **all matched players**
    const comboRecords = mainData.filter(item => {
      const recordPlayers = resolveReferences(item).resolvedPlayerName
        .split(",")
        .map(p => p.trim().toLowerCase());
      return matchedPlayers.every(mp => recordPlayers.includes(mp.toLowerCase()));
    });

    if (comboRecords.length > 0) {
      const combo = matchedPlayers.join(" and ");
      suggestions.add(combo);
      suggestions.add(`${combo} together`);
      suggestions.add(`${combo} in same frame`);

      // Optionally, add descriptive fields from combo record(s)
      const comboColumns = ["resolvedAction", "resolvedEvent", "resolvedMood"];
      comboColumns.forEach(field => {
        const firstValue = comboRecords
          .map(item => resolveReferences(item)[field])
          .find(v => typeof v === "string" && v.trim() && v.toLowerCase() !== "none");
        if (firstValue) suggestions.add(`${matchedPlayers.join(" and ")} ${firstValue}`);
      });
    }
  }

  return Array.from(suggestions).slice(0, 20);
}
