const generatedFileLink =
  /\[(?:Download\s+)?(PDF|PPT|PowerPoint)\]\((https:\/\/[^\s)]+)\)/i;

export const getArtifactsFromMessage = (message) => {
  if (Array.isArray(message?.artifacts) && message.artifacts.length) {
    return message.artifacts;
  }

  const match = String(message?.content || "").match(generatedFileLink);
  if (!match) return [];

  const type = match[1].toLowerCase() === "pdf" ? "pdf" : "ppt";
  const title = String(message.content).match(/\*\*([^*]+)\*\*/)?.[1] ||
    (type === "pdf" ? "Generated PDF" : "Generated presentation");
  return [{
    id: message._id || `${type}-${match[2]}`,
    type,
    title,
    url: match[2],
    downloadUrl: match[2],
  }];
};

export default getArtifactsFromMessage;
