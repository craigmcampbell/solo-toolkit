// Mock for Obsidian API
export const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

// Add other Obsidian API mocks as needed
export class Plugin {}
export class PluginSettingTab {}
export class Setting {}
export class Component {}
export class MarkdownRenderer {
  static async renderMarkdown(
    md: string,
    el: HTMLElement,
    sourcePath: string,
    component: Component
  ) {
    // Mock implementation
    el.innerHTML = md;
  }
}
