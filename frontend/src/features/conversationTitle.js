const GREETING_PATTERN =
  /^(?:hi|hello|hey|thanks|thank you|thx|ok|okay|good morning|good afternoon|good evening)(?: there)?[.!?,\s]*$/i;

const titleCase = (value) =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      /^[A-Z0-9]{2,}$/.test(word)
        ? word
        : `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`,
    )
    .join(" ");

const trimTitle = (value) => {
  const title = value.replace(/[.!?]+$/, "").trim();
  if (!title) return "New Chat";
  return title.length > 48 ? `${title.slice(0, 45).trimEnd()}...` : title;
};

export const generateConversationTitle = (input) => {
  const query = String(input || "").replace(/\s+/g, " ").trim();
  if (!query || GREETING_PATTERN.test(query)) return null;

  const reportTopic = query.match(
    /^(?:please\s+)?(?:give me|create|make|generate)\s+(?:a\s+)?(?:pdf|report|document)\s+(?:about|on|for)\s+(.+?)[.!?]*$/i,
  );
  if (reportTopic?.[1]) {
    return trimTitle(`${titleCase(reportTopic[1])} Report`);
  }

  const explanationTopic = query.match(
    /^(?:please\s+)?(?:explain|describe|what is|what are|tell me about)\s+(.+?)[.!?]*$/i,
  );
  if (explanationTopic?.[1]) {
    return trimTitle(`Understanding ${titleCase(explanationTopic[1])}`);
  }

  const howItWorksTopic = query.match(
    /^(?:please\s+)?how\s+(?:does|do|is|are)\s+(.+?)\s+(?:work|works|function|functions)[.!?]*$/i,
  );
  if (howItWorksTopic?.[1]) {
    return trimTitle(`${titleCase(howItWorksTopic[1])} Explained`);
  }

  const cleanedQuery = query
    .replace(/^(?:please\s+)?(?:can you|could you|would you)\s+/i, "")
    .replace(/[.!?]+$/, "");
  return trimTitle(titleCase(cleanedQuery));
};

export default generateConversationTitle;
