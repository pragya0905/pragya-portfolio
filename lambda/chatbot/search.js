// Finds the passages in Pragya's public project documents that are closest in
// meaning to a question. The index is built by scripts/index-docs.mjs.
export const INDEX = {
  region: "ap-southeast-2",
  bucket: "pj-project-docs-593110023904",
  name: "passages",
  model: "amazon.titan-embed-text-v2:0",
  dimensions: 1024,
};

const RESULTS = 5;
const MAX_DISTANCE = 0.85; // cosine distance. Anything further away is off-topic
const TIME_LIMIT_MS = 4000;

// Loaded on first use, so visitors who never need a search don't wait for it.
let clients;
async function getClients() {
  clients ??= Promise.all([import("@aws-sdk/client-bedrock-runtime"), import("@aws-sdk/client-s3vectors")]).then(
    ([bedrock, s3vectors]) => ({
      bedrock,
      s3vectors,
      titan: new bedrock.BedrockRuntimeClient({ region: INDEX.region }),
      store: new s3vectors.S3VectorsClient({ region: INDEX.region }),
    }),
  );
  return clients;
}

export async function searchDocuments(query) {
  const { bedrock, s3vectors, titan, store } = await getClients();
  const options = { abortSignal: AbortSignal.timeout(TIME_LIMIT_MS) };

  const embedded = await titan.send(
    new bedrock.InvokeModelCommand({
      modelId: INDEX.model,
      contentType: "application/json",
      body: JSON.stringify({ inputText: String(query).slice(0, 1000), dimensions: INDEX.dimensions, normalize: true }),
    }),
    options,
  );
  const { embedding } = JSON.parse(new TextDecoder().decode(embedded.body));

  const { vectors } = await store.send(
    new s3vectors.QueryVectorsCommand({
      vectorBucketName: INDEX.bucket,
      indexName: INDEX.name,
      topK: RESULTS,
      queryVector: { float32: embedding },
      returnMetadata: true,
      returnDistance: true,
    }),
    options,
  );
  return vectors.filter((v) => v.distance <= MAX_DISTANCE).map((v) => ({ key: v.key, distance: v.distance, ...v.metadata }));
}
