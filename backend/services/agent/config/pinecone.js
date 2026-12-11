import { PineconeStore } from "@langchain/pinecone";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import embeddings from "./embeddings.js";

const indexName =
  process.env.PINECONE_INDEX || process.env.PINECONE_INDEX_NAME;
if (!indexName) {
  throw new Error(
    "Missing Pinecone index name. Set PINECONE_INDEX or PINECONE_INDEX_NAME in the agent environment.",
  );
}

const pinecone = new PineconeClient();
const pineconeIndex = pinecone.Index(indexName);

export const vectorStore = async (documents, namespace) =>
  PineconeStore.fromDocuments(documents, embeddings, {
    pineconeIndex,
    namespace,
    maxConcurrency: 5,
  });