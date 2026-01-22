import { capitalize, trim, identity, normalizeTemplateValue, clamp, removeBy } from '../../utils';
import { DEFAULT } from './constants';
import { CustomTableMode, CustomTableTemplate, CustomTable, CustomTableCurves, D66ValidationResult } from './types';
import { SoloToolkitSettings } from '../../settings/index';

/**
 * Detects if a filename indicates a d66 table
 * @param filename The filename to check
 * @returns true if the filename contains "d66" (case-insensitive)
 */
export const isD66Filename = (filename: string): boolean => {
  return /d66/i.test(filename);
};

/**
 * Detects if a line starts with a d66 number prefix
 * @param line The line to check
 * @returns true if the line starts with a valid d66 number (11-66) followed by a separator
 */
export const hasD66Prefix = (line: string): boolean => {
  return /^[1-6][1-6][\s.\-:)]/.test(line.trim());
};

/**
 * Strips the d66 number prefix from a line if present
 * @param line The line to process
 * @returns The line with the d66 prefix removed, or the original line if no prefix exists
 */
export const stripD66Prefix = (line: string): string => {
  return line
    .trim()
    .replace(/^[1-6][1-6][\s.\-:)]+/, '')
    .trim();
};

export const parseFileContent = (
  content: string,
  settings: SoloToolkitSettings,
  filename?: string,
): {
  mode: CustomTableMode;
  templates: CustomTableTemplate[];
  values: CustomTable;
  curves: CustomTableCurves;
  d66Validation: D66ValidationResult;
} => {
  let mode: CustomTableMode = 'default';
  const templates: CustomTableTemplate[] = [];
  const values: CustomTable = { [DEFAULT]: [] };
  const curves: CustomTableCurves = {};

  // Initialize d66 validation result
  const d66Validation: D66ValidationResult = {
    isD66Table: filename ? isD66Filename(filename) : false,
    isValid: true,
    entryCount: 0,
  };

  if (!content) {
    // Validate d66 table even if empty
    if (d66Validation.isD66Table) {
      d66Validation.isValid = false;
      d66Validation.errorMessage = `d66 table requires exactly 36 entries, found 0`;
    }

    return {
      mode,
      templates,
      values,
      curves,
      d66Validation,
    };
  }

  const lines = content.split('\n').map(trim).filter(identity);

  let currentKey = '';
  let readingProperties = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === undefined) continue;

    // Switch properties parsing mode
    // TODO: frontmatter
    if (i == 0 && line === '---') {
      readingProperties = true;
      continue;
    } else if (readingProperties && line === '---') {
      readingProperties = false;
      continue;
    }

    // New template
    if (readingProperties) {
      const templateKey = line.substring(0, line.indexOf(':'));
      const timesMatch = templateKey.match(/ x\d+$/);
      const weightMatch = templateKey.match(/ \^\d+$/);

      let templateValue = line.substring(line.indexOf(':') + 1).trim();
      // Multiline value
      if (templateValue === '|-') {
        i++;
        const newTemplateValue: string[] = [];
        let currentLine = lines[i];
        while (currentLine !== undefined && !currentLine.includes(':') && currentLine !== '---') {
          let newLine = currentLine.trim();
          newLine = normalizeTemplateValue(newLine);
          if (newLine) {
            newTemplateValue.push(newLine);
          }
          i++;
          currentLine = lines[i];
        }
        templateValue = newTemplateValue.join('<br/>');
        i--;
      }
      // Remove wrapping quotation marks
      templateValue = normalizeTemplateValue(templateValue);

      // Save blank template if it starts with correct prefix
      if (!templateValue && settings.templatePrefix && templateKey.startsWith(settings.templatePrefix)) {
        templateValue = '{DEFAULT}';
      }

      // Ignore blank templates
      if (!templateValue) continue;

      templateValue = templateValue.replace(/\\"/g, '"').replace(/\\'/g, "'");

      let templateRepeat = 1;
      let templateWeight = 0;
      let templateUpcase = false;
      let templateCapitalize = false;

      if (templateKey.toLowerCase().trim() === 'mode' && templateValue.toLowerCase().trim() === 'cutup') {
        mode = 'cutup';
      } else if (templateKey.toLowerCase().trim() === 'mode' && templateValue.toLowerCase().trim() === 'markov') {
        mode = 'markov';
      } else if (templateKey.length > 1 && timesMatch) {
        templateRepeat = clamp({
          value: parseInt(timesMatch[0].replace(' x', '')),
          min: 1,
          max: 20,
        });
      } else if (templateKey.length > 1 && weightMatch) {
        templateWeight = clamp({
          value: parseInt(weightMatch[0].replace(' ^', '')) - 1,
          min: 0,
          max: 999,
        });
      } else if (templateKey.length > 1 && templateKey === templateKey.toUpperCase()) {
        templateValue = templateValue.toLowerCase();
        templateUpcase = true;
      } else if (templateKey.length > 1 && templateKey === capitalize(templateKey)) {
        templateValue = templateValue.toLowerCase();
        templateCapitalize = true;
      }

      templates.push({
        key: templateKey,
        value: templateValue,
        capitalize: templateCapitalize,
        upcase: templateUpcase,
        repeat: templateRepeat,
      });

      if (templateWeight && templateWeight > 0) {
        for (let i = 0; i < templateWeight; i++) {
          templates.push({
            key: templateKey,
            value: templateValue,
            capitalize: templateCapitalize,
            upcase: templateUpcase,
            repeat: templateRepeat,
          });
        }
      }

      continue;
    }

    // Treat headers as template keys
    if (line.startsWith('#')) {
      const [key, curve] = parseKeyWithCurve(line.replace(/#/g, '').trim().toLowerCase());

      currentKey = key;
      values[currentKey] = [];
      curves[currentKey] = curve;
      continue;
    }

    if (mode === 'default') {
      const defaultValues = values[DEFAULT];
      if (defaultValues !== undefined) {
        defaultValues.push(line);
      }
      if (currentKey) {
        const currentKeyValues = values[currentKey];
        if (currentKeyValues !== undefined) {
          currentKeyValues.push(line);
        }
      }
    } else if (mode === 'cutup') {
      const defaultValues = values[DEFAULT];
      if (defaultValues !== undefined) {
        defaultValues.push(...line.split(/ +/).filter(Boolean));
      }
    } else if (mode === 'markov') {
      const defaultValues = values[DEFAULT];
      if (defaultValues !== undefined) {
        defaultValues.push(
          ...line
            .split(/ +/)
            .map((word) => word.replace(/[^\w\d']/g, '').trim())
            .filter(Boolean),
        );
      }
    }
  }

  // Remove template based on prefix
  if (templates.length && settings.templatePrefix) {
    const templatesWithPrefix = templates.filter((template) => template.key.startsWith(settings.templatePrefix)).length;
    const templatesWithoutPrefix = templates.filter(
      (template) => !template.key.startsWith(settings.templatePrefix),
    ).length;
    if (templatesWithPrefix && templatesWithoutPrefix) {
      removeBy(templates, (template) => !template.key.startsWith(settings.templatePrefix));
    }
  }

  // Assign weight for each list
  if (mode === 'default') {
    for (const key in values) {
      const keyValues = values[key];
      if (keyValues === undefined) continue;
      const total = keyValues.length;
      if (total === 0) continue;
      for (let index = 0; index < total; index++) {
        const value = keyValues[index];
        if (value === undefined) continue;
        // Weight markers require at least 2 spaces before them to avoid matching content like "11. !1"
        const match = value.match(/ {2,}[\^!]\d+$/);
        if (match) {
          const times = parseInt(match[0].replace(/\D/g, ''));
          if (times && times > 0) {
            const newValue = value.replace(match[0], '');
            keyValues[index] = newValue;
            for (let i = 0; i < times - 1; i++) {
              keyValues.push(newValue);
            }
          }
        }
      }
    }
  }

  // Validate d66 table if detected
  if (d66Validation.isD66Table) {
    // Count entries in the DEFAULT section (excluding weighted duplicates)
    // We need to count the original entries before weight expansion
    const allLines = content.split('\n');
    let entryCount = 0;
    let inFrontmatter = false;

    for (let i = 0; i < allLines.length; i++) {
      const line = allLines[i];
      if (line === undefined) continue;
      const trimmedLine = line.trim();

      // Handle frontmatter
      if (i === 0 && trimmedLine === '---') {
        inFrontmatter = true;
        continue;
      }
      if (inFrontmatter && trimmedLine === '---') {
        inFrontmatter = false;
        continue;
      }
      if (inFrontmatter) {
        continue;
      }

      // Skip blank lines
      if (!trimmedLine) {
        continue;
      }

      // Skip headers
      if (trimmedLine.startsWith('#')) {
        continue;
      }

      // Count this as an entry
      entryCount++;
    }

    d66Validation.entryCount = entryCount;

    if (entryCount !== 36) {
      d66Validation.isValid = false;
      d66Validation.errorMessage = `d66 table requires exactly 36 entries, found ${entryCount}`;
    }
  }

  return {
    mode,
    templates,
    values,
    curves,
    d66Validation,
  };
};

export const parseKeyWithCurve = (value: string): [string, number] => {
  const match = value.match(/ \d+d$/i);
  if (match) {
    return [value.replace(match[0], '').trim(), parseInt(match[0].replace(/\D/g, ''))];
  } else {
    return [value, 1];
  }
};
