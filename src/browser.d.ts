// Optional capabilities are discovered on the current window. The document
// workflow still works via uploads and downloads when a picker is absent.
interface Window {
  showSaveFilePicker?(options: {
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
  }): Promise<FileSystemFileHandle>;
  EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> };
}
