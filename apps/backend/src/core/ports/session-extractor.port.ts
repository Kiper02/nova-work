import type {
  SessionExtractionRequest,
  SessionExtractionResult,
} from './session-extractor.port.types.js';

export abstract class SessionExtractorPort {
  abstract extract(request: SessionExtractionRequest): SessionExtractionResult;
}
