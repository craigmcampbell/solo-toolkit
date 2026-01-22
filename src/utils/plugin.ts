import { TFile, Vault } from 'obsidian';

export const replaceInFile = (opts: {
  vault: Vault;
  file: TFile;
  lineStart: number;
  lineEnd: number;
  regex: RegExp;
  newValue: string;
  replaceIndex: number;
}) => {
  opts.vault.process(opts.file, (content: string): string => {
    const lines = content.split('\n');

    const regex = new RegExp(opts.regex, 'g');
    let matchIndex = 0;

    lookup: {
      for (let i = opts.lineStart; i <= opts.lineEnd; i++) {
        const line = lines[i];
        if (line === undefined) continue;
        for (let match = regex.exec(line); match !== null; match = regex.exec(line)) {
          if (matchIndex < opts.replaceIndex) {
            matchIndex++;
          } else if (matchIndex === opts.replaceIndex) {
            lines[i] =
              line.substring(0, match.index) + opts.newValue + line.substring(match.index + match[0].length);
            break lookup;
          }
        }
      }

      // console.error("Match index not found")
    }

    return lines.join('\n');
  });
};
