# Solo RPG Toolkit - Test Vault

This is a minimal Obsidian vault configured for testing the Solo RPG Toolkit plugin during development.

## Purpose

The test vault allows developers to:

- Quickly test plugin changes without affecting a personal vault
- Verify plugin functionality in a clean environment
- Test with sample oracle tables and configurations
- Iterate rapidly during development

## Setup

1. **Build the plugin**: Run `npm run build` from the repository root
2. **Deploy to test vault**: The build process automatically copies files to `.obsidian/plugins/solo-rpg-toolkit/`
3. **Open in Obsidian**: Open this `test-vault` folder as a vault in Obsidian
4. **Enable the plugin**: The plugin should load automatically (check Settings → Community Plugins)

## Development Workflow

### Watch Mode with Auto-Deploy

For rapid development, use the watch mode that automatically deploys to the test vault:

```bash
npm run dev:vault
```

This will:

- Watch for file changes
- Rebuild automatically
- Copy updated files to the test vault
- Reload the plugin in Obsidian (use Ctrl/Cmd+R to refresh)

### Manual Build and Test

```bash
npm run build
# Then reload Obsidian (Ctrl/Cmd+R)
```

## Test Files

The `Tables/` directory contains sample oracle files for testing:

- **d66 tables**: Tables with "d66" in the filename for testing d66 rolling
- **Regular tables**: Standard oracle tables for comparison
- **Feature tests**: Tables demonstrating sections, templates, markdown, etc.

## Plugin Features to Test

1. **Dice Rolling**: Open the dice view and test all dice types including d66
2. **Oracle Tables**: Check the Ideas tab for custom tables from the Tables/ directory
3. **d66 Rolling**: Test d66 tables appear correctly and roll valid results (11-66)
4. **Error Handling**: Test invalid d66 tables (wrong entry count) show error messages
5. **Integration**: Verify d66 tables work with sections, templates, and markdown

## Troubleshooting

### Plugin Not Loading

- Check that files exist in `.obsidian/plugins/solo-rpg-toolkit/`
- Verify `main.js`, `styles.css`, and `manifest.json` are present
- Check Obsidian console (Ctrl/Cmd+Shift+I) for errors

### Changes Not Appearing

- Reload Obsidian (Ctrl/Cmd+R)
- Check that build completed successfully
- Verify files were copied to test vault

### Build Errors

- Run `npm install` to ensure dependencies are installed
- Check for TypeScript errors with `npm run build`

## Notes

- This vault is for development only and should not contain personal notes
- The `.obsidian/plugins/solo-rpg-toolkit/` directory is populated by the build process
- Sample tables in `Tables/` can be modified to test different scenarios
- The vault uses minimal Obsidian configuration to reduce complexity
