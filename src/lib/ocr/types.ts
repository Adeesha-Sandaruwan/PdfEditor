export type NormalizedBoundingBox = {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  
  export type OcrWord = {
    id: string;
    text: string;
    confidence: number;
    bbox: NormalizedBoundingBox;
  };
  
  export type OcrResult = {
    text: string;
    confidence: number;
    words: OcrWord[];
    imageWidth: number;
    imageHeight: number;
    language: string;
  };
  
  export type OcrProgress = {
    status: string;
    progress: number;
  };
  
  export type OcrOptions = {
    language?: string;
    signal?: AbortSignal;
    onProgress?: (progress: OcrProgress) => void;
  };