/** Offers a file for download, entirely client side. */
export function downloadBlob(fileName, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // give the browser time to start the download before revoking
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(fileName, content) {
  downloadBlob(fileName, new Blob([content], { type: 'text/plain;charset=utf-8' }));
}
