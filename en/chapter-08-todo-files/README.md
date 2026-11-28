# Chapter 8 — To-Do (with files)

The To-Do app from Chapter 7, now working with files:

- **File** menu: New List, Open, Save, Save As, Export as Markdown
- Opens `.json` lists; turns the lines of `.txt` and `.md` files into tasks
- Opens a file dragged and dropped onto the window (`webUtils.getPathForFile`)
- A dot in the title for unsaved changes; asks "Do you want to save the changes?" when closing or opening another list
- The theme, window size and last opened list are kept in `userData/settings.json`

To try it, drag `stationery.json` and `shopping.txt` from the `samples/` folder onto the window.

```bash
npm install
npm start
npm test
```

Written for Electron 45.5.0.
