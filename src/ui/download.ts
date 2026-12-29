export type DownloadData = Blob | ArrayBuffer | Uint8Array | string;
export function download(data: DownloadData, name: string, mime = "application/octet-stream") {
  // Shared memory is not accepted as a Blob part. Keep the zero-copy view
  // for ordinary buffers, including subarrays that start at a byte offset.
  const bytes =
    data instanceof Uint8Array
      ? data.buffer instanceof ArrayBuffer
        ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
        : Uint8Array.from(data)
      : data;
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
