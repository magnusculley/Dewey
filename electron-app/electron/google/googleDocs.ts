import fs from "node:fs/promises";
import { google } from "googleapis";
import { getSavedClient, getSelectedFileId } from "./oauth";
import type {
  PreviewBatchUpdateBody,
  PreviewBatchUpdateResponse,
} from "./Docspreviewtypes";

//function getDocsContext() {}

// build a docs api clinet from the saved token
function getDocsApiClient() {
  const client = getSavedClient();
  if (!client) throw new Error("NOT_SIGNED_IN");
  return google.docs({ version: "v1", auth: client as any });
}

// appends text to the end of a doc as a suggestion
export async function appendSuggestion(
  documentId: string,
  text: string,
): Promise<PreviewBatchUpdateResponse> {
  const cleaned = text.trim();
  if (!cleaned) throw new Error("Text is empty. Nothing to insert.");

  const docs = getDocsApiClient();
  const body: PreviewBatchUpdateBody = {
    requests: [
      {
        insertText: {
          text: "\n" + cleaned,
          endOfSegmentLocation: {},
        },
      },
    ],
    writeControl: { writeMode: "SUGGEST" },
  };
  try {
    const response = await docs.documents.batchUpdate({
      documentId,
      requestBody: body,
    });
    return response.data as PreviewBatchUpdateResponse;
  } catch (error: any) {
    // if (error.code === 404 || error.code === 403) {
    //   throw new Error("Can't access that document. Re-select it from your Google account.");
    // }
    if (error.message?.includes("invalid_grant")) {
      throw new Error("NOT_SIGNED_IN");
    }
    throw error;
  }
}

// For convenience, extracts text from the ai output file and appends the suggestion
export async function suggestFromFile(
  textFilePath: string,
  documentId: string | null = getSelectedFileId(),
) {
  if (!documentId) throw new Error("No document selected yet");
  const text = await fs.readFile(textFilePath, "utf-8");
  return appendSuggestion(documentId, text);
}
